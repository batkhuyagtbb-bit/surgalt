# surgalt.mn REST API — мобайл апп-ын гэрээ (2026-11-30, Go эх кодоос)

# surgalt.mn REST API contract for a Flutter app (derived from Go source)

Paths are relative to `e:\new_www\surgalt\internal\httpapi\` unless noted. `server.go:250-515` registers the routes.

## 0. Global conventions

**Base URL and versioning**
- Base URL is the site origin (`PUBLIC_URL`, e.g. `https://surgalt.mn`). There is no `/v1` prefix and no API versioning. The JSON REST API lives under `/api/...`.
- A second API exists: Connect/gRPC at `/surgalt.v1.Surgalt/<Method>` (`cmd/server/main.go:377`). It is mounted on the same port. An optional `GRPC_ADDR` serves it on a separate port.
- The web client uses Connect-JSON only for `StartSession` and `BeatOnce`.

**Auth header**
- Send `Authorization: Bearer <token>`. The token is the only credential. There are no session cookies for user APIs (`respond.go:bearer`).
- `principal()` and `requireUser()` are in `respond.go:58-90`.

**Error format**
- Errors use `{"error":"<Mongolian message>"}` (`respond.go:writeErr`).
- Some errors carry extra fields:
  - 402 lesson payment: `lesson_price`, `course_price`
  - 423 drip lock: `state` (a LessonState)
  - 423 attention block: `blocked`
  - 403 locked course: `need_code:true`
  - 402 teacher plan: `code:"plan_expired"`
  - 400 captcha: `code:"captcha"`
- Status codes in use:
  - 400 validation
  - 401 `нэвтэрнэ үү` (missing, expired or invalid token)
  - 402 payment required (lesson) or plan expired (teacher)
  - 403 forbidden
  - 404 not found, also used for hidden lessons
  - 409 conflict
  - 423 locked (drip or blocked)
  - 429 rate limit
  - 503
- Many mutations return 204 with an empty body: notifications/read, chat read/typing, reviews done, story-view with nothing to record, DELETE.
- `decode()` (`respond.go:26`) limits JSON bodies to 1 MB and calls `DisallowUnknownFields`. Sending any unknown JSON key returns 400 `JSON буруу: ...`. Send only the documented fields.
- It does not check Content-Type, but send `application/json`.

**Field naming**
- REST JSON uses snake_case.
- Connect-JSON responses use camelCase (`sessionId`, `activeDoneSec`) and error bodies of the form `{"code":"not_found","message":...}` (`static/app.js:2421`).

**Pagination** is inconsistent per endpoint:
- Roster and student lists use `?q=&offset=&limit=`. The body is a plain array and the total is in the `X-Total-Count` header (`roster.go:117-150`). Max limit is 1000.
- `/api/search?q=&tag=free|paid|cert|exam&page=` returns `{items:[SearchHit],total,page,pages,per_page(30)}` (`search.go:322-342`). SearchHit is `{course_id,title,teacher:PublicTeacher,price,lessons,free_lessons,views,tags[],match?}`.
- Notifications use `?before=<notifId>`, 50 per page, with `more:bool`.
- Chat messages use `?before=<messageId>`, 50 per page.

**CORS**
- None. No `Access-Control-*` headers exist anywhere. This is irrelevant for native HTTP clients.
- Bearer-token requests have no Origin/sameOrigin check. `sameOrigin()` (`admin.go:80`) is used only for admin-cookie and moderation endpoints (`moderation.go:210`).
- The WebSocket handshake uses `coder/websocket.Accept(w,r,nil)` (`handlers_chat.go:455`). That library rejects the connection only if an `Origin` header is present and differs from Host. Dart's `WebSocket.connect` sends no Origin by default, so it is accepted. If you set Origin, it must equal the site host.

**Rate limits** (`server.go:~170-200`, `limitMW` at `server.go:581`)
- Global is 30 req/s per IP, burst 60 (`RATE_LIMIT_RPS`, `RATE_BURST`). It exceeds on 429 with `Retry-After: 1`. Mobile clients behind carrier NAT share IPs.
- `authLim` is 1 req/s, burst 10 per IP. It covers:
  - register
  - login
  - forgot
  - forgot/phone
  - reset
  - PUT username
  - OAuth start
- Other limits:
  - Course password unlock: 6 attempts, then 1 per 30 s, keyed by user+course and by IP.
  - Chat send and upload: 2/s, burst 10.
  - `/api/me/reviews/{lid}/done`: over the limit it silently returns 204.
  - Board/story: `boardLim` 25/s.

**Captcha**
- Captcha is NOT required on login or register (`handlers_auth.go:29,143` have no captcha).
- It is required only on `POST /api/auth/forgot` and `POST /api/auth/forgot/phone`. Fields are `captcha_id` and `captcha` (4 digits).
- `GET /api/auth/captcha` returns `{id, image:"data:image/png;base64,..."}`. Codes are single-use with a 10-minute TTL (`captcha.go:119`). A wrong code returns 400 `{error, code:"captcha"}`.

**Push notifications**: none exist (no FCM/APNs code). Real-time delivery is the WebSocket only.

**Account model quirk**: every registration and login makes the account `role:"teacher"` (`handlers_auth.go:~58,112-142` asTeacher). Registration ignores the `role` field. "Student" and "teacher" are therefore not separate accounts. Everyone can both learn and teach. Teacher features are gated by plan: 402 `plan_expired` after the free trial ends. Decide teacher-vs-student UI from data (e.g. `GET /api/me/courses` non-empty), not from `role`.

## 1. Auth

**Token**
- Format is `base64url(JSON claims) + "." + base64url(HMAC-SHA256)` (`internal/auth/token.go`).
- Claims are `{uid, gid?, role, name(=username), exp(unix seconds), iat(unix ms)}`.
- Lifetime is a fixed 7 days (`cmd/server/main.go:277`).
- There is no refresh endpoint and no sliding expiry. After 7 days the app must prompt for a re-login.
- The client can read `exp` by decoding the payload segment.
- The token is invalidated early only by:
  - password reset (`TokensAfter` set; the server caches this for 5 minutes, `account.go:17`)
  - account deletion
- There is no logout endpoint. Logout is purely client-side: drop the token. The web does `Auth.clear()` (`static/app.js:827`).
- A 401 on any call means the token is dead.

**POST /api/auth/register** (`handlers_auth.go:29`)
- Auth: none. Rate limit: authLim.
- Body:
  ```
  { username?: string,        // a-z0-9_ 3-32; empty = auto from email
    email: string,
    password: string,         // 6-72 chars
    display_name?: string,    // <=80
    accept_terms: true,       // REQUIRED, else 400
    role?: string }           // ignored
  ```
