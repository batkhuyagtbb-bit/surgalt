import '../core/json.dart';
import 'course.dart';
import 'lesson.dart';
import 'user.dart';

/// Мэдэгдэл (+ actor).
class AppNotification {
  AppNotification({
    required this.id,
    required this.type,
    required this.title,
    required this.body,
    required this.link,
    required this.count,
    required this.read,
    required this.createdAt,
    required this.actorId,
    required this.actor,
  });

  factory AppNotification.fromJson(Json j) => AppNotification(
        id: asString(j['id']),
        type: asString(j['type']),
        title: asString(j['title']),
        body: asString(j['body']),
        link: asString(j['link']),
        count: asInt(j['count']),
        read: asBool(j['read']),
        createdAt: asDate(j['created_at']),
        actorId: asString(j['actor_id']),
        actor: PersonBrief.maybe(j['actor']),
      );

  final String id;
  final String type;
  final String title;
  final String body;
  final String link;
  final int count;
  bool read;
  final DateTime? createdAt;
  final String actorId;
  final PersonBrief? actor;
}

class NotificationPage {
  NotificationPage({required this.items, required this.unread, required this.more});
  factory NotificationPage.fromJson(Json j) => NotificationPage(
        items: asList(j['items'], AppNotification.fromJson),
        unread: asInt(j['unread']),
        more: asBool(j['more']),
      );
  final List<AppNotification> items;
  final int unread;
  final bool more;
}

/// Чатын мессеж (store.Message).
class ChatMessage {
  ChatMessage({
    required this.id,
    required this.conversationId,
    required this.sender,
    required this.senderId,
    required this.senderName,
    required this.body,
    required this.createdAt,
    required this.replyTo,
    required this.replyBody,
    required this.replyName,
    required this.attachmentUrl,
    required this.edited,
    required this.deleted,
  });

  factory ChatMessage.fromJson(Json j) => ChatMessage(
        id: asString(j['id']),
        conversationId: asString(j['conversation_id']),
        sender: asString(j['sender']),
        senderId: asString(j['sender_id']),
        senderName: asString(j['sender_name']),
        body: asString(j['body']),
        createdAt: asDate(j['created_at']),
        replyTo: asString(j['reply_to']),
        replyBody: asString(j['reply_body']),
        replyName: asString(j['reply_name']),
        attachmentUrl: asString(j['attachment_url']),
        edited: asBool(j['edited']),
        deleted: asBool(j['deleted']),
      );

  final String id;
  final String conversationId;

  /// teacher | visitor
  final String sender;
  final String senderId;
  final String senderName;
  final String body;
  final DateTime? createdAt;
  final String replyTo;
  final String replyBody;
  final String replyName;
  final String attachmentUrl;
  final bool edited;
  final bool deleted;

  /// Миний мессеж эсэх: бүлэгт sender_id-аар, хуучин мессежид (sender_id-гүй) хувийн ярианд үүргээр.
  bool isMine({required String myUid, required String myRole, required String convKind}) {
    if (senderId.isNotEmpty) return senderId == myUid;
    return convKind.isEmpty && sender == myRole;
  }
}

class Conversation {
  Conversation({
    required this.id,
    required this.teacherId,
    required this.visitorName,
    required this.userId,
    required this.kind,
    required this.courseId,
    required this.lastMessage,
    required this.lastMessageAt,
  });

  factory Conversation.fromJson(Json j) => Conversation(
        id: asString(j['id']),
        teacherId: asString(j['teacher_id']),
        visitorName: asString(j['visitor_name']),
        userId: asString(j['user_id']),
        kind: asString(j['kind']),
        courseId: asString(j['course_id']),
        lastMessage: asString(j['last_message']),
        lastMessageAt: asDate(j['last_message_at']),
      );

  final String id;
  final String teacherId;
  final String visitorName;
  final String userId;

  /// "" хувийн | group | dm | team
  final String kind;
  final String courseId;
  final String lastMessage;
  final DateTime? lastMessageAt;
}

/// GET /api/chat/{id}/messages, POST /api/courses/{id}/chat хариу.
class ChatThread {
  ChatThread({required this.conversation, required this.messages, required this.me});
  factory ChatThread.fromJson(Json j) => ChatThread(
        conversation: Conversation.fromJson(asMap(j['conversation'])),
        messages: asList(j['messages'], ChatMessage.fromJson),
        me: asString(j['me']),
      );
  final Conversation conversation;
  final List<ChatMessage> messages;

  /// Энэ ярианд миний үүрэг: teacher | visitor
  final String me;
}

/// Чатын жагсаалтын мөр (суралцагчийн home.chats + багшийн /api/me/conversations нэгтгэсэн).
class ChatSummary {
  ChatSummary({
    required this.id,
    required this.title,
    required this.kind,
    required this.courseId,
    required this.avatarUrl,
    required this.lastMessage,
    required this.lastMessageAt,
    required this.asTeacher,
    this.peerId = '',
  });

  final String id;
  final String title;

  /// Багшийн талын хувийн ярианы нөгөө хүн (суралцагч) — онлайн төлөв, одоо юу хийж байгааг харуулахад.
  final String peerId;
  final String kind;
  final String courseId;
  final String avatarUrl;
  final String lastMessage;
  final DateTime? lastMessageAt;
  final bool asTeacher;
}

/// Чатын жагсаалтын хүмүүсийн төлөв (GET /api/me/presence): хэн онлайн, суралцагч яг одоо юу хийж байгаа
/// (үзэж буй хичээл эсвэл сайт/апп-ын аль хэсэгт байгаа — зөвхөн багшид нь ирнэ).
class Presence {
  Presence({required this.online, required this.doing});

