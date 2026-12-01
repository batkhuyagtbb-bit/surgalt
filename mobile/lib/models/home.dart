import '../core/json.dart';
import 'course.dart';
import 'user.dart';

class HomeCourse {
  HomeCourse({required this.course, required this.teacher, required this.access, required this.ownedLessons});

  factory HomeCourse.fromJson(Json j) => HomeCourse(
        course: Course.fromJson(asMap(j['course'])),
        teacher: PersonBrief.maybe(j['teacher']),
        access: asString(j['access']),
        ownedLessons: asInt(j['owned_lessons']),
      );

  final Course course;
  final PersonBrief? teacher;

  /// full | enrolled | lessons
  final String access;
  final int ownedLessons;
}

class HomeLesson {
  HomeLesson({required this.courseId, required this.lessonId, required this.title});
  factory HomeLesson.fromJson(Json j) =>
      HomeLesson(courseId: asString(j['course_id']), lessonId: asString(j['lesson_id']), title: asString(j['title']));
  final String courseId;
  final String lessonId;
  final String title;
}

class HomeMeeting {
  HomeMeeting({
    required this.id,
    required this.title,
    required this.courseId,
    required this.courseTitle,
    required this.startsAt,
    required this.durationMin,
    required this.meetUrl,
    required this.price,
    required this.bought,
    required this.booking,
    required this.mode,
    required this.location,
    required this.teacherUsername,
  });

  factory HomeMeeting.fromJson(Json j) => HomeMeeting(
        id: asString(j['id']),
        title: asString(j['title']),
        courseId: asString(j['course_id']),
        courseTitle: asString(j['course_title']),
        startsAt: asDate(j['starts_at']),
        durationMin: asInt(j['duration_min']),
        meetUrl: asString(j['meet_url']),
        price: asInt(j['price']),
        bought: asBool(j['bought']),
        booking: asBool(j['booking']),
        mode: asString(j['mode']),
        location: asString(j['location']),
        teacherUsername: asString(j['teacher_username']),
      );

  final String id;
  final String title;
  final String courseId;
  final String courseTitle;
  final DateTime? startsAt;
  final int durationMin;
  final String meetUrl;
  final int price;
  final bool bought;
  final bool booking;
  final String mode;
  final String location;
  final String teacherUsername;

  bool isLive(DateTime now) =>
      startsAt != null && !now.isBefore(startsAt!) && now.isBefore(startsAt!.add(Duration(minutes: durationMin > 0 ? durationMin : 60)));
}

class HomeChat {
  HomeChat({
    required this.id,
    required this.kind,
    required this.courseId,
    required this.title,
    required this.teacher,
    required this.lastMessage,
    required this.lastMessageAt,
  });

  factory HomeChat.fromJson(Json j) => HomeChat(
        id: asString(j['id']),
        kind: asString(j['kind']),
        courseId: asString(j['course_id']),
        title: asString(j['title']),
        teacher: PersonBrief.maybe(j['teacher']),
        lastMessage: asString(j['last_message']),
        lastMessageAt: asDate(j['last_message_at']),
      );

  final String id;
  final String kind;
  final String courseId;
  final String title;
  final PersonBrief? teacher;
  final String lastMessage;
  final DateTime? lastMessageAt;
}

/// DueState (assignment.go:25) — товч.
class DueState {
  DueState({required this.at, required this.startAt, required this.late, required this.open, required this.closed, required this.notStarted});
  factory DueState.fromJson(Json j) => DueState(
        at: asDate(j['at']),
        startAt: asDate(j['start_at']),
        late: asBool(j['late']),
        open: asBool(j['open']),
        closed: asBool(j['closed']),
        notStarted: asBool(j['not_started']),
      );
  final DateTime? at;
  final DateTime? startAt;
  final bool late;
  final bool open;
  final bool closed;
  final bool notStarted;
}

class HomeTask {
  HomeTask({
    required this.courseId,
    required this.courseTitle,
    required this.lessonId,
    required this.title,
    required this.kind,
    required this.due,
    required this.status,
    required this.score,
    required this.maxScore,
  });

  factory HomeTask.fromJson(Json j) => HomeTask(
        courseId: asString(j['course_id']),
        courseTitle: asString(j['course_title']),
        lessonId: asString(j['lesson_id']),
        title: asString(j['title']),
        kind: asString(j['kind']),
        due: DueState.fromJson(asMap(j['due'])),
        status: asString(j['status']),
        score: j['score'] == null ? null : asDouble(j['score']),
        maxScore: j['max_score'] == null ? null : asDouble(j['max_score']),
      );

  final String courseId;
  final String courseTitle;
  final String lessonId;
  final String title;

  /// exam | assignment
  final String kind;
  final DueState due;

  /// open | submitted | graded | passed | failed | need_pay | closed
  final String status;
  final double? score;
  final double? maxScore;
}

class HomeTeacherPanel {
  HomeTeacherPanel({required this.courses, required this.published, required this.students, required this.profileViews});
  factory HomeTeacherPanel.fromJson(Json j) => HomeTeacherPanel(
        courses: asInt(j['courses']),
        published: asInt(j['published']),
        students: asInt(j['students']),
        profileViews: asInt(j['profile_views']),
      );
  final int courses;
  final int published;
  final int students;
  final int profileViews;
}

/// GET /api/me/home.
class Home {
  Home({
    required this.userJson,
    required this.courses,
    required this.lessons,
    required this.meetings,
    required this.chats,
    required this.tasks,
    required this.teacher,
  });

  factory Home.fromJson(Json j) => Home(
        userJson: asMapOrNull(j['user']),
        courses: asList(j['courses'], HomeCourse.fromJson),
        lessons: asList(j['lessons'], HomeLesson.fromJson),
        meetings: asList(j['meetings'], HomeMeeting.fromJson),
        chats: asList(j['chats'], HomeChat.fromJson),
        tasks: asList(j['tasks'], HomeTask.fromJson),
        teacher: j['teacher'] is Map ? HomeTeacherPanel.fromJson(asMap(j['teacher'])) : null,
      );

  final Json? userJson;
  final List<HomeCourse> courses;
  final List<HomeLesson> lessons;
  final List<HomeMeeting> meetings;
  final List<HomeChat> chats;
  final List<HomeTask> tasks;
  final HomeTeacherPanel? teacher;

  /// Багшийн хэсгийг харуулах эсэх (бүртгэл бүр "teacher" тул сургалттай эсэхээр).
  bool get teaches => (teacher?.courses ?? 0) > 0;
}

/// GET /api/me/reviews/due мөр.
class ReviewDue {
  ReviewDue({
    required this.courseId,
    required this.courseTitle,
    required this.lessonId,
    required this.lessonTitle,
    required this.stage,
    required this.viewedAt,
    required this.sentAt,
  });

  factory ReviewDue.fromJson(Json j) => ReviewDue(
        courseId: asString(j['course_id']),
        courseTitle: asString(j['course_title']),
        lessonId: asString(j['lesson_id']),
        lessonTitle: asString(j['lesson_title']),
        stage: asInt(j['stage']),
        viewedAt: asDate(j['viewed_at']),
        sentAt: asDate(j['sent_at']),
      );

  final String courseId;
  final String courseTitle;
  final String lessonId;
  final String lessonTitle;
  final int stage;
  final DateTime? viewedAt;
  final DateTime? sentAt;
}