- Response 201 is `authResp = {token:string, user:meView}`.
- Errors: 400 (validation), 409 (email or username already used), 429.

**POST /api/auth/login** (`handlers_auth.go:143`)
- Body is `{email:string, password:string}`. The email lookup is case-sensitive after trim, so lowercase it client-side.
- 200 returns `{token, user:meView}`.
- Errors: 401 `имэйл эсвэл нууц үг буруу байна` (also for OAuth-only accounts that have no password), 429.

**meView** (`legal.go:17-41`, also returned by `GET /api/me`, PUT /api/me/profile and PUT /api/me/name). It embeds `store.User` (`store/models.go:23`):
- `id`
- `username`
- `email?`
- `role` ("teacher" or "student")
- `display_name`
- `headline`
- `bio`
- `avatar_url`
- `cover_url`
- `cover_y:int`
- `subjects:string[]`
- `location`
- `links:{website|facebook|instagram|youtube:string}`
- `created_at`
- `storage_extra_bytes:int`
- `storage_expires_at?`
- `meet_connected:bool`
- `profile_views:int`

It also adds:
- `phone:string`
- `consent_version`
- `consent_needed:bool`
- `is_admin?:bool`
- `phone_verified`
- `phone_pending`
- `phone_required:bool`
- `rank_key`
- `rank_hidden:bool`
- `org?:{commission_pct,storage_mb,programs[{id,name,description}]}`
- `orgs?:[TeacherRef]`. This is only on GET /api/me. It lists managed organizations.

Notes on flags:
- `consent_needed` true means you should show the terms and call `POST /api/me/consent {"version":"2026-10-12"}` (`legal.go:14`, version constant `TermsVersion`).
- `phone_required` appears to be a UI prompt only.

**GET /api/me** (`handlers_auth.go:175`)
- Auth: any registered user (guests get 401). Response is meView.
- The web calls this after OAuth to hydrate `sg_user`.

**Password reset**
- `POST /api/auth/forgot {email, captcha_id, captcha}` always returns `{"ok":true}`. Responses are 503 if mail is not configured, 400 for a bad captcha, 429 on rate limit (`reset.go:40`).
- The server emails a link `<base>/reset#t=<sealedToken>`, valid for 1 hour (`reset.go:~80`).
- `POST /api/auth/reset {token, password}` returns `{token,user}`, a fresh login (`reset.go:132`). It invalidates all earlier tokens.
- The app can open `/reset#t=...` in a WebView or intercept it as a deep link.
- Phone-based variant: `POST /api/auth/forgot/phone {phone, captcha_id, captcha}`, then `POST /api/auth/forgot/phone/check` (`phone_verify.go:232,272`).
- `GET /api/auth/recovery` exists but is not examined.

**OAuth (web flow)** (`handlers_oauth.go`)
- `GET /api/auth/providers` returns `[{name:"google"|"facebook"|"microsoft"|"instagram", label, url:"/auth/<name>/start", short}]`. It only lists configured providers. Cache is 5 minutes.
- Start: `GET /auth/{provider}/start?next=/path`.
  - It sets an HttpOnly `surgalt_oauth` cookie (Path=/auth/, SameSite=Lax, 10 minutes, Secure on https) holding sealed state and the PKCE verifier.
  - Then it 302s to the provider.
- Callback: `GET /auth/{provider}/callback` verifies the cookie and state, exchanges the code, finds or creates the user (auto-registers as teacher, links by verified email), and issues a token.
  - It then 302s to `/login#token=<jwt>&next=<next>`. The token is in the URL fragment.
  - On error it redirects to `/login#error=<msg>`.
- `next` is restricted by `safeNext` to paths starting with `/` (not `//`). It cannot be a custom scheme or an absolute URL.
- For the web, `loginPage()` reads `#token`, calls `api("/api/me",{token})`, then `Auth.set(tok,user)` and navigates to `next` (`static/app.js:6755-6765`).
- Reusing this from mobile:
  - The server has no mobile redirect support. The callback always lands on `https://<host>/login#token=...`.
  - WebView: start and callback must share one cookie jar, which a single WebView does. Intercept the navigation to `/login#token=` (Flutter `NavigationDelegate.onUrlChange`/`onNavigationRequest`) and read the fragment. Or let the page finish and read `localStorage.sg_token` via `runJavaScriptReturningResult`.
  - Google blocks embedded WebViews (`403 disallowed_useragent`). The server only special-cases Facebook/Instagram/Messenger in-app UAs (`inAppBrowser`, `handlers_oauth.go:~58`).
  - Facebook, Microsoft and Instagram in a WebView are untested. Google would need a system browser (Custom Tab / ASWebAuthenticationSession). There the redirect target is `https://surgalt.mn/login#token=...`. It can only be captured via Android App Links / iOS Universal Links on that domain. No custom-scheme redirect exists. A server change would be needed otherwise (e.g. allow a mobile redirect URI).
  - I did not verify whether the fragment survives App Link / Universal Link delivery.
- Native-friendly fallback: email/password via REST (section 1), which needs no browser.

## 2. Student home — GET /api/me/home (`handlers_home.go:274`, `Home` struct at ~:240)

- Auth: `requireUser`. `?lite=1` returns a reduced payload (chats and teachers only; no meetings, teacher panel or rank).
- Response `Home`:
  ```
  { user: meView,
    courses: [HomeCourse{course: Course, teacher: TeacherBrief|null, access:"full"|"enrolled"|"lessons", owned_lessons:int}],
    lessons: [HomeLesson{course_id,lesson_id,title,paid_at?}],
    pending: [HomeOrder{id,kind,course_id,lesson_id?,title,amount,created_at}],   // unpaid orders
    meetings: [HomeMeeting{id,title,course_id,course_title,starts_at,duration_min,meet_url?,price?,members_free?,bought?,
                           booking?,mode?,location?,teacher_username?}],
    teachers: [TeacherBrief{id,username,display_name,headline,avatar_url}],
    chats: [HomeChat{id,kind:""|"group"|"dm"|"team",course_id?,title?,teacher:TeacherBrief|null,last_message,last_message_at}],
    teacher?: HomeTeacherPanel{insights{score,level,tips[]},courses,published,students,profile_views},
    rank?: RankInfo, course_ranks:[{course_id,title,rank:RankInfo,lessons:[LessonRank]}],
    tasks: [HomeTask{course_id,course_title,lesson_id,title,kind:"exam"|"assignment",due:DueState,
                     status:"open|submitted|graded|passed|failed|need_pay|closed",score?,max_score?,feedback?,exam_best?,exam_count?,submitted_at?,extra?}],
    rank_awarded?:bool }
  ```