  factory Presence.fromJson(Json j) {
    final doing = <String, String>{};
    final where = j['where'];
    if (where is Map) {
      where.forEach((k, v) {
        final s = asString(v);
        if (s.isNotEmpty) doing[asString(k)] = '📍 $s';
      });
    }
    final watching = j['watching'];
    if (watching is Map) {
      watching.forEach((k, v) {
        if (v is! Map) return;
        final lesson = asString(v['lesson']), course = asString(v['course']);
        final head = asString(v['kind']) == 'exam' ? '📝 Шалгалт өгч байна' : '▶ Хичээл үзэж байна';
        doing[asString(k)] = '$head · $lesson${course.isEmpty ? '' : ' ($course)'}'; // хичээл нь хэсгээс давуу
      });
    }
    final on = j['online'];
    return Presence(online: {if (on is List) for (final x in on) asString(x)}, doing: doing);
  }

  static final empty = Presence(online: const {}, doing: const {});

  final Set<String> online;
  final Map<String, String> doing;
}

/// Хайлтын нэг үр дүн.
class SearchHit {
  SearchHit({
    required this.courseId,
    required this.title,
    required this.teacher,
    required this.price,
    required this.lessons,
    required this.freeLessons,
    required this.tags,
    required this.match,
  });

  factory SearchHit.fromJson(Json j) => SearchHit(
        courseId: asString(j['course_id']),
        title: asString(j['title']),
        teacher: PublicTeacher.fromJson(asMap(j['teacher'])),
        price: asInt(j['price']),
        lessons: asInt(j['lessons']),
        freeLessons: asInt(j['free_lessons']),
        tags: asStringList(j['tags']),
        match: asString(j['match']),
      );

  final String courseId;
  final String title;
  final PublicTeacher teacher;
  final int price;
  final int lessons;
  final int freeLessons;
  final List<String> tags;
  final String match;
}

class SearchResult {
  SearchResult({required this.items, required this.total, required this.page, required this.pages});
  factory SearchResult.fromJson(Json j) => SearchResult(
        items: asList(j['items'], SearchHit.fromJson),
        total: asInt(j['total']),
        page: asInt(j['page'], 1),
        pages: asInt(j['pages'], 1),
      );
  final List<SearchHit> items;
  final int total;
  final int page;
  final int pages;
}

/// GET /api/me/notes — нэг хичээл/номын тэмдэглэлийн багц.
class NoteStory {
  NoteStory({required this.id, required this.kind, required this.title, required this.sub, required this.url, required this.notes});
  factory NoteStory.fromJson(Json j) => NoteStory(
        id: asString(j['id']),
        kind: asString(j['kind']),
        title: asString(j['title']),
        sub: asString(j['sub']),
        url: asString(j['url']),
        notes: asList(j['notes'], Highlight.fromJson),
      );
  final String id;

  /// lesson | book
  final String kind;
  final String title;
  final String sub;
  final String url;
  final List<Highlight> notes;
}

/// Flash card давталтын нэг карт (эх story-тойгоо).
class FlashCard {
  FlashCard({required this.note, required this.story});
  final Highlight note;
  final NoteStory story;

  /// Хичээлийн карт бол хичээлийн ID (story-view, reviews/done-д), ном бол хоосон.
  String get lessonId => story.kind == 'lesson' ? story.id : '';
}

/// Багшийн «Миний сургалт» мөр (Course + teacher_list, shared, org).
class MyCourse {
  MyCourse({required this.course, required this.shared, required this.orgName});
  factory MyCourse.fromJson(Json j) => MyCourse(
        course: Course.fromJson(j),
        shared: asBool(j['shared']),
        orgName: j['org'] is Map ? PersonBrief.fromJson(asMap(j['org'])).name : '',
      );
  final Course course;
  final bool shared;
  final String orgName;
}

/// GET /api/me/courses/{id} — багшийн хичээлийн жагсаалт.
class MyCourseDetail {
  MyCourseDetail({required this.course, required this.accessCode, required this.lessons, required this.comments});
  factory MyCourseDetail.fromJson(Json j) {
    final c = asMap(j['course']);
    final comments = <String, int>{};
    asMap(j['comments']).forEach((k, v) => comments[k] = asInt(v));
    return MyCourseDetail(
      course: Course.fromJson(c),
      accessCode: asString(c['access_code']),
      lessons: asList(j['lessons'], Lesson.fromJson),
      comments: comments,
    );
  }
  final Course course;
  final String accessCode;
  final List<Lesson> lessons;
  final Map<String, int> comments;
}

double? _numOrNull(Object? v) {
  if (v is num) return v.isFinite ? v.toDouble() : null;
  if (v is String) return double.tryParse(v.trim());
  return null;
}

/// Тохиргооны хувилбар: хариунд `ver` (эсвэл `config_ver`, эсвэл config дотор `ver`) — аль нь ч ирсэн уншина.
int journalConfigVer(Json body) => asInt(body['ver'] ?? body['config_ver'] ?? asMap(body['config'])['ver']);

