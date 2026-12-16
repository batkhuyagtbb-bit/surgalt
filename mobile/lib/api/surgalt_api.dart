import '../core/api_client.dart';
import '../core/json.dart';
import '../models/course.dart';
import '../models/home.dart';
import '../models/lesson.dart';
import '../models/misc.dart';

/// Нэвтрэлтийн хариу: {token, user: meView}.
class AuthResult {
  AuthResult(this.token, this.user);
  final String token;
  final Json user;
}

/// Төлбөртэй сургалтад элсэх үед сервер захиалга үүсгэнэ — апп төлбөрийг вэбээр (WebView) хийлгэнэ.
class EnrollResult {
  EnrollResult({required this.enrolled, required this.paymentRequired});
  final bool enrolled;
  final bool paymentRequired;
}

/// surgalt.mn REST API-ийн төрөлжсөн дуудлагууд (mobile/docs/API.md). Зөвхөн баримтжуулсан талбаруудыг
/// илгээнэ — сервер үл мэдэгдэх талбарыг 400-аар татгалздаг (DisallowUnknownFields).
class SurgaltApi {
  SurgaltApi(this.client);
  final ApiClient client;

  static String _e(String s) => Uri.encodeComponent(s);

  // ---------- Нэвтрэлт ----------

  Future<AuthResult> login(String email, String password) async {
    final res = await client.send('POST', '/api/auth/login',
        auth: false, body: {'email': email.trim().toLowerCase(), 'password': password});
    final d = asMap(res.data);
    return AuthResult(asString(d['token']), asMap(d['user']));
  }

  Future<AuthResult> register({
    required String email,
    required String password,
    String displayName = '',
    required bool acceptTerms,
  }) async {
    final body = <String, Object>{
      'email': email.trim().toLowerCase(),
      'password': password,
      'accept_terms': acceptTerms,
    };
    if (displayName.trim().isNotEmpty) body['display_name'] = displayName.trim();
    final res = await client.send('POST', '/api/auth/register', auth: false, body: body);
    final d = asMap(res.data);
    return AuthResult(asString(d['token']), asMap(d['user']));
  }

  Future<Json> me() async => asMap(await client.get('/api/me'));

  /// Нөхцөлийг зөвшөөрөх. Хувилбар өөрчлөгдсөн бол 409 (тэр үед вэбээр зөвшөөрүүлнэ).
  static const termsVersion = '2026-10-12';
  Future<Json> consent() async => asMap(await client.post('/api/me/consent', body: {'version': termsVersion}));

  // ---------- Нүүр ----------

  Future<Home> home() async => Home.fromJson(asMap(await client.get('/api/me/home')));

  /// Чатын жагсаалтад: зөвхөн chats, teachers (хөнгөн).
  Future<Home> homeLite() async => Home.fromJson(asMap(await client.get('/api/me/home', query: {'lite': '1'})));

  Future<List<ReviewDue>> reviewsDue() async =>
      asList(asMap(await client.get('/api/me/reviews/due'))['items'], ReviewDue.fromJson);

  Future<void> reviewDone(String lessonId) => client.post('/api/me/reviews/${_e(lessonId)}/done');

  Future<SearchResult> search({String q = '', String tag = '', int page = 1}) async => SearchResult.fromJson(asMap(
      await client.get('/api/search', query: {'q': q.trim(), 'tag': tag, 'page': page > 1 ? '$page' : null})));

  // ---------- Сургалт ----------

  Future<PublicCourse> course(String id) async => PublicCourse.fromJson(asMap(await client.get('/api/courses/${_e(id)}')));

  Future<CourseAccess> access(String id) async =>
      CourseAccess.fromJson(asMap(await client.get('/api/courses/${_e(id)}/access')));

  /// Үнэгүй сургалт: {enrolled:true}; төлбөртэй: {enrolled:false, order, payment} — төлбөрийг вэбээр.
  Future<EnrollResult> enroll(String id) async {
    final d = asMap(await client.post('/api/courses/${_e(id)}/enroll'));
    final enrolled = asBool(d['enrolled']);
    return EnrollResult(enrolled: enrolled, paymentRequired: !enrolled && d['order'] != null);
  }