- `Course` (`store/models.go:186`) has these fields:
  - `id`, `teacher_id`, `title`, `description`
  - `price:int` (MNT), `published`, `drip`, `unlock_all_paid`
  - `cover` ("t01..t120" means `/static/covers/<id>.svg`)
  - `camera`, `certificate`, `locked:bool` (has a password; the code is never exposed)
  - `max_warnings`, `block_hours`, `block_minutes`
  - `program_id?`, `teachers?[]`
  - `lesson_count`, `free_lesson_count`, `views`, `created_at`, `updated_at`
- `RankInfo` (`rank.go:47`) has these fields:
  - `points`, `level`, `name`, `next?`, `lessons`, `honest`, `cheated`
  - `integration`, `insignia`, `emoji`, `meaning`, `progress`, `tips?`, `average?`
- `DueState` (`assignment.go:25`) has these fields:
  - `start_at?`, `at?`, `policy?`
  - `not_started`, `late`, `open`, `need_pay`, `closed`
  - `fee?`, `entry_fee?`, `late_fee?`, `paid?`
- The drip-state and rank shapes appear again in section 3.
- Chat list for students comes from here (`chats`). `GET /api/me/conversations` is teacher-only (`requireTeacher`, `handlers_chat.go:~420`).
- Also useful:
  - `GET /api/me/enrollments` returns `[Course]`.
  - `GET /api/search` (see Pagination above).

## 3. Course

**GET /api/courses/{id}** (`public.go:384`, `handlePublicCourse`)
- Auth: none. It is cached 30 s and ETag-served.
- Response `PublicCourse`:
  ```
  { course: Course,
    teacher: PublicTeacher{id,username,display_name,headline,bio,avatar_url,cover_url,cover_y,subjects[],location,links[{key,label,url}],
                           joined_year,student_count,course_count,lesson_count,free_lesson_count,phone_hint?,slot_count},
    org?:bool, teachers?:[TeacherRef], program?:string,
    lessons: [PublicLesson{id,title,is_free,locked?,price,position,unlock_after_h,always_open,format?,mode?,section?,active_min?,
                           exam?:Exam,assignment?:Assignment,discussion,unlock_rule?}],
    sections: [{title, lessons:[PublicLesson]}], grouped:bool }
  ```
- Unpublished courses return 404 for non-owners. Lesson content is not included.

**GET /api/courses/{id}/access** (`handlers_course.go:861`)
- Auth: `requireUser`. Header `Cache-Control: private, no-store`. Optional `?view=student` is for owner preview.
- Response:
  ```
  { enrolled:bool, owner:bool,
    all:bool,            // every lesson open payment-wise
    lessons:[lessonId],  // individually purchased lesson ids
    need_code:bool,      // password course not yet unlocked
    states: { <lessonId>: LessonState{open:bool, reason?:"prev|quiz|timer|active|exam|complete|manual", prev_title?, unlock_at?, quiz_left?, quiz_total?, active_left?, active_min?} },
    progress: { <lessonId>: LessonProgress{lesson_id,viewed_at,completed_at?,quiz?:{<blockId>:bool},quiz_done_at?} },
    done:int, total:int,
    ranks:{<lessonId>:LessonRank}, rank:RankInfo, rank_total:RankInfo, rank_awarded:bool,
    blocks:{<lessonId>:LessonBlock{lesson_id,title?,at,until?,reason?,count}},   // attention-system blocks
    max_warnings:int }
  ```
- `states[lid].open=false` means GET lesson will return 423.
- Hidden lessons are omitted for non-owners.

**Enroll in a free course: POST /api/courses/{id}/enroll** (`handlers_course.go:1036`, empty body)
- Auth: `requireUser`.
- Free course (price 0): 201 `{enrolled:true}`. Already enrolled returns 200 `{enrolled:true}`.
- Paid course: 201 `{enrolled:false, order:Order, payment:{amount,base,fee,fee_pct,currency:"MNT",dev_pay,provider:""|"qpay"|"demo", qr?:"data:image/png;base64,...", urls?:[{name,description,logo,link}], pay_url?, error?}}`.
- Errors: 403 `{need_code:true}` (password course), 404, 400 (own course), 403 seller plan expired.

**Unlock a password course: POST /api/courses/{id}/unlock {"code":string}** (`course_code.go:44`)
- 200 `{enrolled:true}`. 403 wrong code, 429 rate limit (6 attempts, then 1 per 30 s).
- Codes are 4-64 characters and are normalized before comparison.

**Buy a single lesson: POST /api/courses/{id}/lessons/{lid}/buy** (`handlers_course.go:679`)
- Returns `{unlocked:true}` or `{order, payment}`, same shape as above.

**Payment polling: GET /api/orders/{id}** (`handlers_course.go:1091`)
- Returns `Order{id,kind,user_id,course_id?,lesson_id?,title?,amount,fee?,status:"pending"|"paid",created_at,paid_at?}`.
- It also syncs the status from QPay. Poll this until `status=="paid"`, then re-fetch `/access`.

**Payment entry point for the app**
- The web renders its own in-page QR window on `/c/{id}`. That flow depends on JS UI in `static/app.js` (`payWindow`).
- Simplest approach is to open `/c/{id}` in the WebView. A native alternative is calling `/enroll` and showing `payment.qr` plus `payment.urls[].link` (QPay bank deeplinks), then polling the order.
- The provider is QPay when configured. `DEV_PAYMENTS` enables demo pay.
- The demo page `/pay/{id}?t=<mac>` is only valid with the MAC.

## 4. Lesson

**GET /api/courses/{id}/lessons/{lid}[?include=highlights,discussion]** (`handlers_course.go:927`)
- Auth: `requireUser`. Enrollment is not required for free lessons.
- Status codes:
  - 402 `{error, lesson_price, course_price}`
  - 423 `{error, state:LessonState}` (drip) or `{error, blocked:LessonBlock}` (attention block)
  - 404 (hidden or unpublished)
- On success it calls `MarkLessonViewed` for non-owners.
- Response is `store.Lesson` (`models.go:226`):
  ```
  { id, course_id, title,
    content: string,       // legacy plain text
    video_url: string,     // legacy main video; viewer-rewritten
    is_free, price, unlock_after_h, always_open, format, mode, section, active_min, discussion, position, created_at,
    unlock_rule?, hidden?,
    exam?: {time_min,attempts,pass_pct,shuffle,show_answers,due:{start_at?,at?,late?,late_fee?,fee?}},
    assignment?: {due,max_score,allow_files,words?,resubmit,grading?,rubric?},
    blocks: [Block] }
  ```
