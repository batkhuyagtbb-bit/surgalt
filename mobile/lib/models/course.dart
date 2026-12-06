import '../core/json.dart';
import 'user.dart';

/// store.Course (models.go:186).
class Course {
  Course({
    required this.id,
    required this.teacherId,
    required this.title,
    required this.description,
    required this.price,
    required this.published,
    required this.drip,
    required this.cover,
    required this.camera,
    required this.certificate,
    required this.locked,
    required this.maxWarnings,
    required this.lessonCount,
    required this.freeLessonCount,
    required this.views,
    required this.updatedAt,
  });

  factory Course.fromJson(Json j) => Course(
        id: asString(j['id']),
        teacherId: asString(j['teacher_id']),
        title: asString(j['title']),
        description: asString(j['description']),
        price: asInt(j['price']),
        published: asBool(j['published']),
        drip: asBool(j['drip']),
        cover: asString(j['cover']),
        camera: asString(j['camera']),
        certificate: asBool(j['certificate']),
        locked: asBool(j['locked']),
        maxWarnings: asInt(j['max_warnings']),
        lessonCount: asInt(j['lesson_count']),
        freeLessonCount: asInt(j['free_lesson_count']),
        views: asInt(j['views']),
        updatedAt: asDate(j['updated_at']),
      );

  final String id;
  final String teacherId;
  final String title;
  final String description;
  final int price;
  final bool published;
  final bool drip;

  /// "t01".."t120" → `/static/covers/<id>.svg`; хоосон бол өнгөт градиент.
  final String cover;
  final String camera;
  final bool certificate;

  /// Нууц үгтэй сургалт (код хэзээ ч ирэхгүй).
  final bool locked;
  final int maxWarnings;
  final int lessonCount;
  final int freeLessonCount;
  final int views;
  final DateTime? updatedAt;

  bool get isFree => price == 0;
}

/// PublicTeacher (public.go:30).
class PublicTeacher {
  PublicTeacher({
    required this.id,
    required this.username,
    required this.displayName,
    required this.headline,
    required this.bio,
    required this.avatarUrl,
    required this.studentCount,
    required this.courseCount,
  });

  factory PublicTeacher.fromJson(Json j) => PublicTeacher(
        id: asString(j['id']),
        username: asString(j['username']),
        displayName: asString(j['display_name']),
        headline: asString(j['headline']),
        bio: asString(j['bio']),
        avatarUrl: asString(j['avatar_url']),
        studentCount: asInt(j['student_count']),
        courseCount: asInt(j['course_count']),
      );

  final String id;
  final String username;
  final String displayName;
  final String headline;
  final String bio;
  final String avatarUrl;
  final int studentCount;
  final int courseCount;

  String get name => displayName.isNotEmpty ? displayName : username;

  PersonBrief toBrief() => PersonBrief(id: id, username: username, displayName: displayName, headline: headline, avatarUrl: avatarUrl);
}

/// PublicLesson — сургалтын нээлттэй тойм дахь хичээл (агуулгагүй).
class PublicLesson {
  PublicLesson({
    required this.id,
    required this.title,
    required this.isFree,
    required this.price,
    required this.position,
    required this.section,
    required this.activeMin,
    required this.isExam,
    required this.isAssignment,
    required this.discussion,
    required this.format,
  });

  factory PublicLesson.fromJson(Json j) => PublicLesson(
        id: asString(j['id']),
        title: asString(j['title']),
        isFree: asBool(j['is_free']),
        price: asInt(j['price']),
        position: asInt(j['position']),
        section: asString(j['section']),
        activeMin: asInt(j['active_min']),
        isExam: j['exam'] is Map,
        isAssignment: j['assignment'] is Map,
        discussion: asBool(j['discussion']),
        format: asString(j['format']),
      );

  final String id;
  final String title;
  final bool isFree;
  final int price;
  final int position;
  final String section;
  final int activeMin;
  final bool isExam;
  final bool isAssignment;
  final bool discussion;
  final String format;
}

class CourseSection {
  CourseSection(this.title, this.lessons);
  final String title;
  final List<PublicLesson> lessons;
}

/// GET /api/courses/{id} — PublicCourse.
class PublicCourse {
  PublicCourse({
    required this.course,
    required this.teacher,
    required this.lessons,
    required this.sections,
    required this.grouped,
    required this.program,
  });

  factory PublicCourse.fromJson(Json j) {
    final lessons = asList(j['lessons'], PublicLesson.fromJson);
    final sections = <CourseSection>[];
    final raw = j['sections'];
    if (raw is List) {
      for (final s in raw) {
        final m = asMap(s);
        sections.add(CourseSection(asString(m['title']), asList(m['lessons'], PublicLesson.fromJson)));
      }
    }
    return PublicCourse(
      course: Course.fromJson(asMap(j['course'])),
      teacher: PublicTeacher.fromJson(asMap(j['teacher'])),
      lessons: lessons,
      sections: sections,
      grouped: asBool(j['grouped']),
      program: asString(j['program']),
    );
  }

  final Course course;
  final PublicTeacher teacher;
  final List<PublicLesson> lessons;
  final List<CourseSection> sections;
  final bool grouped;
  final String program;

  /// Бүлэгтэй бол бүлгүүдээр, эс бөгөөс нэг гарчиггүй бүлэг.
  List<CourseSection> get groupedSections =>
      grouped && sections.isNotEmpty ? sections : [CourseSection('', lessons)];
}