/// Журнал (GET /api/me/courses/{id}/journal). Шинэ талбарууд (config, marks, stats, partial, groups, grade)
/// бүгд заавал биш — хуучин сервер өгөхгүй ч задарна.
class Journal {
  Journal({
    required this.courseTitle,
    required this.lessons,
    required this.students,
    required this.cells,
    required this.studentsTotal,
    this.config,
    this.configVer = 0,
    this.marks = const {},
    this.stats = const {},
    this.partial = false,
    this.groups = const [],
    this.ungrouped = 0,
    this.archived = 0,
    this.metrics,
  });
  factory Journal.fromJson(Json j) {
    final cells = <String, Map<String, JournalCell>>{};
    asMap(j['cells']).forEach((uid, row) {
      final m = <String, JournalCell>{};
      asMap(row).forEach((lid, cell) => m[lid] = JournalCell.fromJson(asMap(cell)));
      cells[uid] = m;
    });
    final marks = <String, Map<String, JournalMark>>{};
    asMap(j['marks']).forEach((uid, row) {
      final m = <String, JournalMark>{};
      asMap(row).forEach((col, v) {
        if (v is Map) m[col] = JournalMark.fromJson(asMap(v));
      });
      if (m.isNotEmpty) marks[uid] = m;
    });
    final stats = <String, JournalStat>{};
    asMap(j['stats']).forEach((k, v) {
      if (v is Map) stats[k] = JournalStat.fromJson(asMap(v));
    });
    return Journal(
      courseTitle: asString(asMap(j['course'])['title']),
      lessons: asList(j['lessons'], JournalLesson.fromJson),
      students: asList(j['students'], JournalStudent.fromJson),
      cells: cells,
      studentsTotal: asInt(j['students_total']),
      config: JournalConfig.maybe(j['config']),
      configVer: journalConfigVer(j),
      marks: marks,
      stats: stats,
      partial: asBool(j['partial']),
      groups: asList(j['groups'], JournalGroup.fromJson),
      ungrouped: asInt(j['ungrouped']),
      archived: asInt(j['archived']),
      metrics: JournalMetrics.maybe(j['metrics']),
    );
  }
  final String courseTitle;
  final List<JournalLesson> lessons;
  final List<JournalStudent> students;
  final Map<String, Map<String, JournalCell>> cells;
  final int studentsTotal;

  /// Дүнгийн тохиргоо (байхгүй бол null) ба түүний хувилбар — PUT …/journal/config-д `ver` болгон буцаана.
  final JournalConfig? config;
  final int configVer;

  /// Багшийн тэмдэглэгээ: uid → багана (`c_…` гар багана, `l:<lessonID>` хичээлийн нүд) → {v, m, ver}.
  final Map<String, Map<String, JournalMark>> marks;

  /// Шүүсэн бүх мөрийн статистик (зөвхөн жагсаалт таслагдсан үед): түлхүүр → {n, avg, med, min, max, pass}.
  final Map<String, JournalStat> stats;

  /// Сервер өгөгдлийг бүрэн ачаалж чадаагүй — дүн буруу байж болно.
  final bool partial;
  final List<JournalGroup> groups;
  final int ungrouped;
  final int archived;

  /// Дүн тооцоолол асаалттай эсэх.
  bool get gradingOn => config?.on ?? false;

  /// Сервер эхний хэсгийг л өгсөн (бусдыг хайлт/шүүлтээр).
  bool get capped => studentsTotal > students.length;

  JournalMark? mark(String uid, String col) => marks[uid]?[col];

  /// Платформын хэмжүүрүүд (`metrics`); хуучин сервер өгөхгүй — тэр үед null, хэмжүүрийн багана гарахгүй.
  final JournalMetrics? metrics;

  /// Эрэмбэ/шүүлтэд хэрэглэх утга (серверийнхтэй адил): утгагүй, «Ч» тэмдэгтэй, хэмжилт ачаалаагүй эсвэл суралцагч
  /// хэмжилтэд байхгүй бол null (үргэлж төгсгөлд).
  double? metricSortVal(String uid, String id) {
    if (mark(uid, 'm:$id')?.excused ?? false) return null;
    return metrics?.value(uid, id);
  }
}

/// Хэмжүүрийн каталогийн нэг мөр (`metrics.defs[i]`) — тохиргоотой нь нэгтгэсэн.
class JournalMetricDef {
  JournalMetricDef({
    required this.id,
    required this.title,
    required this.short,
    required this.kind,
    required this.unit,
    this.hint = '',
    this.show = false,
    this.count = false,
    this.cat = '',
    this.applicable = true,
  });
  factory JournalMetricDef.fromJson(Json j) => JournalMetricDef(
        id: asString(j['id']),
        title: asString(j['title']),
        short: asString(j['short']),
        kind: asString(j['kind'], 'score'),
        unit: asString(j['unit'], 'pct'),
        hint: asString(j['hint']),
        show: asBool(j['show']),
        count: asBool(j['count']),
        cat: asString(j['cat']),
        applicable: asBool(j['applicable'], true),
      );
  final String id;
  final String title;
  final String short;

  /// score | info | penalty («Анхааруулгын хасалт» — нийт дүнгээс хасах хувь)
  final String kind;

  /// pct | days | count | hours
  final String unit;
  final String hint;
  final bool show;
  final bool count;
  final String cat;

  /// false — зөвхөн `collab`-д: сургалтад хэмжих хамтын үйл ажиллагаа алга.
  final bool applicable;

  bool get isScore => kind == 'score';
  bool get isPenalty => kind == 'penalty';
  bool get isPct => unit == 'pct';
  String get head => short.isNotEmpty ? short : title;

  /// Баганы/эрэмбийн түлхүүр.
  String get key => 'm:$id';
}

/// Хамтын ажиллагааны задаргаа (`metrics.collab[uid]`): [Оролцоо, Хувь нэмэр, Харилцаа, Найзуудын үнэлгээ,
/// Үнэлэгчийн хариуцлага, найдвартай байдал, үнэлэгчийн тоо, урьдчилсан (0|1)]. −1 — хамаарахгүй.
class JournalCollabRow {
  JournalCollabRow({required this.parts, required this.confidence, required this.raters, required this.provisional});

  /// Хоосон эсвэл 5-аас цөөн элементтэй бол null.
  static JournalCollabRow? maybe(Object? v) {
    if (v is! List || v.length < 5) return null;
    int at(int i) => i < v.length ? asInt(v[i], -1) : -1;
    return JournalCollabRow(
      parts: [for (var i = 0; i < 5; i++) at(i)],
      confidence: at(5),
      raters: v.length > 6 ? asInt(v[6]) : 0,
      provisional: v.length > 7 && asInt(v[7]) == 1,
    );
  }