- With `include=` the response gains `_highlights:{highlights:[Highlight]}` and `_discussion` (the `discussionData` shape was not examined).
- **Exam lessons**: `blocks` has all `quiz` blocks stripped (`examIntro`). Questions arrive via `GET .../exam`, `POST .../exam/start`, `POST .../exam/submit` (`server.go:352-354`; shapes not examined).
- **Block** (`models.go:269`) has these fields:
  - `id` (`^[a-z0-9]{4,16}$`)
  - `type` is one of text | heading | image | audio | video | file | quiz | embed | cloud | board
  - `text?`
  - `html?` (text blocks; server-sanitized rich HTML, already rewritten via `richMedia`). LaTeX formulas
    (`richtext.go`, `richClasses`) arrive as exactly two span forms, with the TeX as the span's text (HTML-escaped,
    e.g. `a&lt;b`), no child elements and no other attributes:
    - `<span class="rt-math">TEX</span>`: inline formula, flows inside the paragraph.
    - `<span class="rt-math rt-math-d">TEX</span>`: display formula, on its own line, centred.

    The web renders them with KaTeX. The app renders them natively with `flutter_math_fork`
    (`features/lesson/math_tex.dart`, `RichHtmlFactory` on `HtmlWidget`). The formula takes the surrounding text's
    size and colour, scaled ×1.21 like KaTeX. A display formula wider than the screen scrolls horizontally. An inline
    formula wider than the line shrinks to fit. Invalid TeX shows as monospace source. Places that show plain text
    (search, notifications) read the TeX as is.
  - `url?`, `name?`, `size?`
  - `quiz?`, `height?` (embed, px)
  - `parts?:string[]` (video split into 6-minute MP4 segments, played in order)
  - `download?:bool`
  - `max?:int` (cloud: words per student; board: team count)
- Per type:
  - `text`: use `html` if present, else `text` (mini-markdown: `**bold**`, `*it*`, `__u__`, `==hl==`, `[link](url)`, `- ` lists, `> ` quotes).
  - `heading`: `text`.
  - `image`, `audio`, `video`, `file`: `url` plus an optional caption in `text`.
  - `embed`: `text` holds raw teacher HTML. The web renders it in a sandboxed iframe via `/embed-frame`; use a WebView.
  - `cloud` (word cloud) and `board` (whiteboard) are interactive; they need a WebView (`/api/courses/{id}/lessons/{lid}/cloud/{bid}`, `/board/{bid}...`).
- **Quiz** (`Quiz` struct, `models.go:293`), as seen by students (`viewerQuiz`, `quiz.go:185`): the answer key and explanation are stripped.
  - `kind`: single | multi | text | match | image
  - `question`
  - `image?` (a signed URL)
  - `options?`
  - `multi?`
  - `left?`, `right?` (match: the right column is shuffled deterministically by block id, via `matchPerm`)
  - `points?`
- **Media URL forms returned in `url`/`parts[]`/`video_url`** (`media.go:44` viewerMedia, `handlers_blocks.go:183`):
  - `yt:<token>`: YouTube. `<token>` = base64url-no-padding of the REVERSED 11-char video ID (`obfuscate`). To decode: base64url-decode, reverse the bytes, giving the YouTube ID.
  - `vm:<token>`: Vimeo, same encoding. The result is the numeric ID.
  - `/api/media/<ticket>/video.mp4` (legacy `video.webm`), `/audio.<ext>`, or `/doc.pdf|pptx|docx|...`: private uploaded video/audio/documents, and external (non-YT) direct https media proxied by the server.
  - `/files/<teacherId>/private/<name>?exp=<unix>&sig=<hmac>`: other private files such as images and downloadable files. Signed, valid roughly 6-12 h (6 h TTL rounded up to the next 6 h window, `stableExp`).
  - `/files/<teacherId>/public/<name>`: public files, no signature, cached 30 days.
  - Plain `http(s)://...`: external, as is. Prefix relative paths with the base URL.
- **Video format**: uploads in `.mp4/.mov/.m4v/.webm/.mkv/.avi` are transcoded to MP4 (H.264 High + AAC stereo, `moov` first / faststart, max 1280 px wide, constant frame rate capped at 30 fps) split into 6-minute segments when ffmpeg is present (`internal/files/video.go`, `h264Args`; `Block.parts` lists the segments). It plays natively in iOS AVPlayer, Android ExoPlayer and every browser. Older uploads were WebM (VP9); lessons may still store `<name>.webm` paths, but once the file is converted (`surgalt video-mp4 -apply`) the server resolves them to `<name>.mp4`, so the client always receives `.../video.mp4` tickets. A `.webm` URL can only appear for a file that has not been converted yet; Android plays it, iOS needs the WebView fallback. YouTube/Vimeo need their iframe player.
- **Study session (activity tracking)**: REST and Connect both exist.
  - REST: `POST /api/activity/start {course_id, lesson_id, kind?:"lesson"|"exam"}` (`activity.go:111`) returns `{session_id, watermark:{name,id,ip}, policy:{camera,ping_sec(300),ping_answer_sec(30),idle_sec(120),beat_sec(15),active_min,active_done_sec,owner,max_warn}}`. `POST /api/activity/beat` (`activity.go:166`) returns `{ok:true, active_done_sec}`.
  - Beat body: `{session_id, active:int, idle:int, away:int, focus_sum?:float, focus_n?:int, camera?:bool, attempt_id?, end?:string, events?:[{type,detail}]}`. The seconds are capped to elapsed time since the previous beat (max 180).
  - `end` is `"closed"` or an event type. Valid event types are in `activity.go:eventInfo`: tab_switch, copy, context_menu, print, save, screenshot, devtools, download, idle, cursor_out, ping_missed, auto_block, face_missing, eyes_closed, look_away, head_down, phone, camera_off, and more. `exam_*` and `teacher_*` types are ignored from clients.
  - Beat errors: 404 "сесс олдсонгүй" (the web restarts the session on it) and 409 "сесс дууссан".
  - The web uses Connect-JSON: `POST /surgalt.v1.Surgalt/StartSession {courseId, lessonId, kind}` returns `{sessionId, watermark, policy}`; `BeatOnce {sessionId, active, idle, away, events, end}` returns `{ok, activeDoneSec}`. Beat interval is 15 s (`static/app.js:2412-2430`). REST is simpler for Flutter and also returns `max_warn`. The proto `Policy` lacks `max_warn`.
  - Starting a session runs the same access checks as GET lesson (402/423/404).
  - A native viewer that never sends beats gets no `active` minutes. This matters for lessons with `active_min>0`, because complete returns 409 until enough active seconds are recorded.
