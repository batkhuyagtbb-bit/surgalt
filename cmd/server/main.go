// Surgalt — багш нарын сургалт зарах платформын сервер.
package main

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"golang.org/x/net/http2"
	"golang.org/x/net/http2/h2c"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"strconv"
	"strings"
	"surgalt/internal/grpcapi"
	"syscall"
	"time"

	"surgalt/internal/auth"
	"surgalt/internal/chat"
	"surgalt/internal/files"
	"surgalt/internal/httpapi"
	"surgalt/internal/khanbank"
	"surgalt/internal/mail"
	"surgalt/internal/meet"
	"surgalt/internal/oauth"
	"surgalt/internal/push"
	"surgalt/internal/qpay"
	"surgalt/internal/store"
	"surgalt/internal/verifymn"
)

func env(k, def string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return def
}

func envInt(k string, def int64) int64 {
	if v, err := strconv.ParseInt(os.Getenv(k), 10, 64); err == nil {
		return v
	}
	return def
}

func envFloat(k string, def float64) float64 {
	if v, err := strconv.ParseFloat(os.Getenv(k), 64); err == nil {
		return v
	}
	return def
}

// parsePlans: "300:5000,500:8000" → 300MB сард 5000₮, 500MB сард 8000₮.
func parsePlans(v string) []httpapi.StoragePlan {
	var out []httpapi.StoragePlan
	for _, part := range strings.Split(v, ",") {
		mb, price, ok := strings.Cut(strings.TrimSpace(part), ":")
		m, err1 := strconv.ParseInt(mb, 10, 64)
		p, err2 := strconv.ParseInt(price, 10, 64)
		if ok && err1 == nil && err2 == nil && m > 0 && p > 0 {
			out = append(out, httpapi.StoragePlan{MB: m, Price: p})
		}
	}
	return out
}

func envBool(k string) bool { b, _ := strconv.ParseBool(os.Getenv(k)); return b }

// emailList — таслалаар тусгаарласан имэйлүүд (жижиг үсгээр, хоосныг алгасна).
func emailList(s string) []string {
	var out []string
	for _, e := range strings.Split(s, ",") {
		if e = strings.ToLower(strings.TrimSpace(e)); e != "" {
			out = append(out, e)
		}
	}
	return out
}

// loadDotEnv нь ажлын хавтас дахь .env файлыг уншина (байвал). Аль хэдийн тохируулсан
// орчны хувьсагчийг дарж бичихгүй — Docker/systemd-ийн тохиргоо үргэлж давуу.
func loadDotEnv(path string) (int, error) {
	b, err := os.ReadFile(path)
	if err != nil {
		if errors.Is(err, os.ErrNotExist) {
			return 0, nil
		}
		return 0, err
	}
	n := 0
	for _, line := range strings.Split(string(b), "\n") {
		line = strings.TrimSpace(line)
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		k, v, ok := strings.Cut(line, "=")
		k, v = strings.TrimSpace(strings.TrimPrefix(k, "export ")), strings.TrimSpace(v)
		if !ok || k == "" {
			continue
		}
		if len(v) >= 2 && (v[0] == '"' || v[0] == '\'') && v[len(v)-1] == v[0] {
			v = v[1 : len(v)-1]
		}
		if _, set := os.LookupEnv(k); !set && v != "" {
			os.Setenv(k, v)
			n++
		}
	}
	return n, nil
}

