// Package push — гар утасны push мэдэгдэл: Firebase Cloud Messaging (FCM HTTP v1).
//
// Апп доторх мэдэгдэл бүр (httpapi deliverNotifs) апп хаалттай үед ч утсанд очно. Firebase-ийн service account-ын
// JSON (FCM_CREDENTIALS_FILE)-ээр OAuth2 JWT токен авч (кэшлэж дахин ашиглана), төхөөрөмж бүрт нэг хүсэлт илгээнэ.
// Хүсэлтийн замыг хэзээ ч хүлээлгэхгүй: Enqueue зөвхөн хязгаартай дараалалд хийнэ, дүүрсэн бол хаяна (апп доторх
// мэдэгдэл хадгалагдсан хэвээр). Логт төхөөрөмжийн бүтэн токен, мэдэгдлийн агуулга, түлхүүр хэзээ ч бичихгүй.
package push

import (
	"bytes"
	"context"
	"crypto/rsa"
	"crypto/x509"
	"encoding/json"
	"encoding/pem"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"math/rand/v2"
	"net/http"
	"net/url"
	"os"
	"regexp"
	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"time"
	"unicode/utf8"

	"golang.org/x/oauth2"
	"golang.org/x/oauth2/jwt"

	"surgalt/internal/store"
)

const (
	fcmScope        = "https://www.googleapis.com/auth/firebase.messaging"
	fcmEndpoint     = "https://fcm.googleapis.com/v1/projects/%s/messages:send"
	tokenHost       = "oauth2.googleapis.com"
	defaultTokenURL = "https://" + tokenHost + "/token"

	// maxAge — үүнээс хуучин мэдэгдлийг утсанд илгээхгүй (дараалал удааширсан г.м.; апп дотор харагдсаар).
	maxAge = 15 * time.Minute
	// deviceTTL — утас унтраалттай бол FCM/APNs хадгалах хугацаа.
	deviceTTL = 24 * time.Hour

	// AndroidChannel — апп-ын Android мэдэгдлийн суваг (mobile/ үүнийг үүсгэнэ).
	AndroidChannel = "surgalt_default"

	defaultQueue   = 10_000 // хүлээгдэж буй ажлын (мэдэгдлийн багц) дээд тоо
	defaultWorkers = 8      // FCM руу зэрэг илгээх
	resolvers      = 2      // төхөөрөмжийн жагсаалт уншигч
	sendQueue      = 1024   // төхөөрөмж бүрийн илгээлтийн дотоод дараалал (дүүрвэл уншигч хүлээнэ)
	requestTimeout = 10 * time.Second
	maxAttempts    = 3 // 429 / 5xx / сүлжээний алдаанд нийт оролдлого
	maxRetryWait   = 30 * time.Second
	maxCredBytes   = 64 << 10
	maxTitleRunes  = 200 // утасны мэдэгдэлд богиносгоно (FCM-ийн 4KB хязгаараас хол)
	maxBodyRunes   = 500
	warnEvery      = time.Minute
)

// Store — илгээгчид хэрэгтэй store-ийн хэсэг (store.Store үүнийг хангана).
type Store interface {
	PushDevicesByUsers(ctx context.Context, userIDs []string) ([]store.PushDevice, error)
	DeletePushTokens(ctx context.Context, tokens []string) error
}

// Options — зөвхөн тестэд (env-ээр тохируулахгүй): FCM ба OAuth2-ийн хаяг, HTTP клиент, дарааллын хэмжээ.
type Options struct {
	// Endpoint — илгээх бүтэн хаяг; хоосон бол https://fcm.googleapis.com/v1/projects/<project_id>/messages:send.
	Endpoint string
	// TokenURL — OAuth2 токены хаяг; хоосон бол service account-ын token_uri.
	TokenURL   string
	HTTPClient *http.Client
	Workers    int           // анхдагч 8
	QueueSize  int           // анхдагч 10 000
	Backoff    time.Duration // давталтын анхны хүлээлт (анхдагч 1 секунд, дараагийнх нь 2 дахин)
	// Paused — true буцаавал (өгөгдлийн сан сэргээх засварын горим) сан руу хандахгүй: шинэ багцын төхөөрөмжийг
	// уншихгүй (хаяна), FCM хүчингүй гэсэн токеныг устгахгүй. nil бол хэзээ ч зогсохгүй. main.go-оос тохируулна.
	Paused func() bool
}