- **Quiz answer: POST /api/courses/{id}/lessons/{lid}/quiz/{bid}** (`handlers_blocks.go:210`).
  - Body is `QuizAnswer` plus optional `ms`:
    ```
    {answer?:int[],       // single/multi: option indexes
     text?:string,        // text
     match?:int[],        // match: for each left row, the chosen index into the SHUFFLED right list as sent
     point?:[x,y],        // image: click as percentages
     ms?:int}
    ```
  - Empty answer returns 400 `хариултаа сонгоно уу`. Exam lessons return 403.
  - 200 returns `{explain, correct:bool, answer?:int[] | answers?:string[] | match?:int[] | spot?:{x,y,r}, quiz_total, quiz_correct, mastered}`. `answer` is the correct options for single/multi; `answers` for text; `match` for match; `spot` for image.
  - Results are saved only for non-owners. 401 for guests.
- **Mark complete: POST /api/courses/{id}/lessons/{lid}/complete** (empty body, `handlers_course.go:627`). 200 `{completed:true}`.
  - 409 for exam lessons (completed via passing), for assignments with no submission, and when active seconds are below `active_min*60`. That last 409 returns `{error, active_done_sec, active_min}`.
- **Other reporting**
  - `POST .../watched/{bid}` (empty body): video fully watched; returns `{watched:true}`.
  - `POST .../progress/{bid}` `{duration:int, buckets:{"<10sIndex>":count}}` returns `{ok:true}`. Bid may be "main".
  - `POST .../reflect {text}` (at least 3 words, at most 2000 characters).
- Other lesson endpoints exist but were not examined: discussion (GET/POST/DELETE), like, assignment/submit/submissions/grade, exam, cloud, board.

## 5. Notes / flash cards

- **GET /api/courses/{id}/lessons/{lid}/highlights** (`highlights.go:29`) returns `{highlights:[Highlight]}`.
- **PUT** the same path with body `{highlights:[Highlight]}` replaces the whole set. It returns `{highlights}`. Max 1000 items. Errors are 400 with a Mongolian message.
- **Highlight** (`store/highlights.go:10`, single-letter keys):
  - `id` (<=32, required)
  - `b` (block id, required; use "content" for legacy lessons)
  - `s`, `e` (int, text offsets with `e>s`, `e-s<=5000`)
  - `c` (color: y|g|r|b)
  - `t` (highlighted text)
  - `n?` (note, <=1000)
  - `k?` (kind: "" text | "time" video/audio moment | "page" PDF/PPT/book page)
  - `p?` (page >=1, for kind page)
  - `sec?` (float, for kind time)
  - `box?` ([x,y,w,h] in 0-100)
  - `img?` (`/note-img/<uid>/<32hex>.webp`)
  - `q?` and `a?` (flash card: question <=300, answer <=1000; a card exists only when both are non-empty)
  - For kind time/page, `s` and `e` must be 0.
- Note images: `POST /api/me/note-images` is a raw body (not multipart) of up to 6 MB, returns `{url:"/note-img/<uid>/<name>"}`. `GET /note-img/{uid}/{name}` serves the WebP and needs no auth.
- **GET /api/me/notes** (`highlights.go:~120`) returns `{stories:[{id, kind:"lesson"|"book", title, sub, url:"/c/<course>#l=<lesson>"|"/b/<id>", updated_at, notes:[Highlight]}]}`. It returns at most 40 sets; each set gets the latest 60 notes plus up to 200 flash cards.
- **POST /api/me/story-view** (`notes_stats.go:34`) body `{lessons:[lessonId,...<=20], slides:int(1-500), total:int(1-500), review?:bool, cards?:{<lessonId>:{seen,known}}}`.
  - Lesson IDs must be 24-hex and the user must have notes for them.
  - It returns 204 whether it recorded or skipped, and 400 on a bad body. 429 is `boardLim`.
- **GET /api/me/reviews/due** (`review_due.go:44`) returns `{items:[ReviewDue{course_id,course_title,lesson_id,lesson_title,stage:int,viewed_at,sent_at,url:"/c/<course>#l=<lesson>"}]}`. At most 5 items; cached 60 s. The web polls it about every 10 minutes.
- **POST /api/me/reviews/{lessonId}/done** (empty body) always returns 204 on success or rate-limit. 404 if the lesson is not accessible. Used after flash-card review.

## 6. Notifications

- **GET /api/me/notifications[?before=<24-hex id>]** (`notify.go:342`). Response is `{items:[Notification+actor?], unread:int, more:bool}`.
  - `Notification` has these fields:
    - `id`
    - `user_id`
    - `type` (e.g. profile_view, course_view, lesson_view, enroll, purchase, message, storage, violation, blocked, peer_alert, review…)
    - `title`, `body`
    - `link` (a web path/hash such as `/c/<id>#l=<lid>`, `/me#students`, a chat hash like `#chat=<convId>`, or special strings like `unblock:<uid>:<lid>`; map these to native screens)
    - `count`, `read`, `created_at`
    - `actor_id?`
  - `actor?` is `{id,username,display_name,headline,avatar_url}`.
- There is no separate unread-count endpoint. Use `unread` from the list.
- **POST /api/me/notifications/read** body `{"id":"<notifId>"}` marks one; an empty body or `{}` marks all. Returns 204.
- **Realtime**: one WebSocket serves both chat and notifications.
  - URL: `wss://<host>/api/chat/ws?token=<jwt>`. The token goes in the query string; there is no Authorization header on the handshake. Guests and invalid tokens get 401.
  - The server pings every 25 s. Server to client messages are text JSON.
  - Read limit is 1024 bytes per client message.
  - The web reconnects with exponential backoff, capped at 30 s, plus jitter (`static/app.js:~455`). After a reconnect it refetches missed data. The server does not replay history.
  - **Subscriptions**: the connection auto-subscribes to the user's chats (personal channel, teacher channel for teachers, group channels for course groups and teams). Joining a new group requires reconnecting.
  - **Optional client to server messages**: `{"t":"sub"|"unsub","topic":"cloud","course":"<id>","lesson":"<id>","block":"<id>"}` (word-cloud push; at most 8 topics).
  - **Server to client events**:
    - `{"type":"message","message":Message}`
    - `{"type":"notification","notification":Notification}`
    - `{"type":"reaction","conversation_id","message_id","reactions":{emoji:[{key,name}]}}`
    - `{"type":"read","conversation_id","key","name","last_id"}`
    - `{"type":"typing","conversation_id","key","name"}`
    - `{"type":"cloud","lesson","block","words","people"}`
    - plus board events (not examined)
  - A slow consumer is disconnected (policy violation).

## 6a. Push мэдэгдэл (FCM) — push devices