func main() {
	log := slog.New(slog.NewJSONHandler(os.Stdout, nil))
	// surgalt hash-password — хянагчийн нууц үгийг (stdin-ээс) bcrypt болгож ADMIN_PASSWORD_HASH-д тавих утгыг хэвлэнэ.
	if len(os.Args) > 1 && os.Args[1] == "hash-password" {
		var pw string
		if _, err := fmt.Fscanln(os.Stdin, &pw); err != nil || len(pw) < 12 {
			fmt.Fprintln(os.Stderr, "нууц үгээ stdin-ээр өгнө үү (12+ тэмдэгт, хоосон зайгүй)")
			os.Exit(2)
		}
		h, err := auth.HashPassword(context.Background(), pw)
		if err != nil {
			fmt.Fprintln(os.Stderr, err)
			os.Exit(1)
		}
		fmt.Println(h)
		return
	}
	if n, err := loadDotEnv(".env"); err != nil {
		log.Warn(".env уншиж чадсангүй", "err", err)
	} else if n > 0 {
		log.Info(".env ачааллаа", "vars", n)
	}
	// surgalt optimize-files [-apply] — өмнө оруулсан Office/PDF файлуудыг шахна (optimize.go). .env-ээс STORAGE_DIR,
	// FFMPEG_PATH, QPDF_PATH-ийг авна; сервер ажиллаж байхад ч аюулгүй.
	if len(os.Args) > 1 && os.Args[1] == "optimize-files" {
		os.Exit(runOptimizeFiles(os.Args[2:], os.Stdout, os.Stderr))
	}
	// surgalt video-mp4 [-apply] — өмнөх WebM (VP9) видеог iPhone тоглуулдаг MP4 (H.264) болгоно (videomp4.go).
	if len(os.Args) > 1 && os.Args[1] == "video-mp4" {
		os.Exit(runVideoMP4(os.Args[2:], os.Stdout, os.Stderr))
	}
	// LOG_FILE: Windows service-ийн wrapper stdout-ыг хаана ч хадгалдаггүй тул алдаа (500 г.м.) алга болдог байв.
	if p := os.Getenv("LOG_FILE"); p != "" {
		if w, err := openLogFile(p, 50<<20); err != nil {
			log.Warn("LOG_FILE нээж чадсангүй", "err", err)
		} else {
			log = slog.New(slog.NewJSONHandler(w, nil))
		}
	}
	// DEBUG_ADDR (ж: 127.0.0.1:6060): гацалт гарвал goroutine-ийн байдлыг /debug/pprof/goroutine?debug=2-оос харна.
	// Зөвхөн localhost-д сонсоно (IIS-ээр гадагш нээгдэхгүй).
	if addr := os.Getenv("DEBUG_ADDR"); strings.HasPrefix(addr, "127.0.0.1:") || strings.HasPrefix(addr, "localhost:") {
		go func() { _ = http.ListenAndServe(addr, pprofMux()) }()
	}
	if err := run(log); err != nil {
		log.Error("fatal", "err", err)
		os.Exit(1)
	}
}