  /// 5 хэсгийн оноо (−1 — хамаарахгүй).
  final List<int> parts;

  /// Найдвартай байдал 0–100 (−1 — мэдэгдэхгүй).
  final int confidence;
  final int raters;

  /// Хэмжсэн хугацаа 7 хоногоос бага: харагдана, дүнд тооцогдохгүй.
  final bool provisional;
}

/// Анхааруулга (давхар тооцоо г.м.) — `metrics.warnings[i]`.
class JournalMetricWarning {
  JournalMetricWarning({required this.code, required this.level, required this.ids, required this.text});
  factory JournalMetricWarning.fromJson(Json j) => JournalMetricWarning(
        code: asString(j['code']),
        level: asString(j['level']),
        ids: asStringList(j['ids']),
        text: asString(j['text']),
      );
  final String code;
  final String level;
  final List<String> ids;
  final String text;
}

/// Хамтын ажиллагааны 5 хэсгийн нэр (CONTRACT §5.2) — `collab` задаргааны дарааллаар.
const collabPartTitles = ['Оролцоо', 'Хувь нэмэр', 'Харилцаа ба харилцан дэмжлэг', 'Найзуудын үнэлгээ', 'Үнэлэгчийн хариуцлага'];

/// «Суралцахуйн оноо»-г бүрдүүлэх 8 хэмжүүрийн каталогийн id (8 дахь нь хамтын ажиллагаа).
const learnDimIds = ['activity', 'attention', 'understanding', 'application', 'outcome', 'self_regulation', 'reflection', 'collab'];

/// Найдвартай байдлын үг (CONTRACT §5.2): ≥ 70 Найдвартай · 40–69 Дунд · < 40 Урьдчилсан.
String collabConfLabel(int conf) => conf >= 70 ? 'Найдвартай' : (conf >= 40 ? 'Дунд' : 'Урьдчилсан');

const msgCollabNothing = 'Энэ сургалтад хамтын ажиллагааг хэмжих үйл ажиллагаа алга';

/// Журналын `metrics` (CONTRACT §2.4). Бүх талбар заавал биш — дутуу ирсэн ч задарна.
class JournalMetrics {
  JournalMetrics({
    required this.defs,
    required this.vals,
    required this.collab,
    this.loaded = false,
    this.wanted = false,
    this.partial = false,
    this.builtAt,
    this.warnings = const [],
    this.collabNote = '',
  });

  static JournalMetrics? maybe(Object? v) => v is Map ? JournalMetrics.fromJson(asMap(v)) : null;

  factory JournalMetrics.fromJson(Json j) {
    final vals = <String, List<double?>>{};
    asMap(j['vals']).forEach((uid, row) {
      if (row is List) vals[uid] = [for (final x in row) _numOrNull(x)];
    });
    final collab = <String, JournalCollabRow>{};
    asMap(j['collab']).forEach((uid, row) {
      final r = JournalCollabRow.maybe(row);
      if (r != null) collab[uid] = r;
    });
    return JournalMetrics(
      defs: asList(j['defs'], JournalMetricDef.fromJson).where((d) => d.id.isNotEmpty).toList(),
      vals: vals,
      collab: collab,
      loaded: asBool(j['loaded'], vals.isNotEmpty),
      wanted: asBool(j['wanted']),
      partial: asBool(j['partial']),
      builtAt: asDate(j['built_at']),
      warnings: asList(j['warnings'], JournalMetricWarning.fromJson),
      collabNote: asString(j['collab_note']),
    );
  }

  /// Каталогийн дарааллаар (vals-ийн индекс үүнтэй таарна) — серверийн defs-ийн дарааллыг хадгална.
  final List<JournalMetricDef> defs;

  /// uid → defs-тэй зэрэгцсэн утгууд (null — хоосон нүд). Суралцагч байхгүй бол бүх нүд «—».
  final Map<String, List<double?>> vals;
  final Map<String, JournalCollabRow> collab;
  final bool loaded;
  final bool wanted;
  final bool partial;
  final DateTime? builtAt;
  final List<JournalMetricWarning> warnings;
  final String collabNote;

  /// Багшийн «харуулах» гэж сонгосон хэмжүүрүүд (каталогийн дарааллаар).
  List<JournalMetricDef> get shown => [for (final d in defs) if (d.show) d];

  JournalMetricDef? def(String id) {
    for (final d in defs) {
      if (d.id == id) return d;
    }
    return null;
  }

  double? value(String uid, String id) {
    final row = vals[uid];
    if (row == null) return null;
    final i = defs.indexWhere((d) => d.id == id);
    return i >= 0 && i < row.length ? row[i] : null;
  }
}

/// Сургалтын бүлэг ба архивлаагүй суралцагчийн тоо.
class JournalGroup {
  JournalGroup({required this.name, required this.count});
  factory JournalGroup.fromJson(Json j) => JournalGroup(name: asString(j['name']), count: asInt(j['count']));
  final String name;
  final int count;
}

class JournalLesson {
  JournalLesson({
    required this.id,
    required this.title,
    required this.position,
    required this.kind,
    required this.hidden,
    this.section = '',
    this.due,
    this.max,
  });
  factory JournalLesson.fromJson(Json j) {
    final due = j['due'];
    return JournalLesson(
      id: asString(j['id']),
      title: asString(j['title']),
      position: asInt(j['position']),
      kind: asString(j['kind'], 'lesson'),
      hidden: asBool(j['hidden']),
      section: asString(j['section']),
      due: due is Map ? asDate(due['at']) : asDate(due),
      max: _numOrNull(j['max']),
    );
  }
  final String id;
  final String title;
  final int position;

