import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:material_ui/material_ui.dart';
import 'package:surgalt_app/features/auth/auth_screens.dart';
import 'package:surgalt_app/features/cards/flash_cards_screen.dart';
import 'package:surgalt_app/features/chat/chat_screens.dart';
import 'package:surgalt_app/features/course/lesson_state_text.dart';
import 'package:surgalt_app/features/home/home_screen.dart';
import 'package:surgalt_app/features/lesson/blocks.dart';
import 'package:surgalt_app/features/lesson/lesson_scope.dart';
import 'package:surgalt_app/models/course.dart';
import 'package:surgalt_app/models/home.dart';
import 'package:surgalt_app/models/lesson.dart';
import 'package:surgalt_app/models/misc.dart';

import 'helpers.dart';

Widget scoped(Widget child, {Map<String, bool> quiz = const {}, void Function(String, bool, bool)? onQuiz}) => LessonScope(
      courseId: 'c1',
      lessonId: 'l1',
      owner: false,
      quizProgress: quiz,
      media: LessonMediaHub(),
      onQuizResult: onQuiz ?? (_, _, _) {},
      child: SingleChildScrollView(padding: const EdgeInsets.all(16), child: child),
    );

Block block(Map<String, dynamic> j) => Block.fromJson(j);

void main() {
  group('block rendering', () {
    testWidgets('heading, html text, markdown text', (tester) async {
      await tester.pumpWidget(wrapApp(scoped(Column(children: [
        BlockView(block: block({'id': 'h1', 'type': 'heading', 'text': 'Тэгшитгэл'})),
        BlockView(block: block({'id': 't1', 'type': 'text', 'text': 'x', 'html': '<p>Энгийн <b>тод</b> текст</p>'})),
        BlockView(block: block({'id': 't2', 'type': 'text', 'text': '- нэгдүгээр\n- хоёрдугаар'})),
      ]))));
      await tester.pumpAndSettle();
      expect(find.text('Тэгшитгэл'), findsOneWidget);
      expect(find.textContaining('Энгийн', findRichText: true), findsOneWidget);
      expect(find.textContaining('нэгдүгээр', findRichText: true), findsOneWidget);
    });

    testWidgets('file, cloud, image-quiz and video blocks render without platform views', (tester) async {
      await tester.pumpWidget(wrapApp(scoped(Column(children: [
        BlockView(block: block({'id': 'f1', 'type': 'file', 'url': '/files/t1/private/a.pdf?exp=1&sig=2', 'name': 'Лекц.pdf', 'size': 2048, 'download': true})),
        BlockView(block: block({'id': 'c1', 'type': 'cloud', 'text': 'Нэг үгээр'})),
        BlockView(block: block({'id': 'q1', 'type': 'quiz', 'quiz': {'kind': 'image', 'question': 'Хаана?'}})),
        BlockView(block: block({'id': 'v1', 'type': 'video', 'url': '/api/media/T/video.webm', 'text': 'Тайлбар'})),
        BlockView(block: block({'id': 'a1', 'type': 'audio', 'url': '/api/media/T/audio.mp3'})),
      ]))));
      await tester.pump();
      expect(find.text('Лекц.pdf'), findsOneWidget);
      expect(find.text('Файл татах'), findsOneWidget);
      expect(find.text('Үзэх'), findsOneWidget);
      expect(find.text('Үүлэн үг'), findsOneWidget);
      expect(find.text('Энэ төрлийн асуултад вэбээр хариулна.'), findsOneWidget);
      expect(find.byTooltip('Видео тоглуулах'), findsOneWidget);
      expect(find.text('Тайлбар'), findsOneWidget);
      expect(find.byTooltip('Тоглуулах'), findsOneWidget); // аудио
    });

    testWidgets('single-choice quiz submits and reveals result', (tester) async {
      final rec = Recorder((r) async => jsonResponse(
          {'explain': 'Учир нь 2+2=4', 'correct': false, 'answer': [1], 'quiz_total': 2, 'quiz_correct': 1, 'mastered': false}));
      String? reported;
      await tester.pumpWidget(wrapApp(
        scoped(
          BlockView(block: block({'id': 'qz01', 'type': 'quiz', 'quiz': {'kind': 'single', 'question': '2+2=?', 'options': ['3', '4']}})),
          quiz: {'qz01': false},
          onQuiz: (bid, ok, m) => reported = '$bid:$ok',
        ),
        api: apiWith(rec.client, token: 't'),
      ));
      expect(find.text('Өмнөх хариулт буруу — дахин оролдоорой'), findsOneWidget);
      await tester.tap(find.text('Шалгах'));
      await tester.pump();
      expect(find.text('Хариултаа сонгоно уу'), findsOneWidget); // хоосон
      await tester.tap(find.text('3'));
      await tester.pump();
      await tester.tap(find.text('Шалгах'));
      await tester.pumpAndSettle();
      expect(jsonDecode(rec.requests.single.body)['answer'], [0]);
      expect(rec.requests.single.url.path, '/api/courses/c1/lessons/l1/quiz/qz01');
      expect(find.textContaining('Энэ удаад буруу'), findsOneWidget);
      expect(find.textContaining('Асуулт 1/2'), findsOneWidget);
      expect(find.text('💡 Учир нь 2+2=4'), findsOneWidget);
      expect(find.text('Дахин оролдох'), findsOneWidget);
      expect(reported, 'qz01:false');
    });
  });

  testWidgets('login screen validates and shows server error', (tester) async {
    final rec = Recorder((_) async => jsonResponse({'error': 'имэйл эсвэл нууц үг буруу байна'}, 401));
    await tester.pumpWidget(wrapApp(const LoginScreen(), api: apiWith(rec.client)));
    await tester.tap(find.widgetWithText(FilledButton, 'Нэвтрэх'));
    await tester.pump();
    expect(find.text('Имэйлээ бичнэ үү'), findsOneWidget);
    await tester.enterText(find.widgetWithText(TextFormField, 'Имэйл'), 'bat@example.mn');
    await tester.enterText(find.widgetWithText(TextFormField, 'Нууц үг'), 'wrong');
    await tester.tap(find.widgetWithText(FilledButton, 'Нэвтрэх'));
    await tester.pumpAndSettle();
    expect(find.text('Имэйл эсвэл нууц үг буруу байна'), findsOneWidget);
    expect(rec.requests, hasLength(1));
  });

  testWidgets('register requires accepting terms', (tester) async {
    final rec = Recorder((_) async => http.Response('', 500));
    await tester.pumpWidget(wrapApp(const RegisterScreen(), api: apiWith(rec.client)));
    await tester.enterText(find.widgetWithText(TextFormField, 'Имэйл'), 'a@b.mn');
    await tester.enterText(find.widgetWithText(TextFormField, 'Нууц үг'), '123456');
    await tester.enterText(find.widgetWithText(TextFormField, 'Нууц үг давтах'), '123456');
    await tester.ensureVisible(find.widgetWithText(FilledButton, 'Бүртгүүлэх'));
    await tester.tap(find.widgetWithText(FilledButton, 'Бүртгүүлэх'));
    await tester.pump();
    expect(find.textContaining('зөвшөөрнө үү'), findsOneWidget);
    expect(rec.requests, isEmpty);
  });

  test('flash card story-view body: graded lessons first, 24-hex only, capped', () {
    NoteStory story(String id) => NoteStory.fromJson({'id': id, 'kind': 'lesson', 'title': id, 'notes': []});
    final hl = Highlight.fromJson({'id': 'h', 'q': 'Q', 'a': 'A'});
    final a = 'a' * 24, b = 'b' * 24;
    final deck = [
      FlashCard(note: hl, story: story(a)),
      FlashCard(note: hl, story: story(b)),
      FlashCard(note: hl, story: NoteStory.fromJson({'id': 'book1', 'kind': 'book', 'title': 'Ном', 'notes': []})),
      FlashCard(note: hl, story: story(a)),
    ];
    final r = storyViewBody(deck: deck, reached: 3, graded: {1: true, 3: false, 2: true})!;
    expect(r.lessons, [b, a]); // үнэлсэн карт: b (1), a (3); ном алгасна
    expect(r.cards[b], (seen: 1, known: 1));
    expect(r.cards[a], (seen: 1, known: 0));
    expect(r.slides, 4);
    expect(r.total, 4);
    expect(storyViewBody(deck: const [], reached: 0, graded: const {}), isNull);
  });

  test('review stage, drip text, chat merge', () {
    expect(reviewStageIndex(1), 0);
    expect(reviewStageIndex(7), 2);
    expect(reviewStageIndex(20), 3);
    expect(reviewStageIndex(30), 4);
    final x = ReviewDue.fromJson({'stage': 3, 'viewed_at': DateTime.now().subtract(const Duration(days: 3)).toUtc().toIso8601String()});
    expect(reviewAgo(x), '3 хоногийн өмнө үзсэн');
    expect(dripReasonText(LessonState.fromJson({'open': false, 'reason': 'complete', 'prev_title': 'Нэг'})), contains('«Нэг»'));
    expect(dripShortText(LessonState.fromJson({'open': false, 'reason': 'manual'})), '🔐 Багш нээж өгнө');
    final merged = mergeChats([
      ChatSummary(id: 'a', title: 'A', kind: '', courseId: '', avatarUrl: 'x', lastMessage: '', lastMessageAt: DateTime(2026, 1, 1), asTeacher: false),
      ChatSummary(id: 'b', title: 'B', kind: 'group', courseId: 'c', avatarUrl: '', lastMessage: '', lastMessageAt: DateTime(2026, 3, 1), asTeacher: false),
    ], [
      ChatSummary(id: 'a', title: 'A2', kind: '', courseId: '', avatarUrl: '', lastMessage: '', lastMessageAt: DateTime(2026, 2, 1), asTeacher: true),
    ]);
    expect(merged.map((c) => c.id), ['b', 'a']);
    expect(merged.last.asTeacher, isTrue);
  });
}