  Future<void> unlock(String id, String code) => client.post('/api/courses/${_e(id)}/unlock', body: {'code': code.trim()});

  /// Суралцагчийн өөрийн хэмжилт («Миний хамтын ажиллагаа»). Хуучин сервер (404) бол null — карт нуугдана.
  /// Бусад алдаа (403 багш/гишүүн биш, 503 тооцоолж байна) шидэгдэнэ.
  Future<MyMeasure?> myMeasure(String courseId) async {
    try {
      return MyMeasure.fromJson(asMap(await client.get('/api/courses/${_e(courseId)}/my-measure')));
    } on ApiException catch (e) {
      if (e.status == 404) return null;
      rethrow;
    }
  }

  // ---------- Хичээл ----------

  Future<Lesson> lesson(String courseId, String lessonId) async => Lesson.fromJson(asMap(await client.get(
      '/api/courses/${_e(courseId)}/lessons/${_e(lessonId)}',
      query: {'include': 'highlights'})));

  Future<void> complete(String courseId, String lessonId) =>
      client.post('/api/courses/${_e(courseId)}/lessons/${_e(lessonId)}/complete');

  Future<void> watched(String courseId, String lessonId, String blockId) =>
      client.post('/api/courses/${_e(courseId)}/lessons/${_e(lessonId)}/watched/${_e(blockId)}');

  Future<void> progress(String courseId, String lessonId, String blockId, int duration, Map<int, int> buckets) =>
      client.post('/api/courses/${_e(courseId)}/lessons/${_e(lessonId)}/progress/${_e(blockId)}', body: {
        'duration': duration,
        'buckets': {for (final e in buckets.entries) '${e.key}': e.value},
      });

  /// Асуултад хариулах. Зөвхөн тухайн төрлийн талбарыг илгээнэ.
  Future<QuizResult> answerQuiz(
    String courseId,
    String lessonId,
    String blockId, {
    List<int>? answer,
    String? text,
    List<int>? match,
    List<int>? order,
    List<String>? fills,
    List<int>? groups,
    int tries = 0,
    int? ms,
  }) async {
    final body = <String, Object>{};
    if (answer != null) body['answer'] = answer;
    if (text != null) body['text'] = text;
    if (match != null) body['match'] = match;
    if (order != null) body['order'] = order;
    if (fills != null) body['fills'] = fills;
    if (groups != null) body['groups'] = groups;
    if (tries > 0) body['tries'] = tries;
    if (ms != null && ms > 0) body['ms'] = ms;
    return QuizResult.fromJson(asMap(await client.post(
        '/api/courses/${_e(courseId)}/lessons/${_e(lessonId)}/quiz/${_e(blockId)}',
        body: body)));
  }

  // ---------- Идэвхтэй суралцах сесс ----------

  Future<ActivityStart> activityStart(String courseId, String lessonId) async => ActivityStart.fromJson(asMap(
      await client.post('/api/activity/start', body: {'course_id': courseId, 'lesson_id': lessonId, 'kind': 'lesson'})));

  /// Буцаана: active_done_sec (энэ хичээлд нийт идэвхтэй секунд).
  Future<int> activityBeat({
    required String sessionId,
    required int active,
    required int idle,
    required int away,
    List<Map<String, String>> events = const [],
    String end = '',
  }) async {
    final body = <String, Object>{'session_id': sessionId, 'active': active, 'idle': idle, 'away': away};
    if (events.isNotEmpty) body['events'] = events;
    if (end.isNotEmpty) body['end'] = end;
    final d = asMap(await client.post('/api/activity/beat', body: body));
    return asInt(d['active_done_sec']);
  }

  // ---------- Тэмдэглэл, flash card ----------

  Future<List<NoteStory>> notes() async => asList(asMap(await client.get('/api/me/notes'))['stories'], NoteStory.fromJson);

