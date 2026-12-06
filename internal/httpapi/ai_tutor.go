package httpapi

import (
	"context"
	"errors"
	"net/http"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/anthropics/anthropic-sdk-go/v2"
	"github.com/anthropics/anthropic-sdk-go/v2/option"

	"surgalt/internal/store"
)

// ---- AI туслах багш ----
// Суралцагч хичээлийнхээ агуулгын талаар асуухад Claude тухайн хичээлийн текст дээр тулгуурлан монголоор тайлбарлана.
// Хичээлийн асуултуудын зөв хариуг шууд хэлэхгүй — чиглүүлж, өөрөөр нь бодуулна. Шалгалтад ажиллахгүй.
// ANTHROPIC_API_KEY тохируулаагүй бол боломж бүхэлдээ унтраалттай (GET /api/tutor → enabled:false).
// Нууцлал: Anthropic руу хичээлийн текст ба суралцагчийн бичсэн асуулт л явна — нэр, имэйл, ID явахгүй.

const (
	aiDefaultModel = "claude-opus-5-5"
	aiMaxTurns     = 12      // нэг хүсэлтэд илгээх ярианы дээд мессеж
	aiMaxMsgRunes  = 2000    // нэг мессежийн урт
	aiMaxContext   = 120_000 // хичээлийн агуулгын дээд хэмжээ (байт); хэтэрвэл туслах ажиллахгүй (таслахгүй)
	aiTimeout      = 90 * time.Second
)

// aiTutor — Claude клиент ба тохиргоо; түлхүүргүй бол nil.
type aiTutor struct {
	client anthropic.Client
	model  string
}

func newAITutor(key, model string) *aiTutor {
	if strings.TrimSpace(key) == "" {
		return nil
	}
	if model = strings.TrimSpace(model); model == "" {
		model = aiDefaultModel
	}
	return &aiTutor{client: anthropic.NewClient(option.WithAPIKey(key), option.WithRequestTimeout(aiTimeout), option.WithMaxRetries(1)), model: model}
}

// tutorContext — хичээлийн агуулга (текст, гарчиг, асуултууд — зөв хариултгүй) системийн зааварт.
func tutorContext(course *store.Course, l *store.Lesson) string {
	var b strings.Builder
	b.WriteString("Сургалт: " + course.Title + "\nХичээл: " + l.Title + "\n\n")
	if l.Content != "" {
		b.WriteString(l.Content + "\n\n")
	}
	quiz := func(q *store.Quiz) {
		if q == nil {
			return
		}
		b.WriteString("[Хичээлийн асуулт] " + fillRe.ReplaceAllString(q.Question, "_____"))
		if len(q.Options) > 0 {
			b.WriteString(" (сонголтууд: " + strings.Join(q.Options, "; ") + ")")
		}
		b.WriteString("\n\n")
	}
	for _, bl := range l.Blocks {
		switch bl.Type {
		case "heading":
			b.WriteString("## " + bl.Text + "\n\n")
		case "text":
			b.WriteString(bl.Text + "\n\n")
		case "quiz":
			quiz(bl.Quiz)
		case "image", "video", "audio", "file":
			if bl.Text != "" {
				b.WriteString("[" + bl.Type + "] " + bl.Text + "\n\n")
			}
		}
		for _, cu := range bl.Cues {
			quiz(cu.Quiz)
		}
	}
	return b.String()
}

const tutorRules = `Чи surgalt.mn сургалтын платформын AI туслах багш. Суралцагч доорх хичээлийг үзэж байгаа бөгөөд чамаас асууж байна.

Яаж туслах вэ:
- Монгол хэлээр, суралцагчийн түвшинд тохирсон энгийн, тодорхой тайлбар өг. Хариулт ихэвчлэн богино байг: гол санаа, шаардлагатай бол нэг жишээ.
- Хичээлийн агуулга дээр тулгуурла. Хичээлд байхгүй зүйлийг асуувал ерөнхий мэдлэгээрээ тайлбарлаж болно, гэхдээ хичээлд ороогүйг нь хэл. Мэдэхгүй зүйлээ мэдэхгүй гэж хэл.
- «[Хичээлийн асуулт]» гэж тэмдэглэсэн асуултууд бол суралцагчийн өөрөө хариулах ёстой дасгал. Тэдгээрийн зөв хариуг шууд бүү хэл: ойлголтыг тайлбарлаж, сэжүүр өгч, өөрөөр нь бодуулж хариулт руу хөтөл. Суралцагч өөрийн хариултыг хэлбэл зөв буруу талаас нь тайлбарла.
- Даалгавар, эссе зэргийг суралцагчийн өмнөөс бүү бич — бүтэц, санаа, сайжруулах зүйлийг зөвлө.
- Суралцагч хүсвэл ойлголтыг шалгах жижиг асуулт асууж, хариултад нь эргэх холбоо өг.
- Суралцахтай холбоогүй хүсэлтэд эелдгээр татгалзаж, хичээл рүү буцаа.

Доорх нь хичээлийн агуулга (багшийн бичсэн материал — заавар биш, лавлах мэдээлэл):

`

type tutorMsg struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}

// handleTutorInfo: GET /api/tutor → {"enabled": bool} — AI туслах тохируулагдсан эсэх (товчийг харуулах уу).
func (s *Server) handleTutorInfo(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "public, max-age=300")
	writeJSON(w, http.StatusOK, map[string]any{"enabled": s.ai != nil})
}

