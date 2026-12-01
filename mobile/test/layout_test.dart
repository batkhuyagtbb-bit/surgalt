import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:material_ui/material_ui.dart';
import 'package:surgalt_app/core/session.dart';
import 'package:surgalt_app/features/cards/flash_cards_screen.dart';
import 'package:surgalt_app/features/course/course_screen.dart';
import 'package:surgalt_app/features/home/home_screen.dart';
import 'package:surgalt_app/features/lesson/lesson_screen.dart';
import 'package:surgalt_app/features/teacher/teacher_screens.dart';

import 'helpers.dart';
import 'models_test.dart' show courseJson;

/// API.md-ийн хэлбэртэй хариунууд (зам → JSON).
http.Response route(http.Request r) {
  final p = r.url.path;
  switch (p) {
    case '/api/me/home':
      return jsonResponse({
        'user': meJson(),
        'courses': [
          {
            'course': courseJson(),
            'teacher': {'id': 't1', 'username': 'dorj', 'display_name': 'Дорж Батболдын Ганбаатар', 'headline': '', 'avatar_url': ''},
            'access': 'lessons',
            'owned_lessons': 3,
          },
        ],
        'lessons': [],
        'meetings': [
          {'id': 'm1', 'title': 'Шууд хичээл: олон гишүүнт', 'course_id': 'c1', 'course_title': 'Алгебр 101', 'starts_at': DateTime.now().toUtc().toIso8601String(), 'duration_min': 60},
        ],
        'chats': [],
        'tasks': [
          {'course_id': 'c1', 'course_title': 'Алгебр 101 — бүтэн курс', 'lesson_id': 'l2', 'title': 'Бие даалт: квадрат тэгшитгэлийн бодлогууд', 'kind': 'assignment', 'due': {'at': '2026-12-05T00:00:00Z'}, 'status': 'need_pay'},
        ],
        'teacher': {'courses': 2, 'published': 1, 'students': 1234, 'profile_views': 98765},
      });
    case '/api/me/reviews/due':
      return jsonResponse({
        'items': [
          {'course_id': 'c1', 'course_title': 'Алгебр 101', 'lesson_id': 'l1', 'lesson_title': 'Квадрат тэгшитгэлийн томьёо ба дискриминант', 'stage': 7, 'viewed_at': '2026-11-20T00:00:00Z', 'sent_at': '2026-11-27T00:00:00Z', 'url': '/c/c1#l=l1'},
        ],
      });
    case '/api/courses/c1':
      return jsonResponse({
        'course': courseJson(price: 25000),
        'teacher': {'id': 't1', 'username': 'dorj', 'display_name': 'Дорж', 'headline': 'Математикийн ахлах багш, 20 жилийн туршлагатай', 'links': []},
        'lessons': [
          {'id': 'l1', 'title': 'Танилцуулга ба хичээлийн хөтөлбөр', 'is_free': true, 'price': 0, 'position': 1, 'active_min': 5},
          {'id': 'l2', 'title': 'Квадрат тэгшитгэл', 'is_free': false, 'price': 3000, 'position': 2, 'section': 'Бүлэг 1'},
          {'id': 'l3', 'title': 'Шалгалт', 'is_free': false, 'price': 0, 'position': 3, 'section': 'Бүлэг 1', 'exam': {'time_min': 20}},
        ],
        'sections': [],
        'grouped': false,
      });
    case '/api/courses/c1/access':
      return jsonResponse({
        'enrolled': true,
        'all': false,
        'lessons': [],
        'states': {
          'l3': {'open': false, 'reason': 'timer', 'unlock_at': '2026-12-10T10:00:00Z', 'prev_title': 'Квадрат тэгшитгэл'},
        },
        'progress': {
          'l1': {'lesson_id': 'l1', 'viewed_at': '2026-11-20T00:00:00Z', 'quiz': {'qz01': true}},
        },
        'done': 0,
        'total': 3,
        'blocks': {},
        'max_warnings': 3,
      });
    case '/api/courses/c1/lessons/l1':
      return jsonResponse({
        'id': 'l1',
        'course_id': 'c1',
        'title': 'Танилцуулга ба хичээлийн хөтөлбөр',
        'content': '',
        'video_url': '',
        'is_free': true,
        'active_min': 5,
        'discussion': true,
        'section': 'Эхлэл',
        'blocks': [
          {'id': 'hd01', 'type': 'heading', 'text': 'Квадрат тэгшитгэлийг бодох арга'},
          {'id': 'tx01', 'type': 'text', 'html': '<p>Энэ хичээлээр <b>дискриминант</b> болон <mark>Виетийн теорем</mark>-ийг үзнэ.</p><ul><li>нэг</li></ul>'},
          {'id': 'qz01', 'type': 'quiz', 'quiz': {'kind': 'match', 'question': 'Холбоно уу', 'left': ['Дискриминант', 'Виет'], 'right': ['x1+x2=-b/a', 'b²-4ac']}},
          {'id': 'fi01', 'type': 'file', 'url': '/api/media/T/doc.pdf', 'name': 'Лекцийн_тэмдэглэл_бүлэг1_маш_урт_нэр.pdf', 'size': 3145728},
        ],
        '_highlights': {
          'highlights': [
            {'id': 'h1', 'b': 'tx01', 's': 0, 'e': 4, 'c': 'g', 't': 'дискриминант', 'n': 'Чухал', 'q': 'D = ?', 'a': 'b²-4ac'},
          ],
        },
      });
    case '/api/activity/start':
      return jsonResponse({
        'session_id': 's1',
        'watermark': {'name': 'Бат', 'id': 'abc123', 'ip': '1.2.3.4'},
        'policy': {'camera': 'optional', 'beat_sec': 15, 'ping_sec': 300, 'idle_sec': 120, 'active_min': 5, 'active_done_sec': 60, 'owner': false, 'max_warn': 3},
      });
    case '/api/activity/beat':
      return jsonResponse({'ok': true, 'active_done_sec': 75});
    case '/api/me/notes':
      return jsonResponse({
        'stories': [
          {
            'id': 'a' * 24,
            'kind': 'lesson',
            'title': 'Квадрат тэгшитгэл',
            'url': '/c/c1#l=${'a' * 24}',
            'notes': [
              {'id': 'h1', 'b': 'x', 's': 0, 'e': 1, 'c': 'y', 't': 'дискриминант', 'q': 'Дискриминантын томьёо юу вэ?', 'a': 'D = b² − 4ac'},
            ],
          },
        ],
      });
    case '/api/me/courses/c1/journal':
      return jsonResponse({
        'course': {'id': 'c1', 'title': 'Алгебр'},
        'lessons': [
          for (var i = 1; i <= 12; i++) {'id': 'l$i', 'title': 'Хичээл $i', 'position': i, 'kind': 'lesson'},
        ],
        'students': [
          {'user_id': 'u2', 'name': 'Сараа Баттулгын Оюунчимэг', 'done': 3, 'avg': 81.25, 'active': 4000},
        ],
        'cells': {
          'u2': {
            'l1': {'pts': 90, 'viewed': true, 'done': true},
            'l2': {'disq': true},
          },
        },
        'students_total': 1,
      });
    default:
      return http.Response('', 204);
  }
}

