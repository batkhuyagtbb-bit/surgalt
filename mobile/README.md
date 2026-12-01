# surgalt.mn мобайл апп (Flutter, hybrid)

Суралцагч ба багшийн апп. Гол урсгалууд native Flutter дэлгэц, бусад нь сайтын хуудсыг апп доторх
WebView-д **ижил сессээр** нээнэ. API гэрээ: [`docs/API.md`](docs/API.md) (Go эх кодоос гаргасан, үнэний эх сурвалж).

- Android: `applicationId mn.surgalt.app`, нэр `surgalt.mn`, зөвхөн HTTPS (cleartext хаалттай).
- iOS: `PRODUCT_BUNDLE_IDENTIFIER mn.surgalt.app` — төсөл зөв, гэхдээ энэ машин дээр (Windows) build/туршаагүй.

## Орчин (энэ сервер дээр суусан)

```bash
source /e/dev/env.sh          # JAVA_HOME=E:\dev\jdk17, ANDROID_HOME=E:\dev\android-sdk, Flutter 3.50.1 / Dart 3.14
cd /e/new_www/surgalt/mobile
flutter pub get
```

**Windows Server 2016 + Gradle 9:** Gradle-ийн file-events DLL ачаалагдахгүй (`UnsatisfiedLinkError ...
gradle-fileevents.dll`). `android/gradle.properties`-д `org.gradle.native=false`, `org.gradle.vfs.watch=false`
тавьсан ч daemon эхлэхэд хүрдэггүй тул daemon JVM-д `-Dorg.gradle.native=false` хэрэгтэй. Энэ машины
`android/gradlew.bat`-д (git-д ордоггүй, Flutter үүсгэдэг файл) `set JAVA_TOOL_OPTIONS=-Dorg.gradle.native=false`
нэмсэн. Файл устаж дахин үүсвэл, эсвэл өөр Windows Server 2016 машин дээр:

```bash
export JAVA_TOOL_OPTIONS=-Dorg.gradle.native=false   # (эсвэл /e/dev/env.sh-д нэмэх)
```

## Ажиллуулах, build

```bash
flutter analyze
flutter test
flutter build apk --debug                       # build/app/outputs/flutter-apk/app-debug.apk
flutter build apk --release                     # одоогоор debug түлхүүрээр гарын үсэг зурна
flutter run --dart-define=API_BASE=https://surgalt.mn   # өөр сервер: --dart-define=API_BASE=https://...
flutter run --dart-define-from-file=firebase.json   # push (FCM) асаах — доорх «Push мэдэгдэл»
```

**Энэ машин (Windows Server 2016) дээрх release build-ийн хязгаар:**
- 64-bit (arm64-v8a, x86_64) AOT snapshot үүсгэгч (`gen_snapshot`) унадаг: `Failed to reserve region for compressed heap: 87`
  — Windows 10 1803+-ийн санах ойн API байхгүйгээс. Тиймээс энд зөвхөн `flutter build apk --release --target-platform android-arm`
  гарна (шалгалтын зорилгоор; plugin-ийн `arm64-v8a/libdartjni.so` орсон тул arm64 утсанд суулгаж болохгүй).
  Жинхэнэ release (Play Store-д `flutter build appbundle`) — Windows 10/11, Server 2019+, Linux, macOS эсвэл CI дээр.
- AGP 9-ийн lint JDK 21 шаарддаг тул JDK 17 дээр release-ийн `lintVital` унтарна (`android/app/build.gradle.kts`, JDK 21+ дээр асна).
- Debug APK (`flutter build apk --debug`) бүх ABI-д хэвийн build хийгдэж, төхөөрөмж/эмулятор дээр суулгаж туршина.

Апп-д нууц түлхүүр, production нэвтрэх мэдээлэл байхгүй. Release-д жинхэнэ keystore-ийг `key.properties`-оор
(git-д оруулахгүй) тохируулна.

## Бүтэц