// Sender — FCM илгээгч. nil эсвэл идэвхгүй үед бүх дуудлага юу ч хийхгүй.
type Sender struct {
	log      *slog.Logger
	st       Store
	enabled  bool
	endpoint string
	ts       oauth2.TokenSource
	hc       *http.Client
	workers  int
	backoff  time.Duration
	jobs     chan []store.Notification
	sends    chan delivery
	started  atomic.Bool
	wg       sync.WaitGroup
	paused   func() bool // Options.Paused

	dropped atomic.Int64 // дараалал дүүрснээс хаягдсан мэдэгдэл
	stale   atomic.Int64 // maxAge-ээс хуучирсан тул илгээгээгүй (мэдэгдэл × төхөөрөмж эсвэл мэдэгдэл)
	warnMu  sync.Mutex
	warnAt  map[string]time.Time // давтагдах анхааруулгыг минутад нэг
}

type delivery struct {
	token string
	n     *store.Notification
}

// credentials — Firebase service account-ын JSON-ы хэрэгтэй талбарууд.
type credentials struct {
	ProjectID    string `json:"project_id"`
	ClientEmail  string `json:"client_email"`
	PrivateKey   string `json:"private_key"`
	PrivateKeyID string `json:"private_key_id"`
	TokenURI     string `json:"token_uri"`
}

var projectIDRe = regexp.MustCompile(`^[a-z0-9][a-z0-9.:-]{0,127}$`)

// loadCredentials — алдааны мессежид түлхүүрийн агуулга хэзээ ч орохгүй.
func loadCredentials(path string) (credentials, error) {
	var cr credentials
	f, err := os.Open(path)
	if err != nil {
		return cr, fmt.Errorf("файл нээгдсэнгүй: %w", err)
	}
	defer f.Close()
	raw, err := io.ReadAll(io.LimitReader(f, maxCredBytes+1))
	if err != nil {
		return cr, fmt.Errorf("файл уншиж чадсангүй: %w", err)
	}
	if len(raw) > maxCredBytes {
		return cr, errors.New("файл хэт том — service account-ын JSON биш")
	}
	if json.Unmarshal(raw, &cr) != nil {
		return cr, errors.New("JSON буруу — Firebase service account-ын түлхүүрийн файл биш")
	}
	cr.ProjectID, cr.ClientEmail, cr.TokenURI = strings.TrimSpace(cr.ProjectID), strings.TrimSpace(cr.ClientEmail), strings.TrimSpace(cr.TokenURI)
	switch {
	case cr.ProjectID == "" || cr.ClientEmail == "" || cr.PrivateKey == "":
		return cr, errors.New("project_id, client_email, private_key талбарын аль нэг нь хоосон")
	case !projectIDRe.MatchString(cr.ProjectID):
		return cr, errors.New("project_id буруу")
	case cr.TokenURI != "" && !googleTokenURI(cr.TokenURI):
		return cr, errors.New("token_uri нь https://" + tokenHost + " биш")
	}
	if err := checkKey(cr.PrivateKey); err != nil {
		return cr, err
	}
	return cr, nil
}

// googleTokenURI — token_uri зөвхөн Google-ийн OAuth2 хост (файлаар JWT-ийг өөр газар илгээлгэхгүй).
func googleTokenURI(s string) bool {
	u, err := url.Parse(s)
	return err == nil && u.Scheme == "https" && u.Host == tokenHost && u.User == nil
}

