import 'package:flutter_test/flutter_test.dart';
import 'package:surgalt_app/core/json.dart';
import 'package:surgalt_app/models/course.dart';
import 'package:surgalt_app/models/home.dart';
import 'package:surgalt_app/models/lesson.dart';
import 'package:surgalt_app/models/misc.dart';
import 'package:surgalt_app/models/user.dart';

import 'helpers.dart';

Map<String, dynamic> courseJson({int price = 0, String cover = 't05'}) => {
      'id': 'c1',
      'teacher_id': 't1',
      'title': 'Алгебр 101',
      'description': 'Тэгшитгэл',
      'price': price,
      'published': true,
      'drip': true,
      'unlock_all_paid': false,
      'cover': cover,
      'camera': 'optional',
      'certificate': true,
      'locked': false,
      'max_warnings': 3,
      'block_hours': 0,
      'block_minutes': 0,
      'lesson_count': 2,
      'free_lesson_count': 1,
      'views': 100,
      'created_at': '2026-01-01T00:00:00Z',
      'updated_at': '2026-02-01T00:00:00Z',
    };

void main() {
  group('json helpers', () {
    test('tolerant scalar parsing', () {
      expect(asInt('12'), 12);
      expect(asInt(3.7), 3);
      expect(asInt(null, 5), 5);
      expect(asInt('x'), 0);
      expect(asBool('true'), isTrue);
      expect(asBool(1), isTrue);
      expect(asBool(null), isFalse);
      expect(asString(42), '42');
      expect(asString(null), '');
      expect(asDouble('1.5'), 1.5);
    });

    test('Go zero time is null', () {
      expect(asDate('0001-01-01T00:00:00Z'), isNull);
      expect(asDate(''), isNull);
      expect(asDate('2026-11-30T10:00:00Z')!.toUtc().hour, 10);
    });

    test('asList skips malformed rows', () {
      final l = asList([
        {'id': 'a'},
        'garbage',
        null,
        {'id': 'b'},
      ], (j) => asString(j['id']));
      expect(l, ['a', 'b']);
      expect(asList(null, (j) => 1), isEmpty);
    });
  });

  test('MeUser parses meView', () {
    final u = MeUser.fromJson(meJson(consent: true));
    expect(u.id, 'u1');
    expect(u.name, 'Бат');
    expect(u.consentNeeded, isTrue);
    expect(u.subjects, ['Математик']);
    expect(MeUser.fromJson({'username': 'x'}).name, 'x');
  });

  test('Home parses courses, chats, tasks, teacher panel', () {
    final h = Home.fromJson({
      'user': meJson(),
      'courses': [
        {
          'course': courseJson(),
          'teacher': {'id': 't1', 'username': 'dorj', 'display_name': 'Дорж', 'headline': '', 'avatar_url': ''},
          'access': 'enrolled',
          'owned_lessons': 0,
        },
      ],
      'lessons': [
        {'course_id': 'c2', 'lesson_id': 'l9', 'title': 'Ганц хичээл', 'paid_at': null},
      ],
      'pending': [],
      'meetings': [
        {'id': 'm1', 'title': 'Шууд', 'course_id': 'c1', 'course_title': 'Алгебр', 'starts_at': '2026-12-01T10:00:00Z', 'duration_min': 45},
      ],
      'teachers': [],
      'chats': [
        {'id': 'cv1', 'kind': 'group', 'course_id': 'c1', 'title': 'Алгебр бүлэг', 'teacher': null, 'last_message': 'сайн уу', 'last_message_at': '2026-11-30T01:00:00Z'},
      ],
      'teacher': {'insights': {}, 'courses': 2, 'published': 1, 'students': 30, 'profile_views': 7},
      'course_ranks': [],
      'tasks': [
        {
          'course_id': 'c1',
          'course_title': 'Алгебр',
          'lesson_id': 'l2',
          'title': 'Шалгалт 1',
          'kind': 'exam',
          'due': {'at': '2026-12-05T00:00:00Z', 'late': false, 'open': true},
          'status': 'open',
        },
      ],
    });
    expect(h.courses.single.course.title, 'Алгебр 101');
    expect(h.courses.single.teacher!.name, 'Дорж');
    expect(h.lessons.single.lessonId, 'l9');
    expect(h.meetings.single.durationMin, 45);
    expect(h.chats.single.kind, 'group');
    expect(h.chats.single.teacher, isNull);
    expect(h.tasks.single.due.at, isNotNull);
    expect(h.teaches, isTrue);
    expect(Home.fromJson({}).teaches, isFalse);
  });

  test('PublicCourse with sections and CourseAccess states', () {
    final pc = PublicCourse.fromJson({
      'course': courseJson(price: 15000),
      'teacher': {'id': 't1', 'username': 'dorj', 'display_name': 'Дорж', 'student_count': 4, 'course_count': 1, 'links': []},
      'lessons': [
        {'id': 'l1', 'title': 'Танилцуулга', 'is_free': true, 'price': 0, 'position': 1, 'unlock_after_h': 0, 'always_open': false, 'discussion': false},
        {'id': 'l2', 'title': 'Шалгалт', 'is_free': false, 'price': 3000, 'position': 2, 'section': 'Бүлэг 1', 'exam': {'time_min': 20}, 'discussion': true},
      ],
      'sections': [
        {
          'title': 'Бүлэг 1',
          'lessons': [
            {'id': 'l2', 'title': 'Шалгалт', 'price': 3000},
          ],
        },
      ],
      'grouped': true,
    });
    expect(pc.course.price, 15000);
    expect(pc.lessons[1].isExam, isTrue);
    expect(pc.groupedSections.single.title, 'Бүлэг 1');

    final a = CourseAccess.fromJson({
      'enrolled': true,
      'owner': false,
      'all': false,
      'lessons': ['l9'],
      'need_code': false,
      'states': {
        'l2': {'open': false, 'reason': 'complete', 'prev_title': 'Танилцуулга'},
      },
      'progress': {
        'l1': {'lesson_id': 'l1', 'viewed_at': '2026-11-01T00:00:00Z', 'completed_at': '2026-11-02T00:00:00Z', 'quiz': {'q1': true, 'watch_v1': true}},
      },
      'done': 1,
      'total': 2,
      'blocks': {},
      'max_warnings': 3,
    });
    expect(a.isDone('l1'), isTrue);
    expect(a.progress['l1']!.quiz['watch_v1'], isTrue);
    expect(lessonAccessKind(pc.lessons[0], a), LessonAccessKind.done);
    // l2 нь төлбөртэй (all=false, худалдаж аваагүй) → paid
    expect(lessonAccessKind(pc.lessons[1], a), LessonAccessKind.paid);
    final paidAll = CourseAccess.fromJson({'all': true, 'states': a.states.map((k, v) => MapEntry(k, {'open': false, 'reason': 'complete'}))});
    expect(lessonAccessKind(pc.lessons[1], paidAll), LessonAccessKind.drip);
    final blocked = CourseAccess.fromJson({
      'all': true,
      'blocks': {
        'l1': {'lesson_id': 'l1', 'at': '2026-11-30T00:00:00Z', 'reason': 'Таб', 'count': 4},
      },
    });
    expect(lessonAccessKind(pc.lessons[0], blocked), LessonAccessKind.blocked);
  });

  test('Lesson with blocks, quiz, parts and highlights', () {
    final l = Lesson.fromJson({
      'id': 'l1',
      'course_id': 'c1',
      'title': 'Тэгшитгэл',
      'content': '',
      'video_url': 'yt:MnIwZFpVa2g3cnA',
      'is_free': true,
      'active_min': 5,
      'discussion': true,
      'position': 1,
      'created_at': '2026-01-01T00:00:00Z',
      'blocks': [
        {'id': 'abcd', 'type': 'heading', 'text': 'Гарчиг'},
        {'id': 'txt1', 'type': 'text', 'text': '**тод**', 'html': '<p><b>тод</b></p>'},
        {
          'id': 'vid1',
          'type': 'video',
          'url': '/api/media/TICKET/video.webm',
          'parts': ['/api/media/T1/video.webm', '/api/media/T2/video.webm'],
        },
        {
          'id': 'qz01',
          'type': 'quiz',
          'quiz': {'kind': 'match', 'question': 'Холбо', 'left': ['a', 'b'], 'right': ['2', '1'], 'points': 2},
        },
        {
          'id': 'qz02',
          'type': 'quiz',
          'quiz': {'question': 'Хуучин', 'options': ['x', 'y'], 'multi': true},
        },
        {'id': 'f001', 'type': 'file', 'url': '/files/t1/private/a.pdf?exp=1&sig=2', 'name': 'a.pdf', 'size': 2048, 'download': true},
      ],
      '_highlights': {
        'highlights': [
          {'id': 'h1', 'b': 'txt1', 's': 0, 'e': 3, 'c': 'g', 't': 'тод', 'n': 'тэмдэглэл', 'q': 'Асуулт?', 'a': 'Хариу'},
          {'id': 'h2', 'b': 'vid1', 's': 0, 'e': 0, 'c': 'y', 't': 'мөч', 'k': 'time', 'sec': 63.5},
        ],
      },
    });
    expect(l.blocks, hasLength(6));
    expect(l.blocks[2].playlist, hasLength(2));
    expect(l.blocks[3].quiz!.kind, 'match');
    expect(l.blocks[4].quiz!.kind, 'multi'); // kind хоосон + multi
    expect(l.blocks[4].quiz!.nativeSupported, isTrue);
    expect(l.quizIds, ['qz01', 'qz02']);
    expect(l.highlights.first.isCard, isTrue);
    expect(l.highlights[1].kind, 'time');
    expect(l.highlights[1].sec, 63.5);
    expect(l.exam, isNull);
  });

  test('QuizResult and ActivityStart', () {
    final r = QuizResult.fromJson({'explain': 'Учир', 'correct': false, 'answer': [1], 'quiz_total': 3, 'quiz_correct': 2, 'mastered': false});
    expect(r.answer, [1]);
    expect(r.quizCorrect, 2);
    final s = ActivityStart.fromJson({
      'session_id': 's1',
      'watermark': {'name': 'Бат', 'id': 'abc123', 'ip': '1.2.3.4'},
      'policy': {'camera': 'optional', 'ping_sec': 300, 'ping_answer_sec': 30, 'idle_sec': 120, 'beat_sec': 15, 'active_min': 5, 'active_done_sec': 90, 'owner': false, 'max_warn': 4},
    });
    expect(s.sessionId, 's1');
    expect(s.maxWarn, 4);
    expect(s.activeDoneSec, 90);
    // Policy дутуу ирвэл анхдагч утга.
    final d = ActivityStart.fromJson({'session_id': 'x'});
    expect(d.beatSec, 15);
    expect(d.pingSec, 300);
    expect(d.maxWarn, 3);
  });

  test('Notifications, chat thread, search, notes, journal', () {
    final p = NotificationPage.fromJson({
      'items': [
        {
          'id': 'n1',
          'user_id': 'u1',
          'type': 'message',
          'title': '💬 Дорж танд хариу бичлээ',
          'body': 'сайн',
          'link': '/me#chat=cv1',
          'count': 1,
          'read': false,
          'created_at': '2026-11-30T00:00:00Z',
          'actor_id': 't1',
          'actor': {'id': 't1', 'username': 'dorj', 'display_name': 'Дорж', 'headline': '', 'avatar_url': ''},
        },
      ],
      'unread': 5,
      'more': true,
    });
    expect(p.unread, 5);
    expect(p.items.single.actor!.name, 'Дорж');

    final t = ChatThread.fromJson({
      'conversation': {'id': 'cv1', 'teacher_id': 't1', 'visitor_name': 'Алгебр бүлэг', 'kind': 'group', 'course_id': 'c1', 'last_message': '', 'created_at': '2026-11-30T00:00:00Z', 'last_message_at': '2026-11-30T00:00:00Z'},
      'messages': [
        {'id': 'm1', 'conversation_id': 'cv1', 'sender': 'visitor', 'sender_id': 'u1', 'sender_name': 'Бат', 'body': 'Сайн уу', 'created_at': '2026-11-30T00:00:00Z'},
        {'id': 'm2', 'conversation_id': 'cv1', 'sender': 'visitor', 'sender_id': 'u2', 'sender_name': 'Сараа', 'body': 'Сайн', 'created_at': '2026-11-30T00:01:00Z'},
        {'id': 'm3', 'conversation_id': 'cv1', 'sender': 'teacher', 'body': 'хуучин', 'created_at': '2026-11-30T00:01:00Z'},
      ],
      'me': 'visitor',
    });
    expect(t.messages[0].isMine(myUid: 'u1', myRole: 'visitor', convKind: 'group'), isTrue);
    expect(t.messages[1].isMine(myUid: 'u1', myRole: 'visitor', convKind: 'group'), isFalse);
    // sender_id-гүй хуучин мессеж: хувийн ярианд үүргээр
    expect(t.messages[2].isMine(myUid: 't1', myRole: 'teacher', convKind: ''), isTrue);
    expect(t.messages[2].isMine(myUid: 't1', myRole: 'teacher', convKind: 'group'), isFalse);

    final s = SearchResult.fromJson({
      'items': [
        {'course_id': 'c1', 'title': 'Алгебр', 'teacher': {'id': 't1', 'username': 'dorj', 'display_name': 'Дорж'}, 'price': 0, 'lessons': 3, 'free_lessons': 3, 'views': 9, 'tags': ['free'], 'match': 'Тэгшитгэл'},
      ],
      'total': 1,
      'page': 1,
      'pages': 1,
      'per_page': 30,
    });
    expect(s.items.single.teacher.name, 'Дорж');
    expect(s.items.single.match, 'Тэгшитгэл');

    final notes = asList([
      {
        'id': '0123456789abcdef01234567',
        'kind': 'lesson',
        'title': 'Тэгшитгэл',
        'sub': 'Алгебр',
        'url': '/c/c1#l=0123456789abcdef01234567',
        'updated_at': '2026-11-30T00:00:00Z',
        'notes': [
          {'id': 'h1', 'b': 'x', 's': 0, 'e': 1, 'c': 'y', 't': 'a', 'q': 'Q', 'a': 'A'},
          {'id': 'h2', 'b': 'x', 's': 0, 'e': 1, 'c': 'r', 't': 'b'},
        ],
      },
    ], NoteStory.fromJson);
    expect(notes.single.notes.where((n) => n.isCard), hasLength(1));

    final j = Journal.fromJson({
      'course': {'id': 'c1', 'title': 'Алгебр'},
      'lessons': [
        {'id': 'l1', 'title': 'Нэг', 'position': 1, 'kind': 'lesson'},
      ],
      'students': [
        {'user_id': 'u2', 'name': 'Сараа', 'account_name': 'saraa', 'alias': 'С. Сараа', 'enrolled': true, 'rank': {}, 'done': 1, 'avg': 87.5, 'active': 600},
      ],
      'cells': {
        'u2': {
          'l1': {'pts': 90, 'viewed': true, 'done': true, 'active': 300},
        },
      },
      'students_total': 1,
      'groups': [],
      'ungrouped': 1,
      'archived': 0,
    });
    expect(j.students.single.name, 'С. Сараа');
    expect(j.cells['u2']!['l1']!.done, isTrue);
    expect(j.cells['u2']!['l1']!.pts, 90);
  });

  test("exam shuffle settings and quiz level", () {
    final e = ExamInfo.fromJson({
      "time_min": 90,
      "attempts": 3,
      "pass_pct": 70,
      "shuffle": true,
      "shuffle_options": true,
      "pick": 30,
      "levels": ["medium", "hard"],
    });
    expect(e.shuffle, isTrue);
    expect(e.shuffleOptions, isTrue);
    expect(e.pick, 30);
    expect(e.levels, ["medium", "hard"]);
    final old = ExamInfo.fromJson({"time_min": 20});
    expect(old.shuffleOptions, isFalse);
    expect(old.levels, isEmpty);
    final q = Quiz.fromJson({"kind": "single", "question": "?", "options": ["a", "b"], "level": "hard"});
    expect(q.level, "hard");
    expect(q.levelName, "Хүнд");
    expect(Quiz.fromJson({"question": "?"}).levelName, "");
  });
}