```
lib/
  main.dart, app.dart, router.dart, theme.dart, nav.dart   — эхлэл, Provider, go_router, брэнд өнгө, холбоос нээх
  core/      config (API_BASE), api_client (Bearer, {"error"} → ApiException, 401 → гаргах), session (secure storage,
             токены exp, 7 хоногийн дараа дахин нэвтрэх), token, json (тэсвэртэй уншигч), media (yt:/vm: тайлах,
             тасалбартай холбоос), links (сайтын холбоос → апп-ын дэлгэц), realtime (WebSocket, backoff), format,
             push (PushService + PushBackend интерфейс), push_firebase (FCM, --dart-define-аас FirebaseOptions)
  api/       surgalt_api.dart — бүх REST дуудлага (зөвхөн баримтжуулсан талбар; сервер DisallowUnknownFields)
  models/    user, course (PublicCourse, CourseAccess, LessonState), lesson (Block, Quiz, Highlight, ActivityStart),
             home (Home, ReviewDue), misc (мэдэгдэл, чат, хайлт, тэмдэглэл, журнал, статистик)
  features/  auth, shell (доод цэс), home, search, notifications, chat, profile, course, lesson, cards, teacher, web
  widgets/   common.dart — LoadView (ачаалж/алдаа/дахин оролдох), ErrorView, EmptyView, CourseCover, Avatar …
test/        загвар задлах, API клиент/алдаа, сесс, токен, yt/vm, холбоос, mini-markdown, анхаарлын сесс,
             блок рендер, LaTeX томьёо (math_test), 360dp + том текстийн layout тест, push (хуурамч backend: бүртгэл, гаралт, tap → зам)
```

Төлөв: `provider` (Session, NotificationsController, PushService — ChangeNotifier), дэлгэц бүр өөрийн ачааллыг `LoadView`-оор.

## Native ба WebView

| Хэсэг | Native | WebView (сайтын хуудас) |
|---|---|---|
| Нэвтрэх, бүртгүүлэх (accept_terms), нөхцөл зөвшөөрөх | ✓ | Нууц үг сэргээх `/login#forgot`, `/terms`, `/privacy` |
| Нүүр: миний сургалт, давтах сануулга, даалгавар/шалгалт, шууд хичээл, багшийн самбар | ✓ | Шууд хичээл (Meet холбоос — гадаад апп) |
| Хайх (`/api/search`, шошгоор шүүх, хуудаслах) | ✓ | |
| Мэдэгдэл: жагсаалт, уншаагүйн тэмдэг, уншсан болгох, холбоосоор дэлгэц рүү, багшийн «Дахин нээх»/«Нээх», push (FCM) | ✓ | Студийн холбоосууд (`/me#…`) |
| Чат: жагсаалт (суралцагч + багш), мессеж, илгээх, хариулах, realtime, сургалтын бүлэг чат | ✓ | Зураг хавсаргах, реакц, засах (v1-д байхгүй) |
| Сургалт: тойм, бүлэг, түгжээ/drip/хориг, явц, үнэгүй элсэлт, нууц үгээр нээх | ✓ | Төлбөр (`/c/{id}`, QPay) |
| Хичээл: текст (цэвэрлэсэн HTML / mini-markdown, LaTeX томьёо — мөр доторх ба тусдаа мөрийн), гарчиг, зураг, видео (6 мин хэсгүүд), аудио, асуулт (single/multi/text/match), embed (тусгаарласан WebView), YouTube/Vimeo | ✓ | Зурган асуулт, баримт үзэгч (PDF/PPT), үүлэн үг, самбар, шалгалт, даалгавар илгээх, хэлэлцүүлэг |
| Идэвхийн сесс: start + beat 15 сек, анхаарлын сануулга, идэвх шалгах асуулт, усан тэмдэг, «Дуусгах» (409) | ✓ | |
| Тэмдэглэл (зөвхөн харах), flash card давталт + story-view + reviews/done | ✓ | Тэмдэглэл нэмэх/засах |
| Багш: миний сургалт, хичээлийн жагсаалт, журнал (хүснэгт), тэмдэглэлийн статистик | ✓ | Студи (засварлах) `/t/{username}#course={id}`, суралцагч, хэтэвч |