// checkKey — private_key нь PEM (PKCS#8 эсвэл PKCS#1) RSA түлхүүр эсэх (oauth2/jwt ч ийм түлхүүр шаардана).
func checkKey(s string) error {
	der := []byte(s)
	if b, _ := pem.Decode(der); b != nil {
		der = b.Bytes
	}
	k, err := x509.ParsePKCS8PrivateKey(der)
	if err != nil {
		if _, err := x509.ParsePKCS1PrivateKey(der); err != nil {
			return errors.New("private_key уншигдсангүй (PEM RSA түлхүүр биш)")
		}
		return nil
	}
	if _, ok := k.(*rsa.PrivateKey); !ok {
		return errors.New("private_key RSA түлхүүр биш")
	}
	return nil
}

// New — credFile хоосон бол идэвхгүй (Info), уншигдахгүй/буруу бол идэвхгүй (Warn); сервер ямар ч үед асна.
func New(credFile string, st Store, log *slog.Logger, o Options) *Sender {
	if log == nil {
		log = slog.New(slog.DiscardHandler)
	}
	s := &Sender{log: log, st: st, warnAt: map[string]time.Time{}, paused: o.Paused}
	if credFile == "" {
		log.Info("FCM_CREDENTIALS_FILE тохируулаагүй — гар утасны push мэдэгдэл идэвхгүй")
		return s
	}
	if st == nil {
		log.Warn("push: store алга — гар утасны push мэдэгдэл идэвхгүй")
		return s
	}
	cr, err := loadCredentials(credFile)
	if err != nil {
		log.Warn("FCM_CREDENTIALS_FILE ашиглах боломжгүй — гар утасны push мэдэгдэл идэвхгүй", "err", err)
		return s
	}
	s.workers, s.backoff = o.Workers, o.Backoff
	if s.workers <= 0 {
		s.workers = defaultWorkers
	}
	if s.backoff <= 0 {
		s.backoff = time.Second
	}
	queue := o.QueueSize
	if queue <= 0 {
		queue = defaultQueue
	}
	s.endpoint = o.Endpoint
	if s.endpoint == "" {
		s.endpoint = fmt.Sprintf(fcmEndpoint, url.PathEscape(cr.ProjectID))
	}
	tokenURL := o.TokenURL
	if tokenURL == "" {
		tokenURL = cr.TokenURI
	}
	if tokenURL == "" {
		tokenURL = defaultTokenURL
	}
	s.hc = o.HTTPClient
	tokenHC := o.HTTPClient
	if s.hc == nil {
		tr := http.DefaultTransport.(*http.Transport).Clone()
		tr.MaxIdleConnsPerHost = s.workers
		s.hc = &http.Client{Transport: tr, Timeout: requestTimeout}
		tokenHC = &http.Client{Transport: tr, Timeout: requestTimeout}
	}
	conf := &jwt.Config{Email: cr.ClientEmail, PrivateKey: []byte(cr.PrivateKey), PrivateKeyID: cr.PrivateKeyID,
		TokenURL: tokenURL, Scopes: []string{fcmScope}}
	// ReuseTokenSource: токеныг хугацаа нь дуустал (1 цаг) дахин ашиглана; авах хүсэлт tokenHC-ийн хугацаатай.
	s.ts = conf.TokenSource(context.WithValue(context.Background(), oauth2.HTTPClient, tokenHC))
	s.jobs = make(chan []store.Notification, queue)
	s.sends = make(chan delivery, sendQueue)
	s.enabled = true
	log.Info("гар утасны push мэдэгдэл (FCM) идэвхтэй", "project", cr.ProjectID)
	return s
}

// Enabled — тохиргоо зөв, илгээх боломжтой.
func (s *Sender) Enabled() bool { return s != nil && s.enabled }