func run(log *slog.Logger) error {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	secret := os.Getenv("TOKEN_SECRET")
	chDSN := os.Getenv("CLICKHOUSE_DSN")
	if secret == "" {
		if chDSN != "" {
			return errors.New("TOKEN_SECRET заавал тохируулна (32+ тэмдэгт)")
		}
		b := make([]byte, 32)
		_, _ = rand.Read(b)
		secret = hex.EncodeToString(b)
		log.Warn("TOKEN_SECRET тохируулаагүй — түр нууц үүсгэлээ (dev горим)")
	}

	// Өгөгдлийн сан: бүх өгөгдөл ClickHouse-д. DSN хоосон бол санах ойн store (хөгжүүлэлт).
	var st store.Store
	var ch *store.ClickHouse
	var keeper *store.KeeperLocker
	if chDSN != "" {
		cctx, cancel := context.WithTimeout(ctx, 20*time.Second)
		var locker store.Locker
		// Олон app хуулбар: имэйлийн давхардал, төлбөрийн "яг нэг удаа" зэргийг ClickHouse Keeper дээрх
		// түгжээгээр бүх хуулбарт нэг мөр хангана (CLICKHOUSE_KEEPER=host:9181[,host:9181]).
		if ka := os.Getenv("CLICKHOUSE_KEEPER"); ka != "" {
			var err error
			keeper, err = store.NewKeeperLocker(cctx, strings.Split(ka, ","), env("KEEPER_PREFIX", "/surgalt"))
			if err != nil {
				cancel()
				return err
			}
			locker = keeper
			log.Info("ClickHouse Keeper холбогдлоо (олон хуулбарын түгжээ)", "addr", ka)
		}
		var err error
		ch, err = store.NewClickHouse(cctx, store.ClickHouseOptions{DSN: chDSN, Locker: locker, CAFile: os.Getenv("CLICKHOUSE_CA"), NoCache: os.Getenv("CLICKHOUSE_CACHE") == "0"})
		cancel()
		if err != nil {
			return err
		}
		st = ch
		log.Info("ClickHouse холбогдлоо")
	} else {
		st = store.NewMemory()
		log.Warn("CLICKHOUSE_DSN хоосон — санах ойн store (өгөгдөл хадгалагдахгүй)")
	}
	defer st.Close()
	if keeper != nil {
		defer keeper.Close()
	}

	fstore, err := files.New(env("STORAGE_DIR", "./data"), []byte(secret), envInt("MAX_FILE_MB", 2048)<<20)
	if err != nil {
		return err
	}

	// Сан бүрэн хоосон бол (шинэ сервер, сэргээлт) сүүлийн backup-ийг оруулаад үргэлжилнэ (restore.go).
	if err := autoRestore(ctx, log, st, fstore); err != nil {
		return err
	}

	fstore.StartTranscoder(ctx, int(envInt("VIDEO_WORKERS", 1)), log)

	// Имэйл (нууц үг сэргээх): SMTP_HOST тохируулсан бол идэвхжинэ. Gmail: SMTP_USER=хаяг@gmail.com,
	// SMTP_PASS=Google-ийн «App password» (16 үсэг, зайтай байж болно) — SMTP_HOST-ыг автоматаар smtp.gmail.com болгоно.
	var mailer mail.Sender
	host, pass := os.Getenv("SMTP_HOST"), os.Getenv("SMTP_PASS")
	if u := strings.ToLower(os.Getenv("SMTP_USER")); strings.HasSuffix(u, "@gmail.com") || strings.HasSuffix(u, "@googlemail.com") {
		if host == "" {
			host = "smtp.gmail.com"
		}
		pass = strings.ReplaceAll(pass, " ", "")
	}
	if host != "" && os.Getenv("SMTP_USER") != "" && pass == "" {
		// Нууц үггүй бол захидал илгээгдэхгүй — «илгээлээ» гэж хуурахын оронд сэргээх имэйлийг идэвхгүй гэж харуулна.
		log.Warn("SMTP_PASS хоосон — имэйл идэвхгүй (Gmail бол Google бүртгэлийн App password)", "user", os.Getenv("SMTP_USER"))
		host = ""
	}
	if host != "" {
		user := os.Getenv("SMTP_USER")
		from := os.Getenv("SMTP_FROM")
		if from == "" {
			from = "surgalt.mn <no-reply@surgalt.mn>"
			if strings.Contains(user, "@") {
				from = "surgalt.mn <" + user + ">" // Gmail г.м. нэвтэрсэн хаягаараа л илгээдэг
			}
		}
		m, err := mail.NewSMTP(host, int(envInt("SMTP_PORT", 587)), user, pass, from)
		if err != nil {
			return err
		}
		mailer = m
		log.Info("SMTP имэйл идэвхтэй", "host", host, "from", m.From.Address)
	} else {
		log.Warn("SMTP тохируулаагүй — нууц үг сэргээх имэйл илгээгдэхгүй (демо горимд холбоосыг логт гаргана)")
	}

	// Хянагчийн самбар: тусдаа зам (ADMIN_PATH) ба нууц үгээр нэвтрэх (ADMIN_LOGIN + ADMIN_PASSWORD_HASH, bcrypt).
	adminPath, adminLogin, adminHash := strings.TrimSpace(os.Getenv("ADMIN_PATH")), strings.TrimSpace(os.Getenv("ADMIN_LOGIN")), strings.TrimSpace(os.Getenv("ADMIN_PASSWORD_HASH"))
	if adminPath != "" && !httpapi.ValidAdminPath(adminPath) {
		log.Warn("ADMIN_PATH буруу (жишээ: /sg-control-7f3a) — /admin ашиглана")
		adminPath = ""
	}
	if (adminLogin == "") != (adminHash == "") || (adminHash != "" && !strings.HasPrefix(adminHash, "$2")) {
		log.Warn("ADMIN_LOGIN ба ADMIN_PASSWORD_HASH (bcrypt) хоёулаа хэрэгтэй — нууц үгээр нэвтрэх идэвхгүй")
		adminLogin, adminHash = "", ""
	}
	if adminLogin != "" {
		log.Info("хянагчийн самбар: нууц үгээр нэвтрэх идэвхтэй", "hidden_path", adminPath != "")
	}

	// Багшийн борлуулалтаас платформын шимтгэл (%): «Татах боломжтой» дүнгээс хасагдана.
	store.SetTeacherCommission(envFloat("TEACHER_COMMISSION_PERCENT", 21))

	hub := chat.NewHub()
	tokens := auth.NewSigner(secret, 7*24*time.Hour)
	srv := httpapi.New(httpapi.Config{
		PublicURL:     os.Getenv("PUBLIC_URL"),
		WebhookSecret: os.Getenv("WEBHOOK_SECRET"),
		DevPayments:   envBool("DEV_PAYMENTS"),
		TrustProxy:    envBool("TRUST_PROXY"),
		LogRequests:   envBool("LOG_REQUESTS"),
		LoadFile:      env("LOAD_FILE", "logs/loadmon.json"),
		AIKey:         os.Getenv("ANTHROPIC_API_KEY"),
		AIModel:       os.Getenv("AI_MODEL"),
		RateLimitRPS:  envFloat("RATE_LIMIT_RPS", 30),
		RateBurst:     envFloat("RATE_BURST", 60),
		StorageFreeMB: envInt("STORAGE_FREE_MB", 100),
		StoragePlans:  parsePlans(env("STORAGE_PLANS", "300:5000,500:8000,1024:14000,2048:25000,5120:55000")),
		ContactEmail:  os.Getenv("CONTACT_EMAIL"),
		AdminEmails:   emailList(os.Getenv("ADMIN_EMAILS")),
		Mail:          mailer,
		PayoutMin:     envInt("PAYOUT_MIN", 1000),
		Bank: httpapi.BankConfig{FromAccount: os.Getenv("KHAN_CGW_FROM_ACCOUNT"), Login: os.Getenv("KHAN_CGW_LOGIN"),
			TranPassword: os.Getenv("KHAN_CGW_TRAN_PASSWORD"), Auto: envBool("KHAN_CGW_AUTO"), AutoMax: envInt("KHAN_CGW_AUTO_MAX", 1000000)},
		ServiceFeePct: envFloat("SERVICE_FEE_PERCENT", 1),
		PixabayKey:    os.Getenv("PIXABAY_KEY"),
		// Тоглоомын лабораторийн монгол дуу хоолой (Azure Speech): AZURE_SPEECH_KEY, AZURE_SPEECH_REGION (жишээ нь eastasia),
		// AZURE_SPEECH_VOICE (анхдагч mn-MN-YesuiNeural; эрэгтэй — mn-MN-BataaNeural), TTS_DAILY_CHARS — өдөрт шинэ тэмдэгтийн дээд.
		TTS: httpapi.TTSConfig{Key: strings.TrimSpace(os.Getenv("AZURE_SPEECH_KEY")), Region: strings.TrimSpace(os.Getenv("AZURE_SPEECH_REGION")),
			Voice: strings.TrimSpace(os.Getenv("AZURE_SPEECH_VOICE")), Dir: env("STORAGE_DIR", "./data") + "/tts", DailyChars: int(envInt("TTS_DAILY_CHARS", 20000))},
		AdminPath:     adminPath,
		AdminLogin:    adminLogin,
		AdminPassHash: adminHash,

		// Google Search Console / Bing Webmaster-ийн «HTML tag» баталгаажуулалтын content утга.
		GoogleSiteVerification: strings.TrimSpace(os.Getenv("GOOGLE_SITE_VERIFICATION")),
		BingSiteVerification:   strings.TrimSpace(os.Getenv("BING_SITE_VERIFICATION")),
		FacebookAppID:          strings.TrimSpace(os.Getenv("FACEBOOK_CLIENT_ID")),
		// Content-Security-Policy: enforce (анхдагч) | report (зөвхөн мэдээлэх) | off. STATIC_MINIFY=0 — JS/CSS-ийг эхээр нь.
		CSPMode:      env("CSP_MODE", "enforce"),
		MinifyStatic: os.Getenv("STATIC_MINIFY") != "0",
		LabGuardOff:  os.Getenv("LAB_GUARD") == "0",
		IntroDir:     env("STORAGE_DIR", "./data") + "/intro",
		AbcAudioDir:  env("STORAGE_DIR", "./data") + "/abc-audio",
		LabThumbDir:  env("STORAGE_DIR", "./data") + "/lab-thumbs",
		// Өгөгдлийн сангийн автомат нөөшлөлт (backup.go): schedule.json байхгүй үед ашиглах анхдагч.
		BackupIntervalHours: int(envInt("BACKUP_INTERVAL_HOURS", 168)),
		BackupKeep:          int(envInt("BACKUP_KEEP", 7)),
		// Хуулагч/хусуурдагч ботоос хамгаалалт: BOTGUARD=off — унтраана, BOTGUARD_ALLOW_IPS — чөлөөлөх IP/CIDR.
		BotGuard: httpapi.BotGuardFromEnv(os.Getenv),
	}, st, tokens, hub, fstore, log)

	base := env("PUBLIC_URL", "http://localhost"+env("ADDR", ":8080"))
	srv.OAuth = oauth.NewRegistry(base,
		oauth.Credentials{ClientID: os.Getenv("GOOGLE_CLIENT_ID"), ClientSecret: os.Getenv("GOOGLE_CLIENT_SECRET")},
		oauth.Credentials{ClientID: os.Getenv("MICROSOFT_CLIENT_ID"), ClientSecret: os.Getenv("MICROSOFT_CLIENT_SECRET")},
		oauth.Credentials{ClientID: os.Getenv("FACEBOOK_CLIENT_ID"), ClientSecret: os.Getenv("FACEBOOK_CLIENT_SECRET")},
		oauth.Credentials{ClientID: os.Getenv("INSTAGRAM_CLIENT_ID"), ClientSecret: os.Getenv("INSTAGRAM_CLIENT_SECRET")},
	)
	srv.Meet = meet.New(base, os.Getenv("GOOGLE_CLIENT_ID"), os.Getenv("GOOGLE_CLIENT_SECRET"))
	// QPay QR төлбөр: гурван утга бүгд байвал идэвхжинэ (sandbox: QPAY_URL=https://merchant-sandbox.qpay.mn/v2).
	if u, p, code := os.Getenv("QPAY_USERNAME"), os.Getenv("QPAY_PASSWORD"), os.Getenv("QPAY_INVOICE_CODE"); u != "" && p != "" && code != "" {
		srv.QPay = qpay.New(env("QPAY_URL", qpay.DefaultURL), u, p, code)
		log.Info("QPay төлбөр идэвхтэй", "url", srv.QPay.BaseURL, "callback", strings.TrimRight(base, "/")+"/api/payments/qpay")
	} else if envBool("DEV_PAYMENTS") {
		log.Info("QPay тохируулаагүй — демо QR төлбөр (DEV_PAYMENTS)")
	}
	// Хаан банк Corporate Gateway: багшийн татах хүсэлтийг банкаар шилжүүлэх (тест: KHAN_CGW_URL=https://doob.world:6442/v1).
	if k, sec := os.Getenv("KHAN_CGW_CONSUMER_KEY"), os.Getenv("KHAN_CGW_SECRET_KEY"); k != "" && sec != "" {
		srv.Khan = khanbank.New(env("KHAN_CGW_URL", khanbank.TestURL), k, sec)
		log.Info("Хаан банк CGW идэвхтэй", "test", srv.Khan.Test(), "tran_password", os.Getenv("KHAN_CGW_TRAN_PASSWORD") != "", "auto", envBool("KHAN_CGW_AUTO"))
	}
	// Verify.MN: утас баталгаажуулах (нэвтэрмэгц асууна), утсаар нууц үг сэргээх. Түлхүүр: verify.mn → API KEY (vrf_…).
	if k := strings.TrimSpace(os.Getenv("VERIFY_MN_API_KEY")); k != "" {
		srv.Verify = verifymn.New(env("VERIFY_MN_URL", verifymn.DefaultURL), k)
		log.Info("Verify.MN идэвхтэй — утас баталгаажуулах, утсаар нууц үг сэргээх", "url", srv.Verify.Base)
	}
	// Гар утасны push мэдэгдэл (FCM HTTP v1): Firebase service account-ын JSON файлын зам. Хоосон/буруу бол идэвхгүй.
	// Paused: өгөгдлийн санг сэргээх засварын горимд push сан руу хандахгүй (хүчингүй токен устгахгүй).
	if pusher := push.New(strings.TrimSpace(os.Getenv("FCM_CREDENTIALS_FILE")), st, log, push.Options{Paused: srv.InMaintenance}); pusher.Enabled() {
		pusher.Start(ctx)
		srv.Push = pusher
	}
	active := map[string]bool{}
	for _, p := range srv.OAuth.List() {
		active[p.Name] = true
		log.Info("OAuth идэвхтэй", "provider", p.Name, "callback", strings.TrimRight(base, "/")+"/auth/"+p.Name+"/callback")
	}
	// Google, Facebook-ээр нэвтрэх товч зөвхөн түлхүүр тохируулсан үед гарна — юу дутууг тодорхой хэлнэ.
	for _, n := range []string{"google", "facebook"} {
		if !active[n] {
			log.Warn("OAuth тохируулаагүй — нэвтрэх товч харагдахгүй", "provider", n,
				"env", strings.ToUpper(n)+"_CLIENT_ID, "+strings.ToUpper(n)+"_CLIENT_SECRET",
				"callback", strings.TrimRight(base, "/")+"/auth/"+n+"/callback")
		}
	}

	// Олон хуулбарт чат, мэдэгдлийг ClickHouse-оор дамжуулан бүх сервер рүү түгээнэ
	// (хуулбар бүр шинэ мөрүүдийг богино хугацаанд санамж авна; нэмэлт брокер хэрэггүй).
	if ch != nil && keeper != nil {
		if err := ch.WatchMessages(ctx, 300*time.Millisecond, log, hub.Deliver); err != nil {
			return err
		}
		if err := ch.WatchNotifications(ctx, 500*time.Millisecond, log, hub.Notify); err != nil {
			return err
		}
		srv.Publish, srv.PublishNotif = nil, nil // зөвхөн ClickHouse-оор (давхардахгүй)
		log.Info("чат/мэдэгдэл: ClickHouse-оор бүх хуулбар руу түгээнэ")
	}

	if envBool("SEED_DEMO") {
		if err := seedDemo(ctx, st, fstore); err != nil {
			log.Warn("seed", "err", err)
		}
		if err := seedRulesDemo(ctx, st); err != nil { // байгаа санд ч нэмэгдэнэ (нэг л удаа)
			log.Warn("seed жишээ сургалт", "err", err)
		}
	}

	srv.Background(ctx)
	// Protobuf API (Connect): нэг handler gRPC + gRPC-Web + JSON. Үндсэн порт дээр HTML/JSON-той зэрэгцэн,
	// h2c-ээр энгийн HTTP/2 (нээлттэй gRPC) ч үйлчилнэ.
	grpcPath, grpcHandler := grpcapi.Handler(srv)
	root := http.NewServeMux()
	root.Handle(grpcPath, grpcHandler)
	root.Handle("/", srv.Handler())
	hs := &http.Server{
		Addr:              env("ADDR", ":8080"),
		Handler:           h2c.NewHandler(root, &http2.Server{}),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       30 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       120 * time.Second,
		MaxHeaderBytes:    64 << 10,
	}
	errc := make(chan error, 1)
	go func() {
		log.Info("сервер эхэллээ", "addr", hs.Addr)
		errc <- hs.ListenAndServe()
	}()
	// GRPC_ADDR: зөвхөн Protobuf API-г тусдаа порт дээр (nginx grpc_pass, мобайл) — ижил handler.
	var gs *http.Server
	if addr := os.Getenv("GRPC_ADDR"); addr != "" {
		gmux := http.NewServeMux()
		gmux.Handle(grpcPath, grpcHandler)
		gs = &http.Server{Addr: addr, Handler: h2c.NewHandler(gmux, &http2.Server{}), ReadHeaderTimeout: 5 * time.Second, IdleTimeout: 120 * time.Second}
		go func() {
			log.Info("gRPC/Connect сервер эхэллээ", "addr", addr, "path", grpcPath)
			if err := gs.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
				errc <- fmt.Errorf("grpc: %w", err)
			}
		}()
	}
	select {
	case err := <-errc:
		return err
	case <-ctx.Done():
	}
	log.Info("зогсож байна — идэвхтэй хүсэлтүүдийг дуусгаж байна")
	sctx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
	defer cancel()
	if gs != nil {
		_ = gs.Shutdown(sctx)
	}
	return hs.Shutdown(sctx)
}