WebView сесс: `loadHtmlString(..., baseUrl: <origin>/)`-оор сайтын origin дээр эхлэл хуудас ачаалж
`localStorage.sg_token = JSON.stringify(token)`, `localStorage.sg_user = JSON.stringify(meView)` (API.md §10)
бичээд зорилтот хуудас руу `location.replace` хийнэ. Гадаад холбоос хөтчөөр, `/files/…` татах холбоос хөтчөөр,
Android-д файл сонгох (file_selector), JS alert/confirm/prompt native цонхоор. Гарахад WebView-ийн localStorage,
кэш, күүки цэвэрлэгдэнэ.

## Push мэдэгдэл (Firebase Cloud Messaging)

Апп хаалттай/арын горимд байхад мэдэгдэл утсанд ирнэ. API гэрээ, payload: [`docs/API.md` §6a](docs/API.md).
**Firebase тохиргоогүй build-д push бүрэн унтраалттай**: зөвшөөрөл асуухгүй, сервер рүү хандахгүй, апп өмнөх шигээ
(мэдэгдэл зөвхөн апп нээлттэй үед WebSocket-оор) ажиллана. Профайл дээр «Энэ хувилбарт push тохируулаагүй» гэж харагдана.

### Тохиргоо: `firebase.json` (google-services.json / GoogleService-Info.plist шаардахгүй)

FirebaseOptions-ийг `--dart-define`-аас уншина (`lib/core/push.dart` → `PushConfig`). Gradle-ийн google-services
plugin хэрэглэхгүй. Жишээ: [`firebase.example.json`](firebase.example.json). Жинхэнэ `firebase.json` нь `.gitignore`-д.