// Start — ажилчдыг эхлүүлнэ; ctx цуцлагдахад одоогийн хүсэлтээ дуусгаад зогсоно (дараалалд үлдсэнийг хаяна).
func (s *Sender) Start(ctx context.Context) {
	if !s.Enabled() || !s.started.CompareAndSwap(false, true) {
		return
	}
	for range resolvers {
		s.wg.Go(func() { s.resolveLoop(ctx) })
	}
	for range s.workers {
		s.wg.Go(func() { s.sendLoop(ctx) })
	}
}

// Wait — Start-ийн ажилчид бүгд зогстол хүлээнэ.
func (s *Sender) Wait() {
	if s != nil {
		s.wg.Wait()
	}
}

// Enqueue — хадгалагдсан (ID-тай) мэдэгдлүүдийг утсанд илгээх дараалалд хийнэ; хэзээ ч хүлээлгэхгүй. ns-ийг
// Sender эзэмшинэ (дуудагч дараа нь өөрчлөхгүй). Дараалал дүүрсэн бол хаяж тоолно.
func (s *Sender) Enqueue(ns []store.Notification) {
	if !s.Enabled() || len(ns) == 0 {
		return
	}
	select {
	case s.jobs <- ns:
	default:
		total := s.dropped.Add(int64(len(ns)))
		s.warn("queue", "push дараалал дүүрсэн — мэдэгдэл утсанд илгээгдэлгүй хаягдлаа", "dropped_total", total)
	}
}

// Dropped — дараалал дүүрснээс хаягдсан мэдэгдлийн тоо (асаснаас хойш).
func (s *Sender) Dropped() int64 {
	if s == nil {
		return 0
	}
	return s.dropped.Load()
}

// Stale — хуучирсан (maxAge) тул илгээгээгүй тоо: дараалалд хүлээхдээ хуучирсан мэдэгдэл, эсвэл илгээх ээлж нь
// хэт хоцорсон төхөөрөмжийн илгээлт.
func (s *Sender) Stale() int64 {
	if s == nil {
		return 0
	}
	return s.stale.Load()
}

// tooOld — CreatedAt maxAge-ээс хуучин. Хоосон CreatedAt-ыг (store үргэлж тавьдаг) хуучирсанд тооцохгүй.
func tooOld(n *store.Notification, now time.Time) bool {
	return !n.CreatedAt.IsZero() && now.Sub(n.CreatedAt) > maxAge
}

func (s *Sender) countStale(k int) {
	total := s.stale.Add(int64(k))
	s.warn("stale", "push: хуучирсан мэдэгдэл утсанд илгээгдэлгүй хаягдлаа", "stale_total", total)
}

// warn — ижил төрлийн анхааруулгыг минутад нэг л бичнэ (FCM унасан үед лог дүүргэхгүй).
func (s *Sender) warn(key, msg string, args ...any) {
	now := time.Now()
	s.warnMu.Lock()
	if last, ok := s.warnAt[key]; ok && now.Sub(last) < warnEvery {
		s.warnMu.Unlock()
		return
	}
	s.warnAt[key] = now
	s.warnMu.Unlock()
	s.log.Warn(msg, args...)
}

// tokenHint — логт токены эхний 8 тэмдэгт л (богино бол юу ч үгүй).
func tokenHint(t string) string {
	if len(t) < 16 {
		return "…"
	}
	return t[:8] + "…"
}

func (s *Sender) resolveLoop(ctx context.Context) {
	for {
		select {
		case <-ctx.Done():
			return
		case ns := <-s.jobs:
			s.resolve(ctx, ns)
		}
	}
}

// isPaused — засварын горим (Options.Paused).
func (s *Sender) isPaused() bool { return s.paused != nil && s.paused() }