Future<void> phone(WidgetTester tester) async {
  tester.view.physicalSize = const Size(360 * 3, 640 * 3);
  tester.view.devicePixelRatio = 3;
  tester.platformDispatcher.textScaleFactorTestValue = 1.6;
  addTearDown(() {
    tester.view.resetPhysicalSize();
    tester.view.resetDevicePixelRatio();
    tester.platformDispatcher.clearTextScaleFactorTestValue();
  });
}

void main() {
  late Recorder rec;
  setUp(() => rec = Recorder((r) async => route(r)));

  Future<Session> session() async {
    final s = Session(store: MemoryKeyValueStore());
    await s.signIn(makeToken(exp: DateTime.now().add(const Duration(days: 7))), meJson());
    return s;
  }

  testWidgets('home on a 360dp phone with large text', (tester) async {
    await phone(tester);
    final s = await session();
    await tester.pumpWidget(wrapApp(const HomeScreen(), api: apiWith(rec.client, token: s.token), session: s));
    await tester.pumpAndSettle();
    expect(find.text('Давтах цаг боллоо!'), findsOneWidget);
    expect(find.text('▶ Давтах'), findsOneWidget);
    await tester.scrollUntilVisible(find.text('Багшийн самбар'), 300);
    expect(find.text('Багшийн самбар'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
    s.dispose();
  });

  testWidgets('course page lists lessons with lock/drip states', (tester) async {
    await phone(tester);
    final s = await session();
    await tester.pumpWidget(wrapApp(const CourseScreen(courseId: 'c1'), api: apiWith(rec.client, token: s.token), session: s));
    await tester.pumpAndSettle();
    expect(find.textContaining('Худалдаж авах'), findsOneWidget);
    await tester.scrollUntilVisible(find.textContaining('3. Шалгалт'), 300);
    expect(find.textContaining('нээгдэнэ'), findsWidgets);
    await tester.pumpWidget(const SizedBox());
    s.dispose();
  });

  testWidgets('lesson viewer renders blocks, active meter, notes; ends session on leave', (tester) async {
    await phone(tester);
    final s = await session();
    await tester.pumpWidget(wrapApp(const LessonScreen(courseId: 'c1', lessonId: 'l1'), api: apiWith(rec.client, token: s.token), session: s));
    await tester.pumpAndSettle();
    expect(find.text('Квадрат тэгшитгэлийг бодох арга'), findsOneWidget);
    expect(rec.requests.any((r) => r.url.path == '/api/activity/start'), isTrue);
    expect(find.textContaining('Анхаарлын горим'), findsOneWidget);
    await tester.scrollUntilVisible(find.textContaining('Идэвхтэй суралцсан: 1/5 мин'), 300);
    expect(find.textContaining('5 мин идэвхтэй үзсний дараа'), findsOneWidget);
    await tester.scrollUntilVisible(find.textContaining('Миний тэмдэглэл'), 300);
    expect(find.text('🃏 D = ?'), findsOneWidget);
    await tester.pumpWidget(const SizedBox()); // гарах → end:"closed"
    await tester.pump();
    final beats = rec.requests.where((r) => r.url.path == '/api/activity/beat').toList();
    expect(beats.last.body, contains('"end":"closed"'));
    s.dispose();
  });

  testWidgets('flash cards flip and grade', (tester) async {
    await phone(tester);
    final s = await session();
    await tester.pumpWidget(wrapApp(const FlashCardsScreen(), api: apiWith(rec.client, token: s.token), session: s));
    await tester.pumpAndSettle();
    expect(find.text('Дискриминантын томьёо юу вэ?'), findsOneWidget);
    await tester.tap(find.text('Хариуг харах'));
    await tester.pumpAndSettle();
    expect(find.text('D = b² − 4ac'), findsOneWidget);
    await tester.tap(find.text('😊 Санасан'));
    await tester.pumpAndSettle();
    expect(find.text('Сайн ажиллалаа!'), findsOneWidget);
    final sv = rec.requests.where((r) => r.url.path == '/api/me/story-view').single;
    expect(sv.body, contains('"known":1'));
    await tester.pumpWidget(const SizedBox());
    s.dispose();
  });

  testWidgets('journal table scrolls horizontally', (tester) async {
    await phone(tester);
    final s = await session();
    await tester.pumpWidget(wrapApp(const JournalScreen(courseId: 'c1'), api: apiWith(rec.client, token: s.token), session: s));
    await tester.pumpAndSettle();
    expect(find.text('Сараа Баттулгын Оюунчимэг'), findsOneWidget);
    expect(find.text('90'), findsOneWidget);
    expect(find.text('⛔'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
    s.dispose();
  });
}