Contract agreed with the backend for push (2026-12-01). The app sends exactly the fields below (the server uses `DisallowUnknownFields`).

- **POST /api/me/push-devices** (Bearer). Body `{"token":"<FCM registration token>","platform":"android"|"ios"}`.
  - 204 on success. 400 `{"error":"..."}` on an invalid body. 401 goes through the normal session-expiry path.
  - Upsert keyed by the FCM token. Re-registering the same token under another user moves it to that user.
  - Server facts: rows have a 270-day TTL from the last registration. The server deletes all of a user's devices on password reset and when an org manager is removed (sessions revoked).
  - So the app POSTs on **every app start with a valid session**, after **every login**, and on `onTokenRefresh`, whenever notification permission is granted. It dedupes only in memory within the current app process (for example on resume). It never persists a "registered" flag across launches, because a persisted cache would silently stop pushes after a reset and re-login with the same uid.
- **DELETE /api/me/push-devices** (Bearer). Body exactly `{"token":"<FCM token>"}`. Extra fields get 400. 204, idempotent.
  - Sent on user-initiated logout **before** the bearer token is cleared. It is best-effort (5 s cap) and never blocks logout. The app then deletes its FCM token.
  - Also sent when the user turns notifications off in system settings (for a token registered in the current process), so the server stops pushing to a device that cannot show them.
  - It is not sent on 401 or token expiry, because the bearer is no longer valid. The app clears local push state and calls FCM `deleteToken()` locally. The server's next send then gets `UNREGISTERED` and the server deletes the row itself, so the expired user's notifications stop reaching the phone.
- **Payload the server sends** (FCM HTTP v1):
  - `notification`: `{title, body?}`. The system shows it when the app is in the background or closed. The server may truncate title/body (200/500 runes); this does not affect the app.
  - `data`: `{"id": <notification id>, "type": <notification type>, "link": <same link as GET /api/me/notifications items>}`. Links include `/me#chat=<id>`, `/c/<id>`, `/c/<id>#l=<lid>`, and `grant:…` / `unblock:…`.
  - `android.notification.channel_id = "surgalt_default"` (the app creates this channel, named «Мэдэгдэл», at high importance), `android.notification.tag = <id>`, priority HIGH.
  - `apns.payload.aps.sound = "default"`.
  - Not pushed: `profile_view`, `course_view`, `lesson_view`, `phone_view`.
- **App behaviour**:
  - **Tap** (cold start via `getInitialMessage`, background via `onMessageOpenedApp`): the app calls `POST /api/me/notifications/read {"id": data.id}`. It then opens `data.link` with the same mapping as the notifications list (§6). `grant:`/`unblock:` and empty links open the Notifications tab, where the action buttons are.
  - **Foreground** (`onMessage`): no system notification, because the WebSocket already updated the list. The app only refreshes the list and the unread badge.
  - **Background/closed**: no Dart background handler is registered. The system shows the `notification` payload. The list refreshes when the app opens.

## 7. Chat

- **Message** (`store/models.go:616`) has these fields:
  - `id`
  - `conversation_id`
  - `sender` ("teacher"|"visitor")
  - `sender_id?`, `sender_name?`
  - `body`
  - `created_at`
  - `reply_to?`, `reply_body?`, `reply_name?`
  - `attachment?`, `attachment_url?` (signed)
  - `reactions?:{emoji:[{key,name}]}`
  - `edited?`, `deleted?`
- **Conversation** has these fields:
  - `id`
  - `teacher_id`
  - `visitor_name` (for groups: the group name)
  - `user_id?`
  - `kind?` ("" private | "group" course group | "dm" | "team")
  - `course_id?`
  - `last_message`
  - `created_at`
  - `last_message_at`
- **Listing**: students use `chats` from `/api/me/home`. Teachers use `GET /api/me/conversations`, which returns `[Conversation]` and is `requireTeacher`.
- **Open or start**:
  - `POST /api/teachers/{username}/chat` (no body) opens the private chat. It returns `{conversation, messages:[last 50], me:"visitor", me_key, reads:{key:lastMessageId}, block:{teacher?,visitor?}}`. Users cannot chat with themselves (400).
  - `POST /api/courses/{id}/chat` (no body) opens or creates the course group chat. Members are the teacher and enrolled students (anyone who bought at least one lesson also counts). It returns `{conversation, messages, me}`. 403 for non-members.
  - `POST /api/me/students/{uid}/chat` is the teacher opening a chat with a student.
  - `POST /api/me/dm/{uid}` and `POST /api/me/teams` are student DMs and teams (`server.go:512-514`; not examined).
  - Group chats are also joinable through `convRole` rules (`handlers_chat.go:~28`).
- **GET /api/chat/{id}/messages[?before=<messageId>]** returns `{conversation, messages (50, oldest first presumably), me, me_key, reads, block}`. 404 for non-participants (a hidden-message list is applied per user).
- **POST /api/chat/{id}/messages** body `{body:string(1-2000), reply_to?:messageId, attachment?:"/files/<teacher>/private/...__chat_..."}` returns 201 with the `Message`.
  - If you send an attachment with an empty body, it sets body to "📷 Зураг".
  - Errors: 403 blocked, 429 (2/s, burst 10).
- **Attachment upload: POST /api/chat/{id}/upload**
  - Multipart, any file part with a name; images only (jpg, jpeg, png, gif, webp). Body limit 6 MB.
  - Returns `{path, url}`. Pass `path` as `attachment` when sending.
- **Other chat endpoints**:
  - `PUT /api/chat/{id}/messages/{mid}` (edit) and `DELETE` the same.
  - `POST /api/chat/{id}/react {message_id, emoji}`. Emoji is one of 👍 ❤️ 😂 😮 😢 🙏; the same emoji again removes it. Returns `{message_id, reactions, mine}`.
  - `POST /api/chat/{id}/read {message_id}` returns 204.
  - `POST /api/chat/{id}/typing` returns 204.
  - `POST /api/chat/{id}/report`.
  - `POST` and `DELETE /api/chat/{id}/block`.
  - `DELETE /api/chat/{id}` hides the chat.
- **Realtime**: see section 6. Chat events arrive on the same socket. Sending is always REST.

## 8. Teacher

All of these go through `requireTeacher` (which also returns 402 `plan_expired` if the plan lapsed) or `requireTeacherAny` (no plan check).