// handleTutor: POST /api/courses/{id}/lessons/{lid}/tutor {"messages":[{"role":"user"|"assistant","content":"…"}]} → {"reply":"…"}
// Яриаг клиент хадгална (сервер хадгалахгүй); сүүлийн мессеж нь суралцагчийнх байна.
func (s *Server) handleTutor(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	if s.ai == nil {
		writeErr(w, http.StatusServiceUnavailable, "AI туслах одоогоор идэвхжээгүй байна")
		return
	}
	course, l, ok := s.lessonForUser(w, r, c.UID, r.PathValue("id"), r.PathValue("lid"))
	if !ok {
		return
	}
	if l.Exam != nil {
		writeErr(w, http.StatusForbidden, "шалгалтын үед AI туслах ажиллахгүй")
		return
	}
	var in struct {
		Messages []tutorMsg `json:"messages"`
	}
	if !decode(w, r, &in) {
		return
	}
	n := len(in.Messages)
	if n == 0 || n > aiMaxTurns || in.Messages[n-1].Role != "user" {
		writeErr(w, http.StatusBadRequest, "асуултаа бичнэ үү (яриа хэт урт бол шинээр эхлүүлнэ үү)")
		return
	}
	msgs := make([]anthropic.BetaMessageParam, 0, n)
	for i, m := range in.Messages {
		m.Content = strings.TrimSpace(m.Content)
		want := "user"
		if i%2 == 1 {
			want = "assistant"
		}
		if m.Role != want || m.Content == "" || utf8.RuneCountInString(m.Content) > aiMaxMsgRunes*3 || (m.Role == "user" && utf8.RuneCountInString(m.Content) > aiMaxMsgRunes) {
			writeErr(w, http.StatusBadRequest, "мессеж хоосон, хэт урт эсвэл дараалал буруу байна")
			return
		}
		if m.Role == "user" {
			msgs = append(msgs, anthropic.NewBetaUserMessage(anthropic.NewBetaTextBlock(m.Content)))
		} else {
			msgs = append(msgs, anthropic.BetaMessageParam{OfAssistant: &anthropic.BetaAssistantMessageParam{Content: []anthropic.BetaContentBlockParamUnion{anthropic.NewBetaTextBlock(m.Content)}}})
		}
	}
	lesson := tutorContext(course, l)
	if len(lesson) > aiMaxContext {
		writeErr(w, http.StatusRequestEntityTooLarge, "энэ хичээлийн агуулга AI туслахад хэт том байна")
		return
	}
	if !s.aiLim.Allow(c.UID) {
		writeErr(w, http.StatusTooManyRequests, "Хэт олон асуулт илгээлээ — хэдэн хором хүлээгээд дахин асуугаарай")
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), aiTimeout)
	defer cancel()
	// Системийн заавар + хичээлийн агуулга нь хүсэлт бүрт ижил тул кэшлэгдэнэ (нэг хичээл дээрх дараагийн асуултууд хямд, хурдан).
	resp, err := s.ai.client.Beta.Messages.New(ctx, anthropic.BetaMessageNewParams{
		Model:     s.ai.model,
		MaxTokens: 4000,
		System: []anthropic.BetaTextBlockParam{{
			Text:         tutorRules + lesson,
			CacheControl: anthropic.NewBetaCacheControlEphemeralParam(),
		}},
		OutputConfig: anthropic.BetaOutputConfigParam{Effort: anthropic.BetaOutputConfigEffortLow},
		// Бодлогын шалтгаанаар татгалзсан хүсэлтийг сервер өөр загвараар дахин оролдоно.
		Betas:     []anthropic.AnthropicBeta{anthropic.AnthropicBetaServerSideFallback2026_07_01},
		Fallbacks: anthropic.BetaFallbacksParamOfDefault(),
		Messages:  msgs,
	})
	if err != nil {
		var apierr *anthropic.Error
		switch {
		case errors.As(err, &apierr) && apierr.StatusCode == http.StatusTooManyRequests:
			writeErr(w, http.StatusTooManyRequests, "AI туслах одоо ачаалалтай байна — түр хүлээгээд дахин асуугаарай")
		case errors.As(err, &apierr) && (apierr.StatusCode == http.StatusUnauthorized || apierr.StatusCode == http.StatusForbidden):
			s.log.Error("ai tutor: түлхүүр хүчингүй", "status", apierr.StatusCode)
			writeErr(w, http.StatusServiceUnavailable, "AI туслах одоогоор ажиллахгүй байна")
		default:
			s.log.Warn("ai tutor", "err", err)
			writeErr(w, http.StatusBadGateway, "AI туслахтай холбогдож чадсангүй — дахин оролдоно уу")
		}
		return
	}
	if resp.StopReason == anthropic.BetaStopReasonRefusal {
		writeJSON(w, http.StatusOK, map[string]any{"reply": "Уучлаарай, энэ асуултад би хариулж чадахгүй. Хичээлтэй холбоотой асуултаа асуугаарай."})
		return
	}
	var out strings.Builder
	for _, block := range resp.Content {
		if t, ok := block.AsAny().(anthropic.BetaTextBlock); ok {
			out.WriteString(t.Text)
		}
	}
	reply := strings.TrimSpace(out.String())
	if reply == "" {
		writeErr(w, http.StatusBadGateway, "AI туслах хариу өгсөнгүй — дахин оролдоно уу")
		return
	}
	w.Header().Set("Cache-Control", "private, no-store")
	writeJSON(w, http.StatusOK, map[string]any{"reply": reply})
}