// resolve — багцын бүх хүлээн авагчийн төхөөрөмжийг нэг query-ээр уншаад төхөөрөмж бүрийг илгээх дараалалд хийнэ.
func (s *Sender) resolve(ctx context.Context, ns []store.Notification) {
	if s.isPaused() { // сан солигдож байна — уншихгүй, хуучирсан тул хаяна
		s.countStale(len(ns))
		return
	}
	now := time.Now()
	fresh := ns[:0]
	for i := range ns {
		if !tooOld(&ns[i], now) {
			fresh = append(fresh, ns[i])
		}
	}
	if k := len(ns) - len(fresh); k > 0 {
		s.countStale(k)
	}
	ns = fresh
	ids := make([]string, 0, len(ns))
	seen := make(map[string]bool, len(ns))
	for _, n := range ns {
		if n.UserID != "" && !seen[n.UserID] {
			seen[n.UserID] = true
			ids = append(ids, n.UserID)
		}
	}
	if len(ids) == 0 {
		return
	}
	cctx, cancel := context.WithTimeout(context.WithoutCancel(ctx), requestTimeout)
	devs, err := s.st.PushDevicesByUsers(cctx, ids)
	cancel()
	if err != nil {
		s.warn("devices", "push: төхөөрөмжийн жагсаалт уншиж чадсангүй", "err", err)
		return
	}
	if len(devs) == 0 {
		return
	}
	byUser := make(map[string][]string, len(devs))
	for _, d := range devs {
		byUser[d.UserID] = append(byUser[d.UserID], d.Token)
	}
	for i := range ns {
		for _, tok := range byUser[ns[i].UserID] {
			select {
			case s.sends <- delivery{token: tok, n: &ns[i]}:
			case <-ctx.Done():
				return
			}
		}
	}
}

func (s *Sender) sendLoop(ctx context.Context) {
	for {
		select {
		case <-ctx.Done():
			return
		case d := <-s.sends:
			s.deliver(ctx, d)
		}
	}
}

// result — нэг илгээлтийн үр дүн.
type result struct {
	ok, retry, deadToken bool
	config               bool // эрх эсвэл тохиргооны алдаа (401/403, UNREGISTERED-гүй 404, OAuth): токен устгахгүй
	status               int
	code                 string        // FCM-ийн errorCode (эсвэл error.status)
	retryAfter           time.Duration // < 0: сервер заагаагүй
	err                  error
}

func (s *Sender) deliver(ctx context.Context, d delivery) {
	now := time.Now()
	if tooOld(d.n, now) { // илгээх ээлж хэт хоцорсон (их хэмжээний түгээлт г.м.)
		s.countStale(1)
		return
	}
	body, err := json.Marshal(buildRequest(d.token, d.n, now))
	if err != nil {
		return
	}
	for attempt := 1; ; attempt++ {
		r := s.post(ctx, body)
		switch {
		case r.ok:
			return
		case r.deadToken:
			s.dropToken(ctx, d.token, r)
			return
		case r.config:
			s.warn("config:"+strconv.Itoa(r.status), "FCM эрх/тохиргооны алдаа — service account-ын эрх, project_id, проксиг шалгана уу (токенуудыг устгахгүй)",
				"status", r.status, "code", r.code, "err", r.err)
			return
		case !r.retry || attempt >= maxAttempts:
			s.warn("fail:"+strconv.Itoa(r.status)+":"+r.code, "FCM руу илгээж чадсангүй",
				"status", r.status, "code", r.code, "err", r.err, "attempts", attempt, "token", tokenHint(d.token))
			return
		}
		wait := r.retryAfter
		if wait < 0 {
			base := s.backoff << (attempt - 1)
			wait = base + rand.N(base/2+1) // жигд биш (олон ажилчин зэрэг давтахгүй)
		}
		wait = min(wait, maxRetryWait)
		t := time.NewTimer(wait)
		select {
		case <-ctx.Done():
			t.Stop()
			return
		case <-t.C:
		}
	}
}