- **GET /api/me/courses[?shared=1]** (`handlers_course.go:729`). `requireTeacher`. Returns `[myCourse]` where each is `Course` plus `teacher_list:[TeacherRef]`, `shared?`, `org?`. `shared=1` adds organization-linked courses.
- **GET /api/me/courses/{id}** (`handlers_course.go:780`). `requireTeacherAny` and the user must teach the course. Response:
  ```
  { course: Course + access_code:string,
    lessons: [Lesson with blocks; all media URLs signed/rewritten for the owner],
    comments: {<lessonId>:count},
    teacher_list, shared?, org?, programs? }
  ```
  The owner's `blocks[].url` here are signed `/files/...?exp&sig` URLs rather than tickets.
- **Create course**: `POST /api/courses` with `courseInput` (`handlers_course.go:21`):
  - `title` (1-200, required)
  - `description` (<=50 words)
  - `price:int` (0-100,000,000)
  - `published`, `drip`, `unlock_all_paid`
  - `camera` ("off"|"optional"|"required")
  - `certificate`
  - `max_warnings` (0-20)
  - `block_hours`, `block_minutes` (-1..43200)
  - `access_code?` (null keeps it; "" clears it; otherwise 4-64 characters)
  - `cover?` (e.g. "t01"..)
  - `program_id?`
  - Returns the created Course (201). `PUT /api/courses/{id}` updates it with the same body.
- **Create lesson**: `POST /api/courses/{id}/lessons` with `lessonInput` (`handlers_course.go:~270-330`). Fields (all keys must be known, since unknown keys return 400):
  - `title` (required)
  - `content`
  - `video_url`
  - `is_free`, `price`
  - `unlock_after_h`, `always_open`
  - `format`, `mode`, `section`
  - `blocks:[Block]`
  - `active_min`, `exam`, `assignment`
  - `discussion`, `unlock_rule`, `hidden`
  - Returns 201 with the Lesson.
  - Block validation (`handlers_blocks.go:68`): text blocks need non-empty text or HTML (HTML is sanitized); media URLs must be http(s) or one of the teacher's own `/files/<uid>/...` paths; quiz blocks are validated by `validateQuiz`. `PUT .../lessons/{lid}` updates a lesson. `DELETE` also exists.
  - Because lesson editing is complex, building the editor natively is high effort. The practical hybrid is a WebView at `/t/<username>#course=<id>`.
- **Journal: GET /api/me/courses/{id}/journal?q=&group=&nogroup=1&archived=1** (`journal.go:121`). Returns:
  ```
  { course:{id,title},
    lessons:[{id,title,position,section?,kind:"lesson|exam|assignment",hidden?,is_free?,rubric?}],
    students:[{user_id,name,account_name,alias?,group?,archived?,archived_at?,username?,avatar_url?,enrolled,rank:RankInfo,done,avg,active(seconds),last?,recent?}],  // at most 300
    cells:{<userId>:{<lessonId>:{pts,viewed?,done?,disq?,improved?,q_ok?,q_n?,active?(sec),total?,sessions?,video?(%),has_video?,refl?,tabs?,reasons?[],exam?:{best,passed,tries,terminated?},asg?:{score?,max,late?,at,feedback?,rubric?},last?}}},
    students_total:int, groups:[{name,count}], ungrouped:int, archived:int }
  ```
  It is cached 30 s. The student list is limited to 300; use `q` to search the rest.
- **Notes stats: GET /api/me/courses/{id}/notes-stats** (`notes_stats.go:169`) returns `{summary:{writers,notes,kinds:{text,time,page,box},colors:{y,g,r,b},story_views,viewers,story_done,cards,cards_seen,cards_known,card_reviewers}, students:[{user_id,name,username?,lessons,story_views,story_done,last_note?,last_view?, notes,kinds,colors,cards,cards_seen,cards_known}], students_total, lessons:[{id,title,position,students,story_views,notes,kinds,colors,cards,...}]}`. The students and lessons rows embed the noteCounts and cardReview fields inline.
- **Students**:
  - `GET /api/me/students?q=&offset=&limit=&sort=rail` returns `[StudentRow{user:TeacherBrief,courses:[{course_id,course_title,enrolled,enrolled_at?,lessons:[title]}],conv_id?}]` with `X-Total-Count`.
  - `GET /api/me/courses/{id}/students?q=&offset=&limit=` is the same shape for one course.
- Other read-only teacher endpoints exist: `/api/me/analytics`, `/api/me/sales`, `/api/me/earnings`, `/api/me/payout`, `/api/me/meetings`, `/api/me/files`, `/api/me/storage`, `/api/me/plan`. Their shapes were not examined.

## 9. Files / media

**Protected media: GET /api/media/{ticket}/{name}** (`media.go:78`)
- There is no Authorization header requirement. The ticket is an HMAC-signed capability (`path|uid|exp`). `Ticket()` is called with uid "" for blocks, so tickets are not bound to a user in practice.
- Ticket lifetime is 3 h, rounded up to a 6 h window. Cache-Control is `private, max-age=10800`. An expired or invalid ticket returns 403 `холбоосын хугацаа дууссан...`. Re-fetch the lesson to get new tickets.
- Header checks (`media.go:85-100`):
  - If `Sec-Fetch-Dest` is present and is not one of `video`, `audio` or `empty`, it returns 403.
  - If `Sec-Fetch-Mode: navigate` is present, it returns 403.
  - If these headers are absent, the request passes. Native players (ExoPlayer, AVPlayer, Dart `http`, `video_player`) do not send `Sec-Fetch-*`, so they get 200/206. Do not add them.
  - A WebView navigating directly to a media URL, such as opening a PDF in a new tab, sends `Sec-Fetch-Dest: document` and gets 403. Load documents via `fetch`/XHR inside the page, or download the bytes natively and render them yourself.
- `http.ServeContent` supports Range (206, `Accept-Ranges`), `Content-Disposition: inline`, `nosniff`, and the proper `Content-Type` by extension.
- External https video/audio proxied through the ticket: the same header checks apply. The proxy forwards `Range` and returns the upstream status and headers. It returns 415 if the upstream is not video/audio/octet-stream.

**Signed file URLs: GET /files/{teacher}/{visibility}/{name}** (`handlers_files.go:132`)
- `public`: open to anyone.
- `private`: needs `?exp=<unix>&sig=<hmac>`, otherwise 403. Range works. Non-media types get `Content-Disposition: attachment`.
- Block `file` types with `download:true` are given this signed form.

**Other images**: `/static/covers/<tNN>.svg`, `/t/{username}/qr.png`, `/c/{id}/qr.png`, `/c/{id}/og.jpg`.

**Teacher upload: POST /api/me/files?visibility=private|public[&course=<id>][&convert=pdf]** (`handlers_files.go:30`)
- Teacher auth is `requireTeacher`; with `?course=` it uses `requireTeacherAny` and must teach that course.
- The body is `multipart/form-data` with a part named `file`. It streams to disk. Read and write deadlines are 2 h.
- Limits:
  - Per file: `MAX_FILE_MB` (default 2048 MB).
  - Overall: the teacher's storage quota.
