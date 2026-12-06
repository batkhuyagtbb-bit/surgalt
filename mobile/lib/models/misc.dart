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

/// Журнал (journal.go:121).
class Journal {
  Journal({required this.courseTitle, required this.lessons, required this.students, required this.cells, required this.studentsTotal});
  factory Journal.fromJson(Json j) {
    final cells = <String, Map<String, JournalCell>>{};
    asMap(j['cells']).forEach((uid, row) {
      final m = <String, JournalCell>{};
      asMap(row).forEach((lid, cell) => m[lid] = JournalCell.fromJson(asMap(cell)));
      cells[uid] = m;
    });
    return Journal(
      courseTitle: asString(asMap(j['course'])['title']),
      lessons: asList(j['lessons'], JournalLesson.fromJson),
      students: asList(j['students'], JournalStudent.fromJson),
      cells: cells,
      studentsTotal: asInt(j['students_total']),
    );
  }
  final String courseTitle;
  final List<JournalLesson> lessons;
  final List<JournalStudent> students;
  final Map<String, Map<String, JournalCell>> cells;
  final int studentsTotal;
}

class JournalLesson {
  JournalLesson({required this.id, required this.title, required this.position, required this.kind, required this.hidden});
  factory JournalLesson.fromJson(Json j) => JournalLesson(
        id: asString(j['id']),
        title: asString(j['title']),
        position: asInt(j['position']),
        kind: asString(j['kind'], 'lesson'),
        hidden: asBool(j['hidden']),
      );
  final String id;
  final String title;
  final int position;
  final String kind;
  final bool hidden;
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
      );
  final String userId;
  final String name;
  final String group;
  final int done;
  final double avg;
  final int active;
  final bool enrolled;
  final bool archived;
}

class JournalCell {
  JournalCell({required this.pts, required this.viewed, required this.done, required this.disq, required this.active});
  factory JournalCell.fromJson(Json j) => JournalCell(
        pts: asDouble(j['pts']),
        viewed: asBool(j['viewed']),
        done: asBool(j['done']),
        disq: asBool(j['disq']),
        active: asInt(j['active']),
      );
  final double pts;
  final bool viewed;
  final bool done;
  final bool disq;
  final int active;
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