  /// Story/flash card үзэлт: lessons ≤20 (24-hex), slides/total 1-500, cards {lid:{seen,known}}.
  Future<void> storyView({
    required List<String> lessons,
    required int slides,
    required int total,
    bool review = false,
    Map<String, ({int seen, int known})> cards = const {},
  }) {
    final body = <String, Object>{
      'lessons': lessons.take(20).toList(),
      'slides': slides.clamp(1, 500),
      'total': total.clamp(1, 500),
    };
    if (review) body['review'] = true;
    if (cards.isNotEmpty) {
      body['cards'] = {
        for (final e in cards.entries) e.key: {'seen': e.value.seen, 'known': e.value.known},
      };
    }
    return client.post('/api/me/story-view', body: body);
  }

  // ---------- Мэдэгдэл ----------

  Future<NotificationPage> notifications({String? before}) async =>
      NotificationPage.fromJson(asMap(await client.get('/api/me/notifications', query: {'before': before})));

  /// [id] null бол бүгдийг уншсан болгоно.
  Future<void> markRead([String? id]) =>
      client.post('/api/me/notifications/read', body: id == null ? <String, Object>{} : {'id': id});

  // ---------- Push төхөөрөмж (FCM) ----------

  /// FCM registration token-ыг энэ хэрэглэгчид бүртгэнэ (token-оор upsert — өөр хэрэглэгчийнх байсан бол
  /// шилжинэ). Яг `{"token","platform"}` — сервер үл мэдэгдэх талбарыг 400-аар татгалздаг. 204.
  Future<void> registerPushDevice(String token, String platform) =>
      client.post('/api/me/push-devices', body: {'token': token, 'platform': platform});

  /// Төхөөрөмжийг хасна (гарахад). Яг `{"token"}`. 204, давтан дуудаж болно.
  Future<void> unregisterPushDevice(String token) =>
      client.send('DELETE', '/api/me/push-devices', body: {'token': token});

  /// Багш: анхаарлын системийн хоригийг цуцлах (мэдэгдлийн «Дахин нээх»).
  Future<Json> unblockStudent(String uid, String lessonId) async =>
      asMap(await client.post('/api/me/students/${_e(uid)}/unblock', body: {'lesson_id': lessonId}));

  /// Багш: нээлгэх хүсэлтийг зөвшөөрөх (мэдэгдлийн «Нээх»).
  Future<Json> grantAccess(String uid, String courseId, String lessonId) async => asMap(await client
      .post('/api/me/students/${_e(uid)}/grant', body: {'course_id': courseId, 'lesson_id': lessonId}));

  // ---------- Чат ----------

  Future<List<Conversation>> myConversations() async {
    final d = await client.get('/api/me/conversations');
    return d is List ? asList(d, Conversation.fromJson) : <Conversation>[];
  }

  Future<ChatThread> messages(String convId, {String? before}) async =>
      ChatThread.fromJson(asMap(await client.get('/api/chat/${_e(convId)}/messages', query: {'before': before})));

  Future<ChatMessage> sendMessage(String convId, String body, {String? replyTo}) async {
    final b = <String, Object>{'body': body};
    if (replyTo != null && replyTo.isNotEmpty) b['reply_to'] = replyTo;
    return ChatMessage.fromJson(asMap(await client.post('/api/chat/${_e(convId)}/messages', body: b)));
  }

  Future<void> markChatRead(String convId, String messageId) =>
      client.post('/api/chat/${_e(convId)}/read', body: {'message_id': messageId});

  Future<ChatThread> courseChat(String courseId) async =>
      ChatThread.fromJson(asMap(await client.post('/api/courses/${_e(courseId)}/chat')));

  Future<ChatThread> teacherChat(String username) async =>
      ChatThread.fromJson(asMap(await client.post('/api/teachers/${_e(username)}/chat')));

  /// Чатын жагсаалтын хүмүүсээс хэн онлайн, суралцагч яг одоо юу хийж байгаа.
  Future<Presence> presence() async => Presence.fromJson(asMap(await client.get('/api/me/presence')));

  /// AI туслах багш идэвхтэй эсэх (сервер ANTHROPIC_API_KEY-тэй бол).
  Future<bool> tutorEnabled() async => asBool(asMap(await client.get('/api/tutor'))['enabled']);