// post — нэг FCM хүсэлт. Ажил зогсоход эхэлсэн хүсэлтээ дуусгана (requestTimeout хүртэл).
func (s *Sender) post(ctx context.Context, body []byte) result {
	tok, err := s.ts.Token()
	if err != nil {
		var re *oauth2.RetrieveError
		if errors.As(err, &re) && re.Response != nil && re.Response.StatusCode < 500 && re.Response.StatusCode != http.StatusTooManyRequests {
			return result{config: true, status: re.Response.StatusCode, code: "oauth2", err: err}
		}
		return result{retry: true, retryAfter: -1, code: "oauth2", err: err}
	}
	rctx, cancel := context.WithTimeout(context.WithoutCancel(ctx), requestTimeout)
	defer cancel()
	req, err := http.NewRequestWithContext(rctx, http.MethodPost, s.endpoint, bytes.NewReader(body))
	if err != nil {
		return result{err: err}
	}
	req.Header.Set("Authorization", "Bearer "+tok.AccessToken)
	req.Header.Set("Content-Type", "application/json; charset=utf-8")
	resp, err := s.hc.Do(req)
	if err != nil {
		return result{retry: true, retryAfter: -1, err: err}
	}
	defer resp.Body.Close()
	raw, _ := io.ReadAll(io.LimitReader(resp.Body, 64<<10))
	r := result{status: resp.StatusCode, retryAfter: -1}
	if resp.StatusCode/100 == 2 {
		r.ok = true
		return r
	}
	var fe fcmError
	_ = json.Unmarshal(raw, &fe)
	r.code = fe.errorCode()
	switch {
	// Токеныг зөвхөн FCM өөрөө хүчингүй гэсэн үед устгана: UNREGISTERED эсвэл токены INVALID_ARGUMENT. Кодгүй 404
	// (прокси, буруу project_id) бол тохиргооны алдаа — бүх токеныг устгахаас сэргийлнэ.
	case r.code == "UNREGISTERED":
		r.deadToken = true
	case resp.StatusCode == http.StatusBadRequest && fe.badToken():
		r.deadToken = true
	case resp.StatusCode == http.StatusUnauthorized || resp.StatusCode == http.StatusForbidden || resp.StatusCode == http.StatusNotFound:
		r.config = true
	case resp.StatusCode == http.StatusTooManyRequests || resp.StatusCode >= 500:
		r.retry = true
		r.retryAfter = parseRetryAfter(resp.Header.Get("Retry-After"), time.Now())
	}
	return r
}

// dropToken — FCM хүчингүй гэсэн токеныг (эзэмшигчээс үл хамааран) устгана.
func (s *Sender) dropToken(ctx context.Context, token string, r result) {
	if s.isPaused() { // засварын горим: сан руу бичихгүй (дараагийн илгээлтээр дахин илэрнэ)
		s.warn("paused-delete", "push: засварын горимд хүчингүй токеныг устгасангүй", "token", tokenHint(token))
		return
	}
	cctx, cancel := context.WithTimeout(context.WithoutCancel(ctx), requestTimeout)
	defer cancel()
	if err := s.st.DeletePushTokens(cctx, []string{token}); err != nil {
		s.warn("delete", "push: хүчингүй токеныг устгаж чадсангүй", "err", err, "token", tokenHint(token))
		return
	}
	s.log.Info("push: FCM хүчингүй гэсэн төхөөрөмжийг хаслаа", "status", r.status, "code", r.code, "token", tokenHint(token))
}

// parseRetryAfter — секунд эсвэл HTTP огноо; заагаагүй/буруу бол -1.
func parseRetryAfter(v string, now time.Time) time.Duration {
	v = strings.TrimSpace(v)
	if v == "" {
		return -1
	}
	if n, err := strconv.Atoi(v); err == nil {
		if n < 0 {
			return -1
		}
		return time.Duration(min(n, 3600)) * time.Second
	}
	if t, err := http.ParseTime(v); err == nil {
		return max(t.Sub(now), 0)
	}
	return -1
}