  /// lesson | exam | assignment
  final String kind;
  final bool hidden;
  final String section;

  /// Даалгавар/шалгалтын эцсийн хугацаа.
  final DateTime? due;

  /// Дээд оноо (даалгаврынх).
  final double? max;

  bool get isExam => kind == 'exam';
  bool get isAssignment => kind == 'assignment';
}

class JournalStudent {
  JournalStudent({
    required this.userId,
    required this.name,
    required this.group,
    required this.done,
    required this.avg,
    required this.active,
    required this.enrolled,
    required this.archived,
    this.accountName = '',
    this.username = '',
    this.grade,
  });
  factory JournalStudent.fromJson(Json j) => JournalStudent(
        userId: asString(j['user_id']),
        name: asString(j['alias']).isNotEmpty ? asString(j['alias']) : asString(j['name']),
        group: asString(j['group']),
        done: asInt(j['done']),
        avg: asDouble(j['avg']),
        active: asInt(j['active']),
        enrolled: asBool(j['enrolled']),
        archived: asBool(j['archived']),
        accountName: asString(j['account_name']),
        username: asString(j['username']),
        grade: j['grade'] is Map ? JournalGrade.fromJson(asMap(j['grade'])) : null,
      );
  final String userId;
  final String name;
  final String group;
  final int done;
  final double avg;
  final int active;
  final bool enrolled;
  final bool archived;
  final String accountName;
  final String username;

  /// Серверийн тооцсон дүн (зөвхөн тохиргоо асаалттай үед).
  final JournalGrade? grade;
}

/// Суралцагчийн нийт дүн (grading.go computeGrades): pct — 0–100, val — pct × out_of / 100.
class JournalGrade {
  JournalGrade({
    required this.pct,
    required this.val,
    required this.outOf,
    required this.letter,
    required this.gpa,
    required this.pass,
    required this.cats,
    required this.flags,
  });
  factory JournalGrade.fromJson(Json j) {
    final cats = <String, double?>{};
    asMap(j['cats']).forEach((k, v) => cats[k] = _numOrNull(v));
    return JournalGrade(
      pct: _numOrNull(j['pct']),
      val: _numOrNull(j['val']),
      outOf: _numOrNull(j['out_of']),
      letter: asString(j['letter']),
      gpa: _numOrNull(j['gpa']),
      pass: asBool(j['pass']),
      cats: cats,
      flags: asStringList(j['flags']),
    );
  }
  final double? pct;
  final double? val;
  final double? outOf;
  final String letter;
  final double? gpa;
  final bool pass;
  final Map<String, double?> cats;

  /// "ungraded:2", "missing:1", "penalty:6" г.м.
  final List<String> flags;

  /// "penalty:6.5" → "6.5" (байхгүй бол "").
  String flagText(String name) {
    for (final f in flags) {
      final i = f.indexOf(':');
      if (i > 0 && f.substring(0, i) == name) return f.substring(i + 1);
    }
    return '';
  }

  /// "ungraded:2" → 2 (байхгүй бол 0).
  int flag(String name) {
    for (final f in flags) {
      final i = f.indexOf(':');
      if ((i < 0 ? f : f.substring(0, i)) == name) return i < 0 ? 1 : asInt(f.substring(i + 1), 1);
    }
    return 0;
  }
}

/// Багшийн тэмдэглэгээ: v — оноо (гар баганад), m — "" | "EX" (Ч «Чөлөөтэй») | "AB" (Т «Тасалсан»).
class JournalMark {
  JournalMark({required this.v, required this.m, required this.ver, this.byName = ''});
  factory JournalMark.fromJson(Json j) =>
      JournalMark(v: _numOrNull(j['v']), m: asString(j['m']), ver: asInt(j['ver']), byName: asString(j['by_name']));
  final double? v;
  final String m;
  final int ver;

  /// Зөрчлийн хариунд: сүүлд өөрчилсөн багшийн нэр.
  final String byName;

  bool get excused => m == 'EX';
  bool get absent => m == 'AB';
}

class JournalStat {
  JournalStat({required this.n, this.avg, this.med, this.min, this.max, this.pass});
  factory JournalStat.fromJson(Json j) => JournalStat(
        n: asInt(j['n']),
        avg: _numOrNull(j['avg']),
        med: _numOrNull(j['med']),
        min: _numOrNull(j['min']),
        max: _numOrNull(j['max']),
        pass: _numOrNull(j['pass']),
      );
  final int n;
  final double? avg;
  final double? med;
  final double? min;
  final double? max;
  final double? pass;
}

class JournalCat {
  JournalCat({required this.id, required this.name, required this.w});
  factory JournalCat.fromJson(Json j) => JournalCat(id: asString(j['id']), name: asString(j['name']), w: asDouble(j['w']));
  final String id;
  final String name;
  final double w;
}

/// Багшийн нэмсэн багана (тохиргооны cols).
class JournalCol {
  JournalCol({
    required this.id,
    required this.title,
    required this.short,
    required this.kind,
    required this.max,
    required this.cat,
    required this.after,
    required this.date,
    required this.deleted,
  });
  factory JournalCol.fromJson(Json j) => JournalCol(
        id: asString(j['id']),
        title: asString(j['title']),
        short: asString(j['short']),
        kind: asString(j['kind'], 'num'),
        max: asDouble(j['max'], 100),
        cat: asString(j['cat']),
        after: asString(j['after']),
        date: asString(j['date']),
        deleted: asBool(j['deleted']),
      );
  final String id;
  final String title;
  final String short;

  /// num | pass
  final String kind;
  final double max;
  final String cat;

