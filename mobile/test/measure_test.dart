import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:material_ui/material_ui.dart';
import 'package:surgalt_app/core/session.dart';
import 'package:surgalt_app/features/course/course_screen.dart';
import 'package:surgalt_app/features/course/my_collab_card.dart';
import 'package:surgalt_app/features/teacher/teacher_screens.dart';
import 'package:surgalt_app/models/misc.dart';

import 'helpers.dart';
import 'journal_test.dart' show configJson, journalJson;
import 'layout_test.dart' show route;

const _u1 = 'u1s', _u2 = 'u2s';

/// CONTRACT §1 — каталог (14, дарааллаараа); [shown] — багшийн харуулахаар сонгосон id.
List<Map<String, dynamic>> metricDefs({Set<String> shown = const {'learn', 'collab'}, bool collabApplicable = true}) {
  const cat = [
    ('learn', 'Суралцахуйн оноо', 'СО', 'score', 'pct'),
    ('collab', 'Хамтын ажиллагаа', 'ХА', 'score', 'pct'),
    ('activity', 'Идэвх', 'Ид', 'score', 'pct'),
    ('attention', 'Анхаарал', 'Анх', 'score', 'pct'),
    ('understanding', 'Ойлголт', 'Ойл', 'score', 'pct'),
    ('application', 'Хэрэглээ', 'Хэр', 'score', 'pct'),
    ('outcome', 'Үр дүн', 'ҮД', 'score', 'pct'),
    ('self_regulation', 'Өөрийн зохицуулалт', 'ӨЗ', 'score', 'pct'),
    ('reflection', 'Эргэцүүлэл', 'Эрг', 'score', 'pct'),
    ('regularity', 'Тогтмол байдал', 'Тог', 'info', 'pct'),
    ('streak', 'Дараалсан өдөр', 'Дар', 'info', 'days'),
    ('days', 'Суралцсан өдөр', 'Өдөр', 'info', 'days'),
    ('integrity', 'Шударга байдал', 'Шуд', 'info', 'pct'),
    ('violations', 'Зөрчил', 'Зөр', 'info', 'count'),
  ];
  return [
    for (final (id, title, short, kind, unit) in cat)
      {
        'id': id,
        'title': title,
        'short': short,
        'kind': kind,
        'unit': unit,
        'hint': id == 'learn' ? '8 хэмжүүрээс өгөгдөлтэй хэмжүүрүүдийн дундаж' : '',
        'show': shown.contains(id),
        'count': false,
        'cat': id == 'collab' ? 'collab' : 'learn',
        'applicable': id != 'collab' || collabApplicable,
      },
  ];
}

/// Журналын `metrics`: Болд — ХА 44 (найзын үнэлгээ 80, 4 үнэлэгч), Өлзий — ХА 80 урьдчилсан.
Map<String, dynamic> metricsJson({Set<String> shown = const {'learn', 'collab', 'integrity'}, bool loaded = true}) => {
      'defs': metricDefs(shown: shown),
      'vals': loaded
          ? {
              _u1: [72, 44, 88, 61, 79, null, 75, 66, 50, 60, 3, 14, 100, 2],
              _u2: [35, 80, 20, 30, 40, 10, 50, 30, 0, 10, 0, 2, null, 0],
            }
          : <String, dynamic>{},
      'collab': loaded
          ? {
              _u1: [50, -1, 38, 80, -1, 29, 4, 0],
              _u2: [80, 70, 90, -1, -1, 25, 0, 1],
            }
          : <String, dynamic>{},
      'loaded': loaded,
      'wanted': true,
      'partial': !loaded,
      'built_at': loaded ? '2026-12-16T04:10:00Z' : null,
      'warnings': [],
    };