- Allowed extensions (`internal/files/files.go:46`): mp4, webm, mov, m4v, mp3, m4a, wav, pdf, png, jpg, jpeg, webp, gif, mkv, avi, doc, ppt, xls, odt, odp, rtf, zip, pptx, docx, xlsx, ods, csv, txt, epub. `svg` is rejected.
- Images are re-encoded to WebP and the stored extension becomes `.webp`.
- Videos and legacy Office files are converted in the background.
- 201 returns `Info{name,original_name,visibility,size,content_type,path:"/files/<teacher>/<vis>/<name>",parts?,url,mod_time,status:"ready|processing|failed"}`. Use `path` when attaching to blocks; `url` is signed for private.
- Errors: 400 (type, name), 413 (quota or too large), 404.
- Also: `GET /api/me/files` returns `{files:[Info],used,quota}`. `DELETE /api/me/files/{visibility}/{name}` returns 204.

## 10. WebView session injection

- **localStorage keys** (`static/app.js:60-63,153-157`): the `store` helper JSON-encodes values.
  - `sg_token` = `JSON.stringify(tokenString)`, i.e. a quoted string.
  - `sg_user` = `JSON.stringify(meView)`, the `/api/me` response object.
  - `Auth.set(token,user)` writes both; `Auth.clear()` removes both.
  - The API helper reads the token from localStorage on every call. A 401 that matches the stored token clears both keys.
- An inline boot script (`csp.go:inlineScripts["boot"]`) reads `sg_token` and `sg_user` before first paint to add classes (`authed`, `has-rail`). Set the keys at document start. In `webview_flutter` use `runJavaScript` right after page creation, or `addJavaScriptChannel` plus a user script at document start (`InAppWebView.initialUserScripts`).
- Example payload:
  - `localStorage.setItem("sg_token", JSON.stringify(token))`
  - `localStorage.setItem("sg_user", JSON.stringify(user))`
  - Do this for the target origin, then load the page.
- `sg_user` must be valid JSON containing at least `username`; `/me` redirects via `Auth.user.username` and falls back to `GET /api/me` (`static/app.js:~7131`).
- Other localStorage keys are cosmetic: `sg_vid`, `sg_intro`, `sg_rail_collapsed`, `sg_course_view`, `sg_chat:<teacher>`.
- Native logout must also clear WebView storage.
- **Cookies**: the server sets only these.
  - `surgalt_oauth` (Path=/auth/, 10 minutes, HttpOnly) during the OAuth flow.
  - A Google Meet connect cookie (`handlers_meet.go:47`, Path=/auth/).
  - The admin cookie (Path=/api/admin; admin only).
  - No user session cookie exists.
- **Framing and CSP** (`csp.go:77-100`): HTML pages (not `/api/`, `/static/`) get `Content-Security-Policy` with `default-src 'self'`, `frame-ancestors 'self'`, `script-src` with hashes and a CDN allowlist, `connect-src 'self' https: wss: blob: data:`, `form-action 'self' https:`, and `img-src 'self' data: blob: https:`.
  - This affects only iframing the site in another page. It does not affect a top-level WebView.
  - `X-Frame-Options: DENY` is set only on the admin page (`admin.go:120`).
  - Host-initiated `evaluateJavaScript` and user scripts are not subject to CSP. Inline `<script>` and `onclick` in injected HTML would be blocked.
  - `CSP_MODE=report` or `off` can relax it.
  - The embed block page `/embed-frame` is served with `sandbox allow-scripts allow-forms allow-presentation` and `frame-ancestors 'self'`.
- **Deep-link routes** (open at the base URL):
  - **Course and lesson**:
    - `/c/{id}`: course page.
    - `/c/{id}#l=<lessonId>`: opens that lesson. Used by the notification and review `url` fields.
    - `/c/{id}#unlock`: opens the password prompt. `#join`, `#share` and `#meet=<id>` also exist (`static/app.js:5908-6001`).
  - **Chat**:
    - `#chat=group[&peer=<uid>&peer_lesson=<lid>]` on `/c/{id}` opens the course group chat panel (`app.js:4565`).
    - `#chat=<convId>` opens that conversation via `window.openRailChat`. This is also a notification-link format.
    - `#chat` alone opens the direct-chat panel on a teacher page.
  - **Studio** (teacher workspace) lives on the profile page of the owner: `/t/{username}#course=<id>`, `#courses`, `#students`, `#live`, `#wallet`, `#files`, `#books`, `#overview`, `#profile`, `#settings`, `#shared=<sid>`, `#meet=connected|failed`, `#appt`.
    - `/me` and `/studio` both serve the `me` page and redirect to `/t/<username><hash>`. The hash is preserved. Not logged in redirects to `/login?next=...`.
  - **Student**:
    - `/` (home) with `#cards` opens the flash-card ring.
    - `/#explore`, `#explore=stu|tch|map` also exist.
    - There is no `/me#notes` route in the code I found. Notes live on the home/profile page. The `/api/me/notes` payload provides `url` per story.
  - **Auth pages**: `/login` (with `#forgot`, `#error=`, and the OAuth `#token=...&next=...`), `/reset#t=<token>`.
  - **Misc**: `/b/{id}` (book), `/t/{username}` (public profile), `/pay/{id}?t=...` (demo pay).

## Other facts the app builder needs

- **Concurrent logins** are allowed. The only device registry is for push tokens (`/api/me/push-devices`, §6a).
- **Phone verification** is by SMS via verify.mn (`phone_verify.go`). It is only for recovery and is optional.
- **Account deletion**: `POST /api/me/delete {confirm}`. Data export: `GET /api/me/export`.
- **Health**: `GET /healthz`.
- **Compression**: gzip is applied by `compressMW`. Dart clients handle it transparently.
- **Time fields** are RFC 3339 UTC strings.
- **Money** is integer MNT. QPay urls are `{name,description,logo,link}` deeplinks.
- **Hidden lessons** return 404 for non-owners.
- **Chat guests** are no longer supported; chat requires a registered user.

## Not verified or out of scope
- Shapes of the discussion, exam, assignment, cloud and board endpoints.
- The Connect `GetCourse`, `Search`, `Me` and `GetAnalytics` RPCs (see `proto/surgalt/v1/surgalt.proto`).
- The `GET /api/auth/recovery` response.
- Whether App Links / Universal Links preserve the `#token` fragment.
- Facebook, Microsoft and Instagram OAuth behavior inside an embedded WebView.
- Real-device playback of the H.264 MP4 segments on iOS (AVPlayer).