  /// Энэ хичээлийн ард байрлана ("" — төгсгөлд).
  final String after;
  final String date;
  final bool deleted;

  bool get isPass => kind == 'pass';
  String get head => short.isNotEmpty ? short : title;
}

/// Журналын дүнгийн тохиргоо. Серверээс ирсэн JSON-ийг бүтнээр нь хадгална: апп зөвхөн `out_of`/`on`-ийг өөрчилж,
/// бусад талбарыг (жин, багана, хуваарь) хэвээр нь буцааж илгээнэ — вэбээр тохируулсан зүйл алдагдахгүй.
class JournalConfig {
  JournalConfig(Json raw) : raw = Map.unmodifiable(raw);

  /// Map бол тохиргоо (хувилбарын `ver` талбарыг хасна — тэр нь биеийн дээд түвшинд явна).
  static JournalConfig? maybe(Object? v) {
    if (v is! Map) return null;
    final m = Map<String, dynamic>.of(asMap(v))..remove('ver');
    return JournalConfig(m);
  }

  /// Шинэ тохиргоо: «Нэгдсэн хувь» анх оруулахад (бүх хичээлийн энгийн дундаж, хоосон нь 0).
  factory JournalConfig.defaults(double outOf) => JournalConfig({
        'v': 1,
        'on': true,
        'mode': 'avg',
        'out_of': _jsonNum(outOf),
        'cats': [
          {'id': 'exam', 'name': 'Шалгалт', 'w': 40},
          {'id': 'asg', 'name': 'Даалгавар', 'w': 30},
          {'id': 'manual', 'name': 'Гар дүн', 'w': 20},
          {'id': 'lesson', 'name': 'Хичээл (идэвх)', 'w': 10},
        ],
        'lesson_cat': <String, dynamic>{},
        'cols': <dynamic>[],
        'scale': {'preset': 'pct'},
        'pass': 60,
        'missing': 'zero',
        'round': 1,
      });

  final Json raw;

  bool get on => asBool(raw['on']);

  /// avg | weighted
  String get mode => asString(raw['mode'], 'avg');

  /// «Нэгдсэн хувь» (0 < X ≤ 100); тохируулаагүй бол null.
  double? get outOf {
    final v = _numOrNull(raw['out_of']);
    return v != null && v > 0 ? v : null;
  }

  /// Тэнцэх босго, хувиар.
  double get pass => _numOrNull(raw['pass']) ?? 60;
  int get round => asInt(raw['round']);

  /// skip | zero_due | zero
  String get missing => asString(raw['missing'], 'zero');
  String get scalePreset => asString(asMap(raw['scale'])['preset'], 'pct');

  /// Үсгэн үнэлгээний багана харуулах эсэх (хувиар бол үгүй).
  bool get hasLetter => const {'mn', 'af', 'pass', 'custom'}.contains(scalePreset);
  List<JournalCat> get cats => asList(raw['cats'], JournalCat.fromJson);
  List<JournalCol> get cols => asList(raw['cols'], JournalCol.fromJson);
  List<JournalCol> get activeCols => [for (final c in cols) if (!c.deleted && c.id.isNotEmpty) c];
  Map<String, String> get lessonCat => {for (final e in asMap(raw['lesson_cat']).entries) e.key: asString(e.value)};

  /// Зөвхөн «Нэгдсэн хувь»-ийг солино (асаана).
  JournalConfig withOutOf(double v) => JournalConfig({...raw, 'out_of': _jsonNum(v), 'on': true});

  /// Асаах/унтраах (тохиргоо хадгалагдана).
  JournalConfig withOn(bool on) => JournalConfig({...raw, 'on': on});

  static num _jsonNum(double v) => v == v.roundToDouble() ? v.toInt() : v;
}

/// PUT …/journal/config-ийн хариу.
class JournalConfigSaved {
  JournalConfigSaved({required this.config, required this.ver});
  final JournalConfig? config;
  final int ver;
}

/// Гар дүн/тэмдгийн нэг засвар (POST …/journal/marks). [setV] үед v-г илгээнэ (null — арилгана); [m] null бол тэмдгийг
/// хөндөхгүй, "" — арилгана, "EX" — Ч, "AB" — Т. [base] — нүдний сүүлд харсан ver (хоосон нүд 0).
class JournalMarkEdit {
  JournalMarkEdit({required this.uid, required this.col, this.v, this.setV = false, this.m, this.base = 0});
  final String uid;
  final String col;
  final double? v;
  final bool setV;
  final String? m;
  final int base;

  Json toJson() => {'uid': uid, 'col': col, if (setV) 'v': v, if (m != null) 'm': m, 'base': base};
}

/// POST …/journal/marks-ийн хариу: хадгалсан нүд, зөрчил (өөр багш өөрчилсөн), татгалзсан засвар, шинэ дүн.
class JournalMarksResult {
  JournalMarksResult({required this.saved, required this.conflicts, required this.rejected, required this.grades});
  factory JournalMarksResult.fromJson(Json j) {
    final saved = <String, Map<String, JournalMark>>{};
    final conflicts = <String, Map<String, JournalMark>>{};
    final rejected = <String, Map<String, String>>{};
    void each(Object? list, void Function(String uid, String col, Json row) f) {
      if (list is! List) return;
      for (final x in list) {
        if (x is Map) f(asString(x['uid']), asString(x['col']), asMap(x));
      }
    }

    each(j['saved'], (u, c, r) => (saved[u] ??= {})[c] = JournalMark.fromJson(r));
    each(j['conflicts'], (u, c, r) => (conflicts[u] ??= {})[c] = JournalMark.fromJson(asMap(r['cur'])));
    each(j['rejected'], (u, c, r) => (rejected[u] ??= {})[c] = asString(r['reason']));
    final grades = <String, JournalGrade>{};
    asMap(j['grades']).forEach((uid, g) {
      if (g is Map) grades[uid] = JournalGrade.fromJson(asMap(g));
    });
    return JournalMarksResult(saved: saved, conflicts: conflicts, rejected: rejected, grades: grades);
  }