/// CONTRACT §7 — найзуудын үнэлгээ цуглаагүй карт. Сервер алдаагаар илүү талбар (үнэлэгчийн тоо, тэмдэглэгээ, хэсгийн
/// нарийн оноо) илгээсэн ч апп харуулах ёсгүй — тэдгээрийг энд зориуд нэмсэн.
Map<String, dynamic> myMeasureJson({bool applicable = true}) => applicable
    ? {
        'collab': {
          'v': 1,
          'applicable': true,
          'score': 45,
          'level': 'growing',
          'level_label': 'Хөгжиж буй',
          'confidence': 'Урьдчилсан',
          'provisional': false,
          'raters': 7,
          'flags': ['mutual_high'],
          'parts': [
            {'id': 'part', 'title': 'Оролцоо', 'band': 2, 'score': 63},
            {'id': 'contrib', 'title': 'Хувь нэмэр', 'band': 0},
            {'id': 'interact', 'title': 'Харилцаа ба харилцан дэмжлэг', 'band': 1},
            {'id': 'peer', 'title': 'Найзуудын үнэлгээ', 'band': 0, 'score': null, 'note': 'Хангалттай үнэлгээ хараахан цуглаагүй'},
            {'id': 'rater', 'title': 'Үнэлэгчийн хариуцлага', 'band': 0},
          ],
          'tips': [
            {'id': 'interact', 'text': 'Ангийнхаа асуултад хариулж, санаагаа бүлэг чат, хэлэлцүүлэгт хуваалцаарай.'},
            {'id': 'part', 'text': 'Багийн самбарын хичээлд тогтмол орж, идэвхтэй ажиллаарай.'},
            {'id': 'peer', 'text': 'Хамтарч ажилласан найзууд тань таныг үнэлэх тусам оноо тань бодитой болно.'},
          ],
        },
        'dims': [62, 70, 100, -1, 100, 55, 40, 45],
        'dim_names': ['activity', 'attention', 'understanding', 'application', 'outcome', 'self_regulation', 'reflection', 'collaboration'],
        'learn_index': 67,
        'built_at': '2026-12-16T04:10:00Z',
      }
    : {
        'collab': {
          'v': 1,
          'applicable': false,
          'score': null,
          'level': 'none',
          'level_label': 'Өгөгдөл хангалтгүй',
          'confidence': 'Урьдчилсан',
          'provisional': false,
          'parts': [],
          'tips': [],
          'note': 'Энэ сургалтад хамтын ажиллагааг хэмжих үйл ажиллагаа алга',
        },
        'dims': [62, 70, 100, -1, 100, 55, 40, -1],
        'dim_names': ['activity', 'attention', 'understanding', 'application', 'outcome', 'self_regulation', 'reflection', 'collaboration'],
        'learn_index': 71,
        'built_at': '2026-12-16T04:10:00Z',
      };

Future<Session> _session() async {
  final s = Session(store: MemoryKeyValueStore());
  await s.signIn(makeToken(exp: DateTime.now().add(const Duration(days: 7))), meJson());
  return s;
}