1. [Firebase console](https://console.firebase.google.com) → шинэ төсөл (Analytics хэрэггүй).
2. **Android app нэмэх**: package name `mn.surgalt.app`. Татсан `google-services.json`-ийг git-д бүү оруул, зөвхөн утгыг нь хуул:
   - `FIREBASE_PROJECT_ID` ← `project_info.project_id`
   - `FIREBASE_SENDER_ID` ← `project_info.project_number`
   - `FIREBASE_ANDROID_APP_ID` ← `client[0].client_info.mobilesdk_app_id` (`1:…:android:…`)
   - `FIREBASE_ANDROID_API_KEY` ← `client[0].api_key[0].current_key`
3. **iOS app нэмэх** (iOS build хийх үед): bundle ID `mn.surgalt.app`. `GoogleService-Info.plist`-ээс:
   - `FIREBASE_IOS_APP_ID` ← `GOOGLE_APP_ID`, `FIREBASE_IOS_API_KEY` ← `API_KEY`, `FIREBASE_IOS_BUNDLE_ID` ← `BUNDLE_ID`
4. `mobile/firebase.json`-д бичнэ. Аль нэг платформын утга дутуу бол тэр платформд push унтарна.
5. Google Cloud console → APIs & Services → Credentials дээр API түлхүүрүүдийг апп-аар хязгаарла: Android key → package + SHA-1, iOS key → bundle ID.

Эдгээр нь клиентийн тохиргоо (APK дотор ордог, нууц биш) боловч repo-д оруулахгүй. Сервер FCM HTTP v1-ээр илгээхэд
хэрэглэдэг **service account JSON бол нууц**. Энэ нь зөвхөн серверийн тохиргоо (backend), апп-д хэзээ ч орохгүй.

```bash
flutter run --dart-define-from-file=firebase.json
flutter build apk --debug --dart-define-from-file=firebase.json
flutter build appbundle --dart-define-from-file=firebase.json --dart-define=API_BASE=https://surgalt.mn   # (Windows Server 2016 биш машин дээр)
```

### Ажиллагаа (`lib/core/push.dart`)

- **Зөвшөөрөл**: нэвтэрсний дараа, эсвэл хүчинтэй сесстэй апп эхлэхэд (~1.2 сек хүлээгээд, нүүр дэлгэц харагдсаны дараа)
  систем «хараахан асуугаагүй» гэж хэлсэн үед л нэг удаа асууна. Android 13+ дээр POST_NOTIFICATIONS, iOS дээр
  alert/badge/sound. Татгалзсан бол дахин асуухгүй. Профайл → «Мэдэгдэл» мөрөнд «Тохиргоо нээх» товч гарна
  (Android: апп-ын мэдэгдлийн тохиргоо, MainActivity-ийн `mn.surgalt.app/system` суваг. iOS: `app-settings:`).
- **Бүртгэл**: `getToken()` → `POST /api/me/push-devices`. Хүчинтэй сесстэй апп эхлэх бүрт, нэвтрэх бүрт,
  `onTokenRefresh`-д POST хийнэ. Давхардлыг зөвхөн энэ процессын санах ойд шүүнэ (жишээ нь апп сэргэхэд).
  «Бүртгэсэн» төлөвийг дискэнд хадгалахгүй: сервер мөрийг 270 хоногийн TTL-ээр, нууц үг сэргээх эсвэл
  байгууллагаас хасах үед бүгдийг устгадаг. Апп сэргэх бүрт зөвшөөрлийг дахин шалгана: тохиргооноос асаасан
  бол бүртгэнэ, хаасан бол `DELETE`.
- **Гарах**: Bearer токен арилахаас өмнө `DELETE /api/me/push-devices` (5 сек хүртэл, алдааг үл тооно), дараа нь
  FCM `deleteToken()`-ийг арын горимд дуудна. 401 эсвэл 7 хоногийн хугацаа дууссан үед серверт хандахгүй:
  локал төлөв цэвэрлэж, FCM `deleteToken()`-ийг локалд дуудна. Сервер дараагийн илгээлтэд `UNREGISTERED` авч
  мөрийг өөрөө устгана, тиймээс гарсан хэрэглэгчийн мэдэгдэл утсанд ирэхээ болино.
- **Мэдэгдэл дээр дарах**: хаалттай апп-д `getInitialMessage`, арын горимд `onMessageOpenedApp` ашиглана.
  Router бэлэн болсны дараа мэдэгдлийг уншсан болгоно (`POST /api/me/notifications/read`). Дараа нь мэдэгдлийн
  жагсаалттай ижил холбоосоор нээнэ (`nav.dart` → `openNotificationTarget`). `grant:`/`unblock:` эсвэл
  холбоосгүй бол «Мэдэгдэл» таб нээгдэнэ.
- **Апп нээлттэй үед**: системийн мэдэгдэл гаргахгүй (iOS-д foreground presentation унтраалттай, Android-д FCM өөрөө
  гаргадаггүй). Зөвхөн мэдэгдлийн жагсаалт ба тэмдгийг шинэчилнэ.
- **Арын горимын handler** бүртгээгүй (зориуд). Систем `notification`-ийг өөрөө харуулдаг. firebase_messaging 17.1 нь
  handler-гүй үед Android-д арын Flutter engine асаадаггүй тул батарей хэмнэнэ.
- **Android**: суваг `surgalt_default` «Мэдэгдэл» (IMPORTANCE_HIGH) MainActivity-д үүснэ. Манифестын
  `default_notification_channel_id`, жижиг дүрс `@drawable/ic_stat_notification` (цагаан вектор), өнгө брэндийн navy.
- firebase_messaging 17 нь `getToken`/`onTokenRefresh`/`deleteToken`-ийг FID-д суурилсан `register()`-ээр солихоор
  deprecated болгосон. Серверийн гэрээ FCM registration token (HTTP v1 `message.token`) тул эдгээрийг хэрэглэв (ажиллагаа хэвээр).
  FID руу шилжвэл сервер талд ч өөрчлөлт хэрэгтэй.

### iOS (Mac дээр хийх, энд build хийх боломжгүй)

1. Apple Developer → Identifiers → `mn.surgalt.app` дээр **Push Notifications** capability асаах.
2. Keys → **APNs Auth Key (.p8)** үүсгээд Firebase console → Project settings → Cloud Messaging → Apple app configuration-д
   Key ID, Team ID-тай нь upload хийнэ.
3. Xcode: `ios/Runner.xcworkspace` → Runner target → Signing & Capabilities → **+ Push Notifications** (`Runner.entitlements`
   доторх `aps-environment` үүснэ), **+ Background Modes → Remote notifications**. `Info.plist`-д
   `UIBackgroundModes: remote-notification` аль хэдийн нэмэгдсэн.
4. Firebase-д iOS app (`mn.surgalt.app`) нэмж, `FIREBASE_IOS_*` утгуудыг `firebase.json`-д бичнэ.
   `GoogleService-Info.plist`-ийг төсөлд нэмэх шаардлагагүй.
5. Бодит төхөөрөмж дээр `flutter run --dart-define-from-file=firebase.json`. APNs токен ирэхгүй бол (capability,
   provisioning profile) профайл дээр «Утсыг бүртгэж чадсангүй» гэж харагдана.

## Багцууд (хувилбар тогтоосон)

material_ui 1.11.1 · http 1.6.0 · web_socket_channel 3.0.3 · flutter_secure_storage 11.2.0 · go_router 18.1.4 ·
provider 6.1.5+1 · flutter_widget_from_html_core 0.17.4 · flutter_math_fork 0.7.4 (LaTeX, KaTeX фонт) · flutter_svg 2.5.1 · video_player 2.14.1 · intl 0.20.3 ·
webview_flutter 4.14.1 (+ _android 4.14.1, _wkwebview 3.27.2) · url_launcher 6.3.3 · file_selector 1.1.0 ·
firebase_core 5.2.0 · firebase_messaging 17.1.0 · cupertino_icons 2.0.0 · dev: flutter_lints 6.0.0

## Мэдэгдэж буй хязгаарлалт

- **Push мэдэгдэл** зөвхөн `firebase.json`-тэй build-д ажиллана (дээрх хэсэг). Тохиргоогүй бол мэдэгдэл апп
  нээлттэй үед WebSocket-оор ирж, арын горимоос буцахад дахин татагдана. iOS push туршаагүй (Mac хэрэгтэй).
- **Google OAuth** WebView-д хориотой (`disallowed_useragent`) тул v1-д зөвхөн имэйл/нууц үг. Mobile redirect URI
  (эсвэл App Link) сервер талд хэрэгтэй.
- **Видео**: сервер бүх видеог MP4 (H.264+AAC) болгодог тул iOS AVPlayer, Android ExoPlayer хоёул тоглуулна. Хуучин WebM
  холбоосыг сервер MP4 руу чиглүүлж `/api/media/<ticket>/video.mp4` өгнө. Тоглуулж чадаагүй үед «Вэбээр үзэх» товч
  гарна. iOS build туршаагүй.
- Баримт (PDF/PPT/Word, тасалбартай) native үзэгчгүй — вэбийн хичээлийн хуудсаар.
- Шалгалт, даалгавар, хэлэлцүүлэг, үүлэн үг, самбар, зурган асуулт — WebView.
- Flash card-ийн Leitner хайрцаг (вэб дээр localStorage-д) апп-д хадгалагдахгүй; картууд санамсаргүй дарааллаар.
- Камертай анхаарлын хяналт (`camera: required`) апп-д байхгүй — мэдэгдэл гаргаж вэбээр үзэхийг санал болгоно.
- Чатын зураг хавсаргах, реакц, засах/устгах v1-д байхгүй (харагдана, илгээхгүй).
- Апп-ын дүрс (launcher icon) Flutter-ийн анхдагч — брэндийн дүрс нэмэх шаардлагатай.
- App Links / Universal Links (`https://surgalt.mn/...` холбоосыг апп-аар нээх) тохируулаагүй.