  /// uid → багана → нүдний эцсийн төлөв.
  final Map<String, Map<String, JournalMark>> saved;

  /// uid → багана → одоогийн (өөр багшийн) утга; [JournalMark.byName] — хэн өөрчилсөн.
  final Map<String, Map<String, JournalMark>> conflicts;

  /// uid → багана → шалтгаан.
  final Map<String, Map<String, String>> rejected;
  final Map<String, JournalGrade> grades;
}

/// «Нэгдсэн хувь»-ийн оруулга: "70", "70,5", "70.5 %" → тоо; хоосон, 0 ба түүнээс бага, 100-аас их, нэгээс олон
/// аравтын оронтой бол null.
double? parseOutOf(String s) {
  final t = s.replaceAll(' ', '').replaceAll(' ', '').replaceAll('%', '').replaceAll(',', '.');
  if (!RegExp(r'^\d{1,3}(\.\d)?$').hasMatch(t)) return null;
  final v = double.parse(t);
  return v > 0 && v <= 100 ? v : null;
}

/// Тоог илүү тэггүйгээр: 70 → "70", 56.30 → "56.3", 80.456 → "80.46" (дээд тал нь [maxDec] орон).
String fmtScore(num v, [int maxDec = 2]) {
  var s = v.toStringAsFixed(maxDec);
  if (s.contains('.')) s = s.replaceFirst(RegExp(r'\.?0+$'), '');
  return s == '-0' ? '0' : s;
}

const _mnAlphabet = 'абвгдеёжзийклмноөпрстуүфхцчшщъыьэюя';

/// Монгол цагаан толгойн дарааллаар харьцуулна (о < ө < п, у < ү < ф); бусад тэмдэгтийг кодоор.
int mnCompare(String a, String b) {
  final x = a.toLowerCase(), y = b.toLowerCase();
  final n = x.length < y.length ? x.length : y.length;
  for (var i = 0; i < n; i++) {
    final ca = x[i], cb = y[i];
    if (ca == cb) continue;
    final ia = _mnAlphabet.indexOf(ca), ib = _mnAlphabet.indexOf(cb);
    if (ia >= 0 && ib >= 0) return ia.compareTo(ib);
    return ca.codeUnitAt(0).compareTo(cb.codeUnitAt(0));
  }
  return x.length.compareTo(y.length);
}

class JournalExam {
  JournalExam({required this.best, required this.passed, required this.tries, required this.terminated});
  factory JournalExam.fromJson(Json j) => JournalExam(
        best: asInt(j['best'], -1),
        passed: asBool(j['passed']),
        tries: asInt(j['tries']),
        terminated: asInt(j['terminated']),
      );

  /// Шилдэг хувь; −1 — хоосон.
  final int best;
  final bool passed;
  final int tries;
  final int terminated;
}

class JournalAsg {
  JournalAsg({required this.score, required this.max, required this.late, required this.at, required this.feedback});
  factory JournalAsg.fromJson(Json j) => JournalAsg(
        score: _numOrNull(j['score']),
        max: asDouble(j['max']),
        late: asBool(j['late']),
        at: asDate(j['at']),
        feedback: asString(j['feedback']),
      );

  /// null — илгээсэн ч дүгнээгүй.
  final double? score;
  final double max;
  final bool late;
  final DateTime? at;
  final String feedback;
}

class JournalCell {
  JournalCell({
    required this.pts,
    required this.viewed,
    required this.done,
    required this.disq,
    required this.active,
    this.improved = false,
    this.qOk = 0,
    this.qN = 0,
    this.total = 0,
    this.sessions = 0,
    this.video = 0,
    this.hasVideo = false,
    this.refl = false,
    this.tabs = 0,
    this.reasons = const [],
    this.exam,
    this.asg,
    this.last,
  });
  factory JournalCell.fromJson(Json j) => JournalCell(
        pts: asDouble(j['pts']),
        viewed: asBool(j['viewed']),
        done: asBool(j['done']),
        disq: asBool(j['disq']),
        active: asInt(j['active']),
        improved: asBool(j['improved']),
        qOk: asInt(j['q_ok']),
        qN: asInt(j['q_n']),
        total: asInt(j['total']),
        sessions: asInt(j['sessions']),
        video: asInt(j['video']),
        hasVideo: asBool(j['has_video']),
        refl: asBool(j['refl']),
        tabs: asInt(j['tabs']),
        reasons: asStringList(j['reasons']),
        exam: j['exam'] is Map ? JournalExam.fromJson(asMap(j['exam'])) : null,
        asg: j['asg'] is Map ? JournalAsg.fromJson(asMap(j['asg'])) : null,
        last: asDate(j['last']),
      );
  final double pts;
  final bool viewed;
  final bool done;
  final bool disq;
  final int active;
  final bool improved;
  final int qOk;
  final int qN;
  final int total;
  final int sessions;
  final int video;
  final bool hasVideo;
  final bool refl;
  final int tabs;
  final List<String> reasons;
  final JournalExam? exam;
  final JournalAsg? asg;
  final DateTime? last;
}