// fcmError — FCM HTTP v1-ийн алдааны хариу (google.rpc.Status).
type fcmError struct {
	Error struct {
		Message string `json:"message"`
		Status  string `json:"status"`
		Details []struct {
			ErrorCode       string `json:"errorCode"`
			FieldViolations []struct {
				Field string `json:"field"`
			} `json:"fieldViolations"`
		} `json:"details"`
	} `json:"error"`
}

func (e *fcmError) errorCode() string {
	for _, d := range e.Error.Details {
		if d.ErrorCode != "" {
			return d.ErrorCode
		}
	}
	return e.Error.Status
}

// badToken — 400 INVALID_ARGUMENT нь токентой холбоотой эсэх (бусад талбарын алдаанд токеныг устгахгүй).
func (e *fcmError) badToken() bool {
	if e.errorCode() != "INVALID_ARGUMENT" && e.Error.Status != "INVALID_ARGUMENT" {
		return false
	}
	for _, d := range e.Error.Details {
		for _, v := range d.FieldViolations {
			if v.Field == "message.token" {
				return true
			}
		}
	}
	return strings.Contains(strings.ToLower(e.Error.Message), "registration token")
}

// ---- FCM мессеж ----

type fcmRequest struct {
	Message fcmMessage `json:"message"`
}

type fcmMessage struct {
	Token        string            `json:"token"`
	Notification fcmNotification   `json:"notification"`
	Data         map[string]string `json:"data"`
	Android      fcmAndroid        `json:"android"`
	APNS         fcmAPNS           `json:"apns"`
}

type fcmNotification struct {
	Title string `json:"title"`
	Body  string `json:"body,omitempty"`
}

type fcmAndroid struct {
	Priority     string          `json:"priority"`
	TTL          string          `json:"ttl"`
	Notification fcmAndroidNotif `json:"notification"`
}

type fcmAndroidNotif struct {
	ChannelID string `json:"channel_id"`
	Tag       string `json:"tag"`
}

type fcmAPNS struct {
	Headers map[string]string `json:"headers"`
	Payload fcmAPNSPayload    `json:"payload"`
}

type fcmAPNSPayload struct {
	APS fcmAPS `json:"aps"`
}

type fcmAPS struct {
	Sound string `json:"sound"`
}

// buildRequest — нэг төхөөрөмжид илгээх мессеж (mobile/-тэй тохирсон гэрээ: data.id/type/link, Android суваг, tag).
// Утас унтраалттай бол FCM/APNs 24 цаг л хадгална (ttl, apns-expiration) — хуучирсан мэдэгдэл хожим бөөнөөр ирэхгүй.
func buildRequest(token string, n *store.Notification, now time.Time) fcmRequest {
	return fcmRequest{Message: fcmMessage{
		Token:        token,
		Notification: fcmNotification{Title: clip(n.Title, maxTitleRunes), Body: clip(n.Body, maxBodyRunes)},
		Data:         map[string]string{"id": n.ID, "type": n.Type, "link": n.Link},
		Android: fcmAndroid{Priority: "HIGH", TTL: strconv.Itoa(int(deviceTTL/time.Second)) + "s",
			Notification: fcmAndroidNotif{ChannelID: AndroidChannel, Tag: n.ID}},
		APNS: fcmAPNS{Headers: map[string]string{"apns-priority": "10", "apns-expiration": strconv.FormatInt(now.Add(deviceTTL).Unix(), 10)},
			Payload: fcmAPNSPayload{APS: fcmAPS{Sound: "default"}}},
	}}
}

// clip — n рунаас урт бол таслаж «…» залгана.
func clip(s string, n int) string {
	if utf8.RuneCountInString(s) <= n {
		return s
	}
	return string([]rune(s)[:n-1]) + "…"
}