/// LessonState — drip төлөв: open=false бол GET lesson 423 буцаана.
class LessonState {
  LessonState({
    required this.open,
    required this.reason,
    required this.prevTitle,
    required this.unlockAt,
    required this.quizLeft,
    required this.quizTotal,
    required this.activeLeft,
    required this.activeMin,
  });

  factory LessonState.fromJson(Json j) => LessonState(
        open: asBool(j['open'], true),
        reason: asString(j['reason']),
        prevTitle: asString(j['prev_title']),
        unlockAt: asDate(j['unlock_at']),
        quizLeft: asInt(j['quiz_left']),
        quizTotal: asInt(j['quiz_total']),
        activeLeft: asInt(j['active_left']),
        activeMin: asInt(j['active_min']),
      );

  final bool open;

  /// prev | quiz | timer | active | exam | complete | manual
  final String reason;
  final String prevTitle;
  final DateTime? unlockAt;
  final int quizLeft;
  final int quizTotal;
  final int activeLeft;
  final int activeMin;
}

class LessonProgress {
  LessonProgress({required this.viewedAt, required this.completedAt, required this.quiz});

  factory LessonProgress.fromJson(Json j) {
    final q = <String, bool>{};
    asMap(j['quiz']).forEach((k, v) => q[k] = asBool(v));
    return LessonProgress(viewedAt: asDate(j['viewed_at']), completedAt: asDate(j['completed_at']), quiz: q);
  }

  final DateTime? viewedAt;
  final DateTime? completedAt;

  /// blockId → зөв эсэх; `watch_<bid>` — видеог бүрэн үзсэн.
  final Map<String, bool> quiz;

  bool get completed => completedAt != null;
}

/// Анхаарлын системийн хориг (сануулга хэтэрсэн).
class LessonBlock {
  LessonBlock({required this.lessonId, required this.title, required this.until, required this.reason, required this.count});

  factory LessonBlock.fromJson(Json j) => LessonBlock(
        lessonId: asString(j['lesson_id']),
        title: asString(j['title']),
        until: asDate(j['until']),
        reason: asString(j['reason']),
        count: asInt(j['count']),
      );

  final String lessonId;
  final String title;
  final DateTime? until;
  final String reason;
  final int count;
}

/// GET /api/courses/{id}/access.
class CourseAccess {
  CourseAccess({
    required this.enrolled,
    required this.owner,
    required this.all,
    required this.lessons,
    required this.needCode,
    required this.states,
    required this.progress,
    required this.done,
    required this.total,
    required this.blocks,
    required this.maxWarnings,
    this.teaches = false,
  });

  factory CourseAccess.fromJson(Json j) {
    final states = <String, LessonState>{};
    asMap(j['states']).forEach((k, v) => states[k] = LessonState.fromJson(asMap(v)));
    final progress = <String, LessonProgress>{};
    asMap(j['progress']).forEach((k, v) => progress[k] = LessonProgress.fromJson(asMap(v)));
    final blocks = <String, LessonBlock>{};
    asMap(j['blocks']).forEach((k, v) => blocks[k] = LessonBlock.fromJson(asMap(v)));
    return CourseAccess(
      enrolled: asBool(j['enrolled']),
      owner: asBool(j['owner']),
      teaches: asBool(j['teaches']),
      all: asBool(j['all']),
      lessons: asStringList(j['lessons']).toSet(),
      needCode: asBool(j['need_code']),
      states: states,
      progress: progress,
      done: asInt(j['done']),
      total: asInt(j['total']),
      blocks: blocks,
      maxWarnings: asInt(j['max_warnings']),
    );
  }

  static CourseAccess empty() => CourseAccess(
        enrolled: false,
        owner: false,
        all: false,
        lessons: const {},
        needCode: false,
        states: const {},
        progress: const {},
        done: 0,
        total: 0,
        blocks: const {},
        maxWarnings: 0,
      );

  final bool enrolled;

  /// Багшийн эрхээр нээсэн (суралцах горимд үргэлж false — багш ч суралцагчийн адил).
  final bool owner;

  /// Энэ сургалтыг заадаг: «Багшийн хэсэг» рүү орох товч харуулна (эрх өгөхгүй).
  final bool teaches;
  final bool all;
  final Set<String> lessons;
  final bool needCode;
  final Map<String, LessonState> states;
  final Map<String, LessonProgress> progress;
  final int done;
  final int total;
  final Map<String, LessonBlock> blocks;
  final int maxWarnings;

  /// Төлбөрийн хувьд нээлттэй эсэх (үнэгүй хичээл, багц, дангаар авсан, эзэмшигч).
  bool paidOpen(PublicLesson l) => owner || all || l.isFree || lessons.contains(l.id);

  LessonState? stateOf(String lid) => states[lid];

  bool isDone(String lid) => progress[lid]?.completed ?? false;
}

/// Хичээлийн мөрийн төлөв (жагсаалтад харуулах).
enum LessonAccessKind { open, done, paid, drip, blocked, needCode }

LessonAccessKind lessonAccessKind(PublicLesson l, CourseAccess a) {
  if (a.blocks.containsKey(l.id)) return LessonAccessKind.blocked;
  if (!a.paidOpen(l)) return a.needCode ? LessonAccessKind.needCode : LessonAccessKind.paid;
  final st = a.states[l.id];
  if (st != null && !st.open) return LessonAccessKind.drip;
  if (a.isDone(l.id)) return LessonAccessKind.done;
  return LessonAccessKind.open;
}