  /// AI туслахаас асуух: [messages] нь {role: user|assistant, content} дараалал, сүүлийнх нь хэрэглэгчийнх.
  Future<String> tutorAsk(String courseId, String lessonId, List<Map<String, String>> messages) async => asString(asMap(
      await client.post('/api/courses/${_e(courseId)}/lessons/${_e(lessonId)}/tutor', body: {'messages': messages}))['reply']);

  /// Апп-ын аль хэсэгт байгаагаа мэдэгдэнэ (вэбийн замаар; бичвэрийг сервер зохионо) — багш нь харна.
  Future<void> tellWhere({required String path, String hash = '', String act = ''}) =>
      client.post('/api/me/where', body: {'path': path, 'hash': hash, 'act': act});

  /// Багш: суралцагчдын жагсаалтаа ачаалснаар сервер «миний суралцагч»-ийг таньж, байгаа хэсгийг нь өгдөг болно.
  Future<void> touchStudents() => client.get('/api/me/students');

  // ---------- Багш ----------

  Future<List<MyCourse>> myCourses() async {
    final d = await client.get('/api/me/courses', query: {'shared': '1'});
    return d is List ? asList(d, MyCourse.fromJson) : <MyCourse>[];
  }

  Future<MyCourseDetail> myCourse(String id) async =>
      MyCourseDetail.fromJson(asMap(await client.get('/api/me/courses/${_e(id)}')));

  /// Журнал. [sort] — "name:asc", "final:desc" г.м; [f] — "fail", "ungraded" г.м (давтагдана). Эрэмбэ, шүүлтийг сервер
  /// 300 мөрийн хязгаараас өмнө хэрэглэнэ; хуучин сервер үл мэдэгдэх параметрийг зүгээр алгасна.
  Future<Journal> journal(String id, {String q = '', String group = '', String parent = '', String sort = '', List<String> f = const []}) async =>
      Journal.fromJson(asMap(await client.get('/api/me/courses/${_e(id)}/journal',
          query: {'q': q.trim(), 'group': group, 'parent': parent, 'sort': sort, 'f': f})));

  /// Дүнгийн тохиргоонд ганц өөрчлөлт хийнэ (PUT …/journal/config, {ver, config}). [change] нь одоогийн тохиргооноос
  /// (байхгүй бол null) шинийг гаргана; null буцаавал хадгалах зүйлгүй. Өөр багш зэрэг өөрчилсөн бол (409) хариун дахь
  /// шинэ тохиргоонд мөн өөрчлөлтийг дахин хийж нэг удаа давтана.
  Future<JournalConfigSaved?> changeJournalConfig(
    String id,
    JournalConfig? current,
    int ver,
    JournalConfig? Function(JournalConfig? cur) change,
  ) async {
    final path = '/api/me/courses/${_e(id)}/journal/config';
    Future<JournalConfigSaved?> put(JournalConfig? cur, int v) async {
      final next = change(cur);
      if (next == null) return null;
      final d = asMap(await client.put(path, body: {'ver': v, 'config': next.raw}));
      return JournalConfigSaved(config: JournalConfig.maybe(d['config']) ?? next, ver: journalConfigVer(d));
    }

    try {
      return await put(current, ver);
    } on ApiException catch (e) {
      if (e.status != 409) rethrow;
      return put(JournalConfig.maybe(e.body['config']), asInt(e.body['ver']));
    }
  }

  /// Гар дүн, тэмдэг (POST …/journal/marks). [src]: grid | paste | fill | undo | clear.
  Future<JournalMarksResult> journalMarks(String id, List<JournalMarkEdit> edits, {String src = 'grid'}) async =>
      JournalMarksResult.fromJson(asMap(await client.post('/api/me/courses/${_e(id)}/journal/marks',
          body: {'src': src, 'edits': [for (final e in edits) e.toJson()]})));

  Future<NotesStatsSummary> notesStats(String id) async =>
      NotesStatsSummary.fromJson(asMap(await client.get('/api/me/courses/${_e(id)}/notes-stats')));
}
