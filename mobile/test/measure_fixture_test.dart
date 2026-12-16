// Бодит серверийн JSON (internal/httpapi-ийн Memory store-оор үүсгэсэн журнал, my-measure хариу — test/fixtures/measure)
// дээр загвар ба харагдацыг шалгана: талбарын нэр, төрөл, null/байхгүй, массивын урт CONTRACT-тай таарах ёстой.
import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:surgalt_app/core/session.dart';
import 'package:surgalt_app/features/course/my_collab_card.dart';
import 'package:surgalt_app/features/teacher/teacher_screens.dart';
import 'package:surgalt_app/models/misc.dart';

import 'helpers.dart';

Map<String, dynamic> fx(String name) => jsonDecode(File('test/fixtures/measure/$name.json').readAsStringSync()) as Map<String, dynamic>;

const _ids = ['learn', 'collab', 'activity', 'attention', 'understanding', 'application', 'outcome', 'self_regulation', 'reflection', 'regularity', 'streak', 'days', 'integrity', 'violations'];

Future<Session> _session() async {
  final s = Session(store: MemoryKeyValueStore());
  await s.signIn(makeToken(exp: DateTime.now().add(const Duration(days: 7))), meJson());
  return s;
}

void main() {
  final uids = (fx('ids')['uids'] as List).cast<String>();
  final a = uids[0], b = uids[1], e = uids[4], f = uids[5];

  group('real journal JSON → model', () {
    test('configured journal: 14 defs in catalogue order, rows aligned, collab rows of 8, EX mark, warnings', () {
      final j = Journal.fromJson(fx('journal'));
      final m = j.metrics!;
      expect(m.defs.map((d) => d.id), _ids);
      expect(m.defs.where((d) => d.show).map((d) => d.id), ['learn', 'collab', 'activity', 'streak', 'days', 'integrity', 'violations']);
      expect(m.def('learn')!.count && m.def('collab')!.count, isTrue);
      expect(m.def('days')!.unit, 'days');
      expect(m.def('violations')!.kind, 'info');
      expect((m.loaded, m.wanted, m.partial), (true, true, false));
      expect(m.builtAt, isNotNull);
      expect(m.collabNote, '');
      for (final row in m.vals.values) {
        expect(row, hasLength(14));
      }
      expect(m.value(a, 'learn'), 54);
      expect(m.value(a, 'collab'), 58);
      expect(m.value(a, 'application'), isNull); // null — хоосон нүд
      expect(m.value(f, 'learn'), isNull);
      expect(m.value(f, 'collab'), 0);
      expect(m.collab[a]!.parts, [50, -1, 47, 83, 20]);
      expect((m.collab[a]!.confidence, m.collab[a]!.raters, m.collab[a]!.provisional), (68, 3, false));
      expect(m.collab[e]!.provisional, isTrue);
      expect(m.warnings.map((w) => w.code), ['learn_with_dims', 'learn_with_items', 'metric_weight_high']);
      expect(m.warnings.first.ids, ['learn', 'collab']);
      // «Ч» тэмдэгтэй хэмжүүр эрэмбэд хоосон, утга нь хэвээр.
      expect(j.mark(b, 'm:collab')!.excused, isTrue);
      expect(j.metricSortVal(b, 'collab'), isNull);
      expect(m.value(b, 'collab'), 49);
      // Тохиргоо: «Нэгдсэн хувь» солиход metrics (ба бусад) яг хэвээр — хуучин/шинэ сервертэй зөрөхгүй.
      final cfg = j.config!;
      final changed = cfg.withOutOf(70);
      expect(changed.raw['metrics'], cfg.raw['metrics']);
      expect({...changed.raw}..remove('out_of'), {...cfg.raw}..remove('out_of'));
    });

    test('not loaded (build still running), nothing to measure, no config', () {
      final u = Journal.fromJson(fx('journal_unloaded')).metrics!;
      expect((u.loaded, u.wanted, u.partial, u.builtAt), (false, true, true, null));
      expect(u.vals, isEmpty);
      expect(u.collab, isEmpty);
      expect(u.defs, hasLength(14));
      expect(u.warnings, hasLength(3)); // config.on — анхааруулга хэмжилтгүй ч ирнэ

      final na = Journal.fromJson(fx('journal_na')).metrics!;
      expect(na.def('collab')!.applicable, isFalse);
      expect(na.collabNote, msgCollabNothing);
      expect(na.collab.values.every((r) => r.parts.every((p) => p == -1)), isTrue);

      final d = Journal.fromJson(fx('journal_default'));
      expect(d.config, isNull);
      expect(d.metrics!.shown.map((x) => x.id), ['learn', 'collab']);
      expect(d.metrics!.warnings, isEmpty);
    });
  });

  group('real journal JSON → screen', () {
    Future<void> pump(WidgetTester tester, String name) async {
      final rec = Recorder((r) async => jsonResponse(fx(name)));
      final s = await _session();
      addTearDown(s.dispose);
      await tester.pumpWidget(wrapApp(const JournalScreen(courseId: 'c1'), api: apiWith(rec.client, token: s.token), session: s));
      await tester.pumpAndSettle();
    }

    testWidgets('metric columns, EX, provisional shown muted, escaped name, collab sheet', (tester) async {
      await pump(tester, 'journal');
      for (final h in ['СО', 'ХА', 'Ид', 'Дар', 'Өдөр', 'Шуд', 'Зөр']) {
        expect(find.text(h), findsOneWidget, reason: h);
      }
      expect(find.text('Анх'), findsNothing);
      expect(find.text('<img src=x onerror=alert(1)> Цэцэг'), findsWidgets); // текстээр
      expect(find.text('54'), findsOneWidget); // a: СО
      expect(find.text('58'), findsOneWidget); // a: ХА
      expect(find.text('Ч'), findsWidgets); // b: ХА «Ч»
      final p41 = tester.widget<Text>(find.text('41')); // e: урьдчилсан ХА — тоо харагдана, бүдэг
      expect(p41.style!.color, isNot(metricColor(41)));
      expect(find.byTooltip('Урьдчилсан (7 хоногоос бага): 41 — дүнд тооцохгүй'), findsOneWidget);
      await tester.tap(find.text('58'));
      await tester.pumpAndSettle();
      expect(find.text('58%'), findsOneWidget);
      expect(find.text('83 (3 үнэлэгч)'), findsOneWidget);
      expect(find.text('68% — Дунд'), findsOneWidget);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
    });

    testWidgets('not loaded: every metric cell «—» with a «computing» tip; nothing to measure: collab note', (tester) async {
      await pump(tester, 'journal_unloaded');
      expect(find.text('СО'), findsOneWidget);
      expect(find.text('54'), findsNothing);
      expect(find.byTooltip('Хэмжилт тооцоолж байна — хэдэн секундийн дараа дахин оролдоно уу'), findsWidgets);
      await tester.pumpWidget(const SizedBox());
      await pump(tester, 'journal_na');
      expect(find.byTooltip(msgCollabNothing), findsWidgets);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
    });
  });

  group('real my-measure JSON → student card', () {
    Future<void> card(WidgetTester tester, String name) async {
      await tester.pumpWidget(MaterialApp(home: Scaffold(body: SingleChildScrollView(child: MyCollabView(m: MyMeasure.fromJson(fx(name)))))));
      await tester.pumpAndSettle();
    }

    test('model', () {
      final en = MyMeasure.fromJson(fx('my_measure_enough'));
      expect((en.visible, en.score, en.level, en.levelLabel, en.confidence, en.provisional), (true, 60, 'growing', 'Хөгжиж буй', 'Дунд', false));
      expect(en.parts.map((p) => p.id), ['part', 'contrib', 'interact', 'peer', 'rater']);
      expect(en.parts.map((p) => p.band), [2, 0, 2, 4, 1]);
      expect(en.parts[3].score, 85); // өчигдрийн snapshot (5-д бүхэлчилсэн) — зөвшөөрөгдсөн
      expect(en.tips, hasLength(2));
      expect((en.dims.length, en.dimNames.length, en.dims[7], en.learnIndex), (8, 8, 60, 54));
      final few = MyMeasure.fromJson(fx('my_measure_few'));
      expect((few.parts[3].score, few.parts[3].note), (null, 'Хангалттай үнэлгээ хараахан цуглаагүй'));
      expect(MyMeasure.fromJson(fx('my_measure_provisional')).provisional, isTrue);
      final idle = MyMeasure.fromJson(fx('my_measure_idle'));
      expect((idle.score, idle.level, idle.learnIndex), (0, 'attention', -1));
      final na = MyMeasure.fromJson(fx('my_measure_na'));
      expect((na.applicable, na.score, na.note, na.visible), (false, null, msgCollabNothing, true));
      expect(na.parts, isEmpty);
    });

    testWidgets('renders each real response without private data', (tester) async {
      for (final name in ['my_measure_enough', 'my_measure_few', 'my_measure_provisional', 'my_measure_idle', 'my_measure_na']) {
        await card(tester, name);
        expect(find.text('Миний хамтын ажиллагаа'), findsOneWidget, reason: name);
        expect(find.textContaining('үнэлэгч'), findsNothing, reason: name); // үнэлэгчийн тоо хэзээ ч
        expect(find.textContaining('%'), findsNothing, reason: name); // найдвартай байдлын тоо биш, зөвхөн үг
        expect(tester.takeException(), isNull, reason: name);
      }
      await card(tester, 'my_measure_enough');
      expect(find.text('≈ 60'), findsOneWidget);
      expect(find.text('Найдвартай байдал: Дунд'), findsOneWidget);
      await card(tester, 'my_measure_few');
      expect(find.text('Хангалттай үнэлгээ хараахан цуглаагүй'), findsOneWidget);
      await card(tester, 'my_measure_provisional');
      expect(find.text('7 хоног хүрээгүй — урьдчилсан'), findsOneWidget);
      await card(tester, 'my_measure_na');
      expect(find.text(msgCollabNothing), findsOneWidget);
      expect(find.text('Суралцахуйн оноо: 69'), findsOneWidget);
      expect(find.textContaining('≈'), findsNothing);
    });
  });
}