/// Тэмдэглэлийн статистикийн нэгтгэл (notes_stats.go:169 summary).
class NotesStatsSummary {
  NotesStatsSummary({
    required this.writers,
    required this.notes,
    required this.storyViews,
    required this.viewers,
    required this.storyDone,
    required this.cards,
    required this.cardsSeen,
    required this.cardsKnown,
    required this.cardReviewers,
    required this.studentsTotal,
  });
  factory NotesStatsSummary.fromJson(Json j) {
    final s = asMap(j['summary']);
    return NotesStatsSummary(
      writers: asInt(s['writers']),
      notes: asInt(s['notes']),
      storyViews: asInt(s['story_views']),
      viewers: asInt(s['viewers']),
      storyDone: asInt(s['story_done']),
      cards: asInt(s['cards']),
      cardsSeen: asInt(s['cards_seen']),
      cardsKnown: asInt(s['cards_known']),
      cardReviewers: asInt(s['card_reviewers']),
      studentsTotal: asInt(j['students_total']),
    );
  }
  final int writers;
  final int notes;
  final int storyViews;
  final int viewers;
  final int storyDone;
  final int cards;
  final int cardsSeen;
  final int cardsKnown;
  final int cardReviewers;
  final int studentsTotal;
}

/// «Миний хамтын ажиллагаа» картын нэг хэсэг: зөвхөн 4 шатлалт [band] (0 — хамаарахгүй, «—»). [score] нь зөвхөн
/// «Найзуудын үнэлгээ»-д ирдэг өдрийн snapshot (5-д бүхэлчилсэн) эсвэл null; [note] — «Хангалттай үнэлгээ …».
class MyCollabPart {
  MyCollabPart({required this.id, required this.title, required this.band, this.score, this.note = ''});
  factory MyCollabPart.fromJson(Json j) {
    final id = asString(j['id']);
    return MyCollabPart(
      id: id,
      title: asString(j['title']),
      band: asInt(j['band']).clamp(0, 4),
      // Нарийн оноо суралцагчид зөвхөн «Найзуудын үнэлгээ»-нд (өдрийн snapshot) ирнэ — бусдыг хэзээ ч уншихгүй.
      score: id == 'peer' && j['score'] is num ? asInt(j['score']) : null,
      note: asString(j['note']),
    );
  }
  final String id;
  final String title;
  final int band;
  final int? score;
  final String note;
}

/// Суралцагчийн өөрийн хэмжилт (GET /api/courses/{id}/my-measure, CONTRACT §7). Сервер үнэлэгчийн тоо, нэр,
/// тэмдэглэгээ, шууд үнэлгээ өгдөггүй — модель ч тэдгээрийг уншдаггүй.
class MyMeasure {
  MyMeasure({
    required this.applicable,
    required this.score,
    required this.level,
    required this.levelLabel,
    required this.confidence,
    required this.provisional,
    required this.parts,
    required this.tips,
    required this.note,
    required this.dims,
    required this.dimNames,
    required this.learnIndex,
  });
  factory MyMeasure.fromJson(Json j) {
    final c = asMap(j['collab']);
    final level = asString(c['level'], 'none');
    return MyMeasure(
      applicable: asBool(c['applicable']),
      score: c['score'] is num ? asInt(c['score']) : null,
      level: level,
      levelLabel: asString(c['level_label']).isNotEmpty ? asString(c['level_label']) : (collabLevelLabels[level] ?? ''),
      confidence: asString(c['confidence']),
      provisional: asBool(c['provisional']),
      parts: asList(c['parts'], MyCollabPart.fromJson),
      tips: [
        for (final t in asList(c['tips'], (t) => asString(t['text'])))
          if (t.isNotEmpty) t,
      ].take(2).toList(),
      note: asString(c['note']),
      dims: j['dims'] is List ? asIntList(j['dims']) : const <int>[],
      dimNames: asStringList(j['dim_names']),
      learnIndex: asInt(j['learn_index'], -1),
    );
  }

  /// false — сургалтад хэмжих хамтын үйл ажиллагаа алга (эсвэл хариу хоосон): зөвхөн [note] ба өөрийн 8 хэмжүүр.
  final bool applicable;

  /// 5-ын үржвэр эсвэл null («Өгөгдөл хангалтгүй»); «≈ 45» гэж харуулна.
  final int? score;
  final String level;
  final String levelLabel;

  /// Зөвхөн үг: Найдвартай / Дунд / Урьдчилсан.
  final String confidence;
  final bool provisional;
  final List<MyCollabPart> parts;

  /// 0–2 зөвлөмжийн бичвэр.
  final List<String> tips;
  final String note;

  /// Өөрийн 8 хэмжүүр (−1 — өгөгдөлгүй), [dimNames]-тэй зэрэгцэнэ.
  final List<int> dims;
  final List<String> dimNames;
  final int learnIndex;

  /// Карт харагдах эсэх: хэмжих зүйлтэй, эсвэл хэмжих хамтын үйл ажиллагаагүй ч өөрийн 8 хэмжүүрт өгөгдөл бий (вэбтэй адил —
  /// тайлбар ба 8 хэмжүүрийг харуулна).
  bool get visible => applicable || dims.any((v) => v >= 0);
}

/// Түвшний нэр (CONTRACT §5.2).
const collabLevelLabels = {
  'lead': 'Тэргүүлэгч',
  'active': 'Идэвхтэй',
  'growing': 'Хөгжиж буй',
  'attention': 'Анхаарах',
  'none': 'Өгөгдөл хангалтгүй',
};

/// 8 хэмжүүрийн нэр (`dim_names` → каталогийн гарчиг).
const measureDimTitles = {
  'activity': 'Идэвх',
  'attention': 'Анхаарал',
  'understanding': 'Ойлголт',
  'application': 'Хэрэглээ',
  'outcome': 'Үр дүн',
  'self_regulation': 'Өөрийн зохицуулалт',
  'reflection': 'Эргэцүүлэл',
  'collaboration': 'Хамтын ажиллагаа',
  'collab': 'Хамтын ажиллагаа',
};