void main() {
  group('journal metrics model', () {
    test('parses metrics: shown defs, aligned values, collab breakdown, sort values', () {
      final j = Journal.fromJson({
        ...journalJson(),
        'metrics': metricsJson(),
        'marks': {
          _u1: {'m:learn': {'m': 'EX', 'ver': 3}},
        },
      });
      final m = j.metrics!;
      expect(m.defs, hasLength(14));
      expect(m.shown.map((d) => d.id), ['learn', 'collab', 'integrity']);
      expect(m.shown.map((d) => d.head), ['СО', 'ХА', 'Шуд']);
      expect((m.loaded, m.wanted, m.partial), (true, true, false));
      expect(m.builtAt, isNotNull);
      expect(m.value(_u1, 'collab'), 44);
      expect(m.value(_u1, 'application'), isNull);
      expect(m.value(_u2, 'integrity'), isNull);
      expect(m.value('nobody', 'learn'), isNull); // мөргүй суралцагч → бүх нүд «—»
      expect(m.value(_u1, 'unknown'), isNull);
      expect(m.def('streak')!.unit, 'days');
      expect(m.def('violations')!.isScore, isFalse);

      final c1 = m.collab[_u1]!;
      expect(c1.parts, [50, -1, 38, 80, -1]);
      expect((c1.confidence, c1.raters, c1.provisional), (29, 4, false));
      expect(m.collab[_u2]!.provisional, isTrue);
      // SPEC-ийн 7 элементтэй хуучин хувилбар ч задарна (урьдчилсан биш гэж үзнэ); 5-аас богино бол алгасна.
      expect(JournalCollabRow.maybe([71, 75, 85, 80, 88, 86, 4])!.provisional, isFalse);
      expect(JournalCollabRow.maybe([1, 2]), isNull);
      expect(JournalCollabRow.maybe('x'), isNull);

      // «Ч» тэмдэгтэй нүд эрэмбэ/шүүлтэд хоосон, тоо нь харин хэвээр.
      expect(j.metricSortVal(_u1, 'learn'), isNull);
      expect(m.value(_u1, 'learn'), 72);
      expect(j.metricSortVal(_u2, 'learn'), 35);
    });

    test('old server (no metrics) and a measurement that is still building', () {
      expect(Journal.fromJson(journalJson()).metrics, isNull);
      expect(Journal.fromJson({...journalJson(), 'metrics': null}).metrics, isNull);
      expect(Journal.fromJson({...journalJson(), 'metrics': 'x'}).metrics, isNull);
      final building = Journal.fromJson({...journalJson(), 'metrics': metricsJson(loaded: false), 'partial': true});
      expect(building.partial, isTrue);
      expect(building.metrics!.loaded, isFalse);
      expect(building.metrics!.value(_u1, 'learn'), isNull);
      expect(building.metrics!.shown, hasLength(3));
      // Талбаргүй хоосон объект ч унахгүй.
      final empty = JournalMetrics.fromJson({});
      expect(empty.defs, isEmpty);
      expect(empty.shown, isEmpty);
      expect(empty.loaded, isFalse);
    });

    test('config round-trip keeps the metrics list untouched', () async {
      final metrics = [
        {'id': 'learn', 'show': true, 'count': false},
        {'id': 'collab', 'show': true, 'count': true, 'cat': 'collab'},
        {'id': 'integrity', 'show': true, 'count': false},
      ];
      final cfg = JournalConfig.maybe({...configJson(), 'metrics': metrics, 'ver': 9})!;
      expect(cfg.raw.containsKey('ver'), isFalse);
      expect(cfg.withOutOf(55).raw['metrics'], metrics);
      expect(cfg.withOn(false).raw['metrics'], metrics);
      // Анхдагч тохиргоонд `metrics` түлхүүр байхгүй → сервер хадгалсан жагсаалтаа үлдээнэ (CONTRACT §3).
      expect(JournalConfig.defaults(70).raw.containsKey('metrics'), isFalse);

      // PUT-ийн бие: `metrics` яг хэвээрээ буцаж очно.
      Map<String, dynamic>? sent;
      final rec = Recorder((r) async {
        sent = jsonDecode(r.body) as Map<String, dynamic>;
        return jsonResponse({'config': sent!['config'], 'ver': 10});
      });
      final saved = await apiWith(rec.client, token: 't').changeJournalConfig('c1', cfg, 9, (cur) => cur!.withOutOf(80));
      expect(sent!['ver'], 9);
      expect((sent!['config'] as Map)['metrics'], metrics);
      expect((sent!['config'] as Map)['out_of'], 80);
      expect(saved!.config!.raw['metrics'], metrics);
      expect(saved.ver, 10);
    });
  });

  group('journal metric columns', () {
    testWidgets('shown metrics as read-only columns; «—» for missing, provisional shown muted; collab and learn sheets', (tester) async {
      final rec = Recorder((r) async => jsonResponse({...journalJson(), 'metrics': metricsJson()}));
      final s = await _session();
      await tester.pumpWidget(wrapApp(const JournalScreen(courseId: 'c1'), api: apiWith(rec.client, token: s.token), session: s));
      await tester.pumpAndSettle();

      expect(find.text('СО'), findsOneWidget);
      expect(find.text('ХА'), findsOneWidget);
      expect(find.text('Шуд'), findsOneWidget);
      expect(find.text('Ид'), findsNothing); // нуусан хэмжүүр
      // Гар баганын ард: хэмжүүрийн толгой хамгийн баруун талд.
      expect(tester.getTopLeft(find.text('СО')).dx, greaterThan(tester.getTopLeft(find.text('3\nД')).dx));
      expect(find.text('72'), findsOneWidget);
      expect(find.text('44'), findsOneWidget);
      expect(find.text('35'), findsOneWidget);
      // Өлзийн ХА урьдчилсан: тоо харагдана (CONTRACT §2.4, вэбтэй адил), гэхдээ өнгөгүй, тод бус — дүнд тооцогдохгүй.
      expect(find.text('80'), findsOneWidget);
      final c80 = tester.widget<Text>(find.text('80'));
      expect(c80.style!.color, isNot(metricColor(80)));
      expect(c80.style!.fontWeight, isNot(FontWeight.w700));
      expect(find.text('100'), findsOneWidget);
      final c72 = tester.widget<Text>(find.text('72'));
      expect(c72.style!.color, metricColor(72));
      expect(metricColor(72), metricColor(70));
      expect(metricColor(44), isNot(metricColor(72)));
      expect(metricColor(35), isNot(metricColor(44)));

      // ХА нүд → 5 хэсэг, үнэлэгчийн тоо, найдвартай байдал.
      await tester.tap(find.text('44'));
      await tester.pumpAndSettle();
      expect(find.text('Платформын хэмжүүр · Хамтын ажиллагаа'), findsOneWidget);
      expect(find.text('44%'), findsOneWidget);
      expect(find.text('Оролцоо'), findsOneWidget);
      expect(find.text('50'), findsOneWidget);
      expect(find.text('Найзуудын үнэлгээ'), findsOneWidget);
      expect(find.text('80 (4 үнэлэгч)'), findsOneWidget);
      expect(find.text('Үнэлэгчийн хариуцлага'), findsOneWidget);
      expect(find.text('29% — Урьдчилсан'), findsOneWidget);
      expect(find.text('Хэмжүүр харуулах, нуух, дүнд тооцох тохиргоо — вэбээр.'), findsOneWidget);
      expect(find.text('Вэбээр засах'), findsOneWidget);
      await tester.tapAt(const Offset(10, 10));
      await tester.pumpAndSettle();

      // СО нүд → 8 хэмжүүр.
      await tester.tap(find.text('72'));
      await tester.pumpAndSettle();
      expect(find.text('Платформын хэмжүүр · Суралцахуйн оноо'), findsOneWidget);
      expect(find.text('72%'), findsOneWidget);
      for (final t in ['Идэвх', 'Анхаарал', 'Ойлголт', 'Хэрэглээ', 'Үр дүн', 'Өөрийн зохицуулалт', 'Эргэцүүлэл', 'Хамтын ажиллагаа']) {
        expect(find.text(t), findsOneWidget, reason: t);
      }
      expect(find.text('88%'), findsOneWidget); // Идэвх
      expect(find.text('8 хэмжүүрээс өгөгдөлтэй хэмжүүрүүдийн дундаж'), findsOneWidget);
      await tester.tapAt(const Offset(10, 10));
      await tester.pumpAndSettle();

      // Урьдчилсан ХА нүд → бүдэг тоо, хуудсанд тоо нь «урьдчилсан» тайлбартай.
      await tester.tap(find.byTooltip('Урьдчилсан (7 хоногоос бага): 80 — дүнд тооцохгүй'));
      await tester.pumpAndSettle();
      expect(find.text('80% (урьдчилсан — дүнд тооцохгүй)'), findsOneWidget);
      expect(find.text('Урьдчилсан (7 хоногоос бага)'), findsOneWidget);

      await tester.pumpWidget(const SizedBox());
      s.dispose();
    });

    testWidgets('sort options m:collab / m:learn only with a metrics-aware server', (tester) async {
      var withMetrics = false;
      final rec = Recorder((r) async => jsonResponse({...journalJson(), if (withMetrics) 'metrics': metricsJson()}));
      final s = await _session();
      await tester.pumpWidget(wrapApp(const JournalScreen(courseId: 'c1'), api: apiWith(rec.client, token: s.token), session: s));
      await tester.pumpAndSettle();
      // Хуучин сервер: хэмжүүрийн багана ч, эрэмбэ ч алга.
      expect(find.text('СО'), findsNothing);
      await tester.tap(find.text('Идэвхээр'));
      await tester.pumpAndSettle();
      expect(find.text('Хамтын ажиллагаа ↓'), findsNothing);
      await tester.tapAt(const Offset(5, 5));
      await tester.pumpAndSettle();
      await tester.pumpWidget(const SizedBox());

      withMetrics = true;
      await tester.pumpWidget(wrapApp(const JournalScreen(courseId: 'c1'), api: apiWith(rec.client, token: s.token), session: s));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Идэвхээр'));
      await tester.pumpAndSettle();
      expect(find.text('Суралцахуйн оноо ↑'), findsOneWidget);
      await tester.tap(find.text('Хамтын ажиллагаа ↓').last);
      await tester.pumpAndSettle();
      expect(rec.requests.last.url.queryParameters['sort'], 'm:collab:desc');
      // Урьдчилсан утга эрэмбэд тоо хэвээр (сервертэй адил): Өлзий 80 > Болд 44.
      expect(tester.getTopLeft(find.text('Өлзий')).dy, lessThan(tester.getTopLeft(find.text('Болд')).dy));

      await tester.tap(find.text('Хамтын ажиллагаа ↓'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Суралцахуйн оноо ↓').last);
      await tester.pumpAndSettle();
      expect(rec.requests.last.url.queryParameters['sort'], 'm:learn:desc');
      expect(tester.getTopLeft(find.text('Болд')).dy, lessThan(tester.getTopLeft(find.text('Өлзий')).dy));

      await tester.pumpWidget(const SizedBox());
      s.dispose();
    });
  });

  group('my collaboration card (student)', () {
    test('model reads only what the card needs', () {
      final m = MyMeasure.fromJson(myMeasureJson());
      expect((m.visible, m.score, m.levelLabel, m.confidence), (true, 45, 'Хөгжиж буй', 'Урьдчилсан'));
      expect(m.parts.map((p) => p.band), [2, 0, 1, 0, 0]);
      expect(m.parts[0].score, isNull); // хэсгийн нарийн оноо хэзээ ч уншигдахгүй
      expect(m.parts[3].score, isNull);
      expect(m.parts[3].note, 'Хангалттай үнэлгээ хараахан цуглаагүй');
      expect(m.tips, hasLength(2));
      expect(m.dims, hasLength(8));
      expect(m.learnIndex, 67);
      expect(MyCollabPart.fromJson({'id': 'peer', 'band': 3, 'score': 75}).score, 75);
      // Хэмжих хамтын үйл ажиллагаагүй ч өөрийн 8 хэмжүүр байвал карт (тайлбар + хэмжүүр) харагдана — вэбтэй адил.
      expect(MyMeasure.fromJson(myMeasureJson(applicable: false)).visible, isTrue);
      expect(MyMeasure.fromJson({}).visible, isFalse);
    });

    Future<Recorder> pumpCard(WidgetTester tester, http.Response Function() res) async {
      final rec = Recorder((r) async => res());
      final s = await _session();
      await tester.pumpWidget(wrapApp(
        const SingleChildScrollView(child: MyCollabCard(courseId: 'c1')),
        api: apiWith(rec.client, token: s.token),
        session: s,
      ));
      await tester.pumpAndSettle();
      addTearDown(s.dispose);
      return rec;
    }

    testWidgets('level, ≈ score, bands, own dims, two tips; peer part not collected; nothing private', (tester) async {
      final rec = await pumpCard(tester, () => jsonResponse(myMeasureJson()));
      expect(rec.requests.single.url.path, '/api/courses/c1/my-measure');
      expect(find.text('Миний хамтын ажиллагаа'), findsOneWidget);
      expect(find.text('≈ 45'), findsOneWidget);
      expect(find.text('Хөгжиж буй'), findsWidgets); // түвшин + Оролцооны шатлал
      expect(find.text('Найдвартай байдал: Урьдчилсан'), findsOneWidget);
      for (final t in ['Оролцоо', 'Хувь нэмэр', 'Харилцаа ба харилцан дэмжлэг', 'Найзуудын үнэлгээ', 'Үнэлэгчийн хариуцлага']) {
        expect(find.text(t), findsOneWidget, reason: t);
      }
      expect(find.text('Хангалттай үнэлгээ хараахан цуглаагүй'), findsOneWidget);
      expect(find.text('8 хэмжүүр'), findsOneWidget);
      expect(find.text('Өөрийн зохицуулалт'), findsOneWidget);
      expect(find.text('Суралцахуйн оноо: 67'), findsOneWidget);
      expect(find.text('Ангийнхаа асуултад хариулж, санаагаа бүлэг чат, хэлэлцүүлэгт хуваалцаарай.'), findsOneWidget);
      expect(find.text('Багийн самбарын хичээлд тогтмол орж, идэвхтэй ажиллаарай.'), findsOneWidget);
      expect(find.text('Хамтарч ажилласан найзууд тань таныг үнэлэх тусам оноо тань бодитой болно.'), findsNothing); // ≤ 2
      // Илүү ирсэн хувийн мэдээлэл харагдахгүй.
      expect(find.textContaining('үнэлэгч'), findsNothing);
      expect(find.text('≈ 63'), findsNothing);
      expect(find.text('63'), findsNothing);
      expect(find.text('Харилцан өндөр үнэлгээ'), findsNothing);
    });

    testWidgets('nothing to measure: note and own dims only, no score or parts', (tester) async {
      await pumpCard(tester, () => jsonResponse(myMeasureJson(applicable: false)));
      expect(find.text('Миний хамтын ажиллагаа'), findsOneWidget);
      expect(find.text('Энэ сургалтад хамтын ажиллагааг хэмжих үйл ажиллагаа алга'), findsOneWidget);
      expect(find.textContaining('≈'), findsNothing);
      expect(find.text('Оролцоо'), findsNothing);
      expect(find.text('8 хэмжүүр'), findsOneWidget);
      expect(find.text('Суралцахуйн оноо: 71'), findsOneWidget);
    });

    testWidgets('hidden: old server (404), forbidden, still computing', (tester) async {
      for (final res in [
        () => jsonResponse({'error': 'олдсонгүй'}, 404),
        () => jsonResponse({'error': 'энэ хэсэг зөвхөн суралцагчид — багш журналаас харна'}, 403),
        () => jsonResponse({'error': 'хэмжилт тооцоолж байна — хэдэн секундийн дараа дахин оролдоно уу'}, 503),
        () => http.Response('', 204),
      ]) {
        await pumpCard(tester, res);
        expect(find.byKey(const ValueKey('my-collab-card')), findsNothing);
        expect(find.text('Миний хамтын ажиллагаа'), findsNothing);
        expect(find.byType(ErrorWidget), findsNothing);
        await tester.pumpWidget(const SizedBox());
      }
    });

    testWidgets('course screen shows the card for an enrolled student; hides it on 404', (tester) async {
      for (final old in [false, true]) {
        final rec = Recorder((r) async {
          if (r.url.path == '/api/courses/c1/my-measure') {
            return old ? jsonResponse({'error': 'олдсонгүй'}, 404) : jsonResponse(myMeasureJson());
          }
          return route(r);
        });
        final s = await _session();
        await tester.pumpWidget(wrapApp(const CourseScreen(courseId: 'c1'), api: apiWith(rec.client, token: s.token), session: s));
        await tester.pumpAndSettle();
        expect(rec.requests.any((r) => r.url.path == '/api/courses/c1/my-measure'), isTrue);
        expect(find.text('Миний хамтын ажиллагаа'), old ? findsNothing : findsOneWidget);
        await tester.scrollUntilVisible(find.textContaining('Танилцуулга'), 300);
        expect(find.textContaining('Танилцуулга'), findsOneWidget); // хичээлүүд хэвээр
        await tester.pumpWidget(const SizedBox());
        s.dispose();
      }
    });
  });
}
