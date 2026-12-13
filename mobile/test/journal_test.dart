import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:surgalt_app/core/session.dart';
import 'package:surgalt_app/features/teacher/teacher_screens.dart';
import 'package:surgalt_app/models/misc.dart';

import 'helpers.dart';

// Серверийн жинхэнэ хариунаас (Go тестээр гаргасан) товчилсон хуулбарууд: зөвхөн ID-г богиносгож, rank-ийг хассан.
const _l1 = 'l1', _le = 'le', _la = 'la', _u1 = 'u1s', _u2 = 'u2s', _col = 'c_6b1bf5e0ca931df73753ce99';

Map<String, dynamic> configJson({num outOf = 70, bool on = true}) => {
      'v': 1,
      'on': on,
      'mode': 'avg',
      'out_of': outOf,
      'cats': [
        {'id': 'exam', 'name': 'Шалгалт', 'w': 40},
        {'id': 'asg', 'name': 'Даалгавар', 'w': 30},
        {'id': 'manual', 'name': 'Гар дүн', 'w': 20},
        {'id': 'lesson', 'name': 'Хичээл (идэвх)', 'w': 10},
      ],
      'lesson_cat': <String, dynamic>{},
      'cols': [
        {'id': _col, 'title': 'Ам шалгалт', 'short': 'Ам1', 'kind': 'num', 'max': 10, 'cat': 'manual', 'after': _l1, 'date': '', 'deleted': false},
      ],
      'scale': {'preset': 'pct'},
      'pass': 60,
      'missing': 'zero',
      'round': 1,
    };

/// GET /api/me/courses/{id}/journal — тохиргоотой («Нэгдсэн хувь» 70), гар багана, Ч/Т тэмдэгтэй.
Map<String, dynamic> journalJson({Map<String, dynamic>? config, int ver = 1796994528840936, bool partial = false}) {
  final cells = {
    _u1: {
      _le: {'pts': 0, 'exam': {'best': 85, 'passed': true, 'tries': 2}},
      _la: {
        'pts': 25,
        'viewed': true,
        'done': true,
        'reasons': ['дууссан', 'хичээл үзээгүй', 'дүгнэлт бичээгүй'],
        'asg': {'score': 8, 'max': 10, 'at': '2026-12-11T21:08:48.8319702+08:00', 'feedback': 'Сайн'},
        'last': '2026-12-11T21:08:48.8319702+08:00',
      },
    },
    _u2: {
      _le: {'pts': 0, 'exam': {'best': 40, 'passed': false, 'tries': 1}},
      _la: {
        'pts': 25,
        'viewed': true,
        'done': true,
        'asg': {'max': 10, 'at': '2026-12-11T21:08:48.8319702+08:00'},
        'last': '2026-12-11T21:08:48.8319702+08:00',
      },
    },
  };
  Map<String, dynamic> student(String uid, String name, Map<String, dynamic>? grade) => {
        'user_id': uid,
        'name': name,
        'account_name': name,
        'username': name,
        'enrolled': true,
        'rank': {'points': 25, 'level': 0, 'name': 'Оч'},
        'done': 1,
        'avg': 25,
        'active': 0,
        'last': '2026-12-11T21:08:48.8319702+08:00',
        'recent': true,
        'grade': ?grade,
      };
  final on = config != null && config['on'] == true;
  final outOf = config?['out_of'];
  return {
    'archived': 0,
    'cells': cells,
    'config': config,
    'config_ver': config == null ? 0 : ver,
    'course': {'id': 'c1', 'title': 'Алгебр 101'},
    'groups': [],
    'lessons': [
      {'id': _l1, 'title': 'Танилцуулга', 'position': 1, 'kind': 'lesson', 'is_free': true, 'max': 100},
      {'id': _le, 'title': 'Явцын шалгалт', 'position': 2, 'kind': 'exam', 'is_free': true, 'max': 100},
      {'id': _la, 'title': 'Бие даалт', 'position': 3, 'kind': 'assignment', 'is_free': true, 'max': 10, 'due': '2026-12-20T00:00:00Z'},
    ],
    'marks': config == null
        ? <String, dynamic>{}
        : {
            _u1: {
              _col: {'v': 9, 'ver': 1796994528844936},
            },
            _u2: {
              _col: {'m': 'AB', 'ver': 1796994528844936},
              'l:$_l1': {'m': 'EX', 'ver': 1796994528844936},
            },
          },
    'partial': partial,
    'students': [
      student(_u1, 'Болд', on
          ? {
              'pct': 63.8,
              'val': 44.7,
              'out_of': outOf,
              'pass': true,
              'cats': {'asg': 80, 'exam': 85, 'lesson': 0, 'manual': 90},
              'flags': ['missing:1'],
            }
          : null),
      student(_u2, 'Өлзий', on
          ? {
              'pct': 20,
              'val': 14,
              'out_of': outOf,
              'pass': false,
              'cats': {'asg': null, 'exam': 40, 'lesson': null, 'manual': 0},
              'flags': ['ungraded:1'],
            }
          : null),
    ],
    'students_total': 2,
    'ungrouped': 2,
  };
}

void main() {
  group('journal models', () {
    test('journal with config, grades, marks (real server JSON)', () {
      final j = Journal.fromJson(journalJson(config: configJson()));
      expect(j.courseTitle, 'Алгебр 101');
      expect(j.partial, isFalse);
      expect(j.gradingOn, isTrue);
      expect(j.configVer, 1796994528840936);
      expect(j.capped, isFalse);
      final cfg = j.config!;
      expect(cfg.outOf, 70);
      expect(cfg.mode, 'avg');
      expect(cfg.pass, 60);
      expect(cfg.round, 1);
      expect(cfg.missing, 'zero');
      expect(cfg.hasLetter, isFalse);
      expect(cfg.cats.map((c) => c.id), ['exam', 'asg', 'manual', 'lesson']);
      expect(cfg.activeCols.single.head, 'Ам1');
      expect(cfg.activeCols.single.max, 10);
      expect(cfg.activeCols.single.after, _l1);

      expect(j.lessons.map((l) => l.kind), ['lesson', 'exam', 'assignment']);
      expect(j.lessons[2].max, 10);
      expect(j.lessons[2].due, isNotNull);
      expect(j.lessons[0].due, isNull);

      final exam = j.cells[_u1]![_le]!.exam!;
      expect((exam.best, exam.passed, exam.tries), (85, true, 2));
      final asg = j.cells[_u1]![_la]!.asg!;
      expect((asg.score, asg.max, asg.feedback), (8, 10, 'Сайн'));
      expect(j.cells[_u2]![_la]!.asg!.score, isNull); // илгээсэн, дүгнээгүй

      final g1 = j.students[0].grade!;
      expect((g1.pct, g1.val, g1.outOf, g1.pass), (63.8, 44.7, 70, true));
      expect(g1.cats['manual'], 90);
      expect(g1.flag('missing'), 1);
      expect(g1.flag('ungraded'), 0);
      final g2 = j.students[1].grade!;
      expect((g2.pct, g2.val, g2.pass), (20, 14, false));
      expect(g2.cats.containsKey('asg'), isTrue);
      expect(g2.cats['asg'], isNull);
      expect(g2.flag('ungraded'), 1);

      expect(j.mark(_u1, _col)!.v, 9);
      expect(j.mark(_u1, _col)!.ver, 1796994528844936);
      expect(j.mark(_u2, _col)!.absent, isTrue);
      expect(j.mark(_u2, 'l:$_l1')!.excused, isTrue);
      expect(j.mark(_u1, 'l:$_l1'), isNull);
    });

    test('journal without config; old server JSON without the new fields', () {
      final none = Journal.fromJson(journalJson());
      expect(none.config, isNull);
      expect(none.configVer, 0);
      expect(none.gradingOn, isFalse);
      expect(none.marks, isEmpty);
      expect(none.students.first.grade, isNull);

      // Хуучин сервер: config, config_ver, marks, partial, stats, grade, lessons[].max/due алга.
      final old = Journal.fromJson({
        'course': {'id': 'c1', 'title': 'Алгебр'},
        'lessons': [
          {'id': 'l1', 'title': 'Нэг', 'position': 1, 'kind': 'lesson'},
          {'id': 'l2', 'title': 'Шалгалт', 'position': 2, 'kind': 'exam'},
        ],
        'students': [
          {'user_id': 'u2', 'name': 'Сараа', 'enrolled': true, 'rank': {}, 'done': 1, 'avg': 87.5, 'active': 600},
        ],
        'cells': {
          'u2': {
            'l1': {'pts': 90, 'viewed': true, 'done': true, 'active': 300},
            'l2': {'pts': 0, 'exam': {'best': 70, 'passed': true, 'tries': 1}},
          },
        },
        'students_total': 1,
      });
      expect(old.config, isNull);
      expect(old.configVer, 0);
      expect(old.gradingOn, isFalse);
      expect(old.partial, isFalse);
      expect(old.marks, isEmpty);
      expect(old.stats, isEmpty);
      expect(old.groups, isEmpty);
      expect(old.students.single.grade, isNull);
      expect(old.lessons.first.max, isNull);
      expect(old.cells['u2']!['l2']!.exam!.best, 70);
    });

    test('stats and letter grade', () {
      final j = Journal.fromJson({
        ...journalJson(config: {
          ...configJson(),
          'scale': {'preset': 'mn'},
        }),
        'students_total': 420,
        'stats': {
          'final': {'n': 400, 'avg': 71.25, 'med': 73, 'min': 0, 'max': 100, 'pass': 310},
          'done': {'n': 420, 'avg': 2.1, 'med': 2, 'min': 0, 'max': 3},
          'l:$_le': {'n': 0, 'avg': null, 'med': null, 'min': null, 'max': null, 'pass': 0},
        },
      });
      expect(j.capped, isTrue);
      expect(j.config!.hasLetter, isTrue);
      expect((j.stats['final']!.n, j.stats['final']!.avg, j.stats['final']!.pass), (400, 71.25, 310));
      expect(j.stats['done']!.pass, isNull);
      expect(j.stats['l:$_le']!.avg, isNull);
      final g = JournalGrade.fromJson({'pct': 91, 'val': 63.7, 'out_of': 70, 'letter': 'A−', 'gpa': 3.7, 'pass': true, 'flags': []});
      expect((g.letter, g.gpa, g.cats.isEmpty), ('A−', 3.7, true));
      final empty = JournalGrade.fromJson({'pct': null, 'val': null, 'out_of': 70, 'pass': false, 'flags': []});
      expect((empty.pct, empty.val, empty.pass), (null, null, false));
    });

    test('PUT config responses: 200, 409; default config and single-change helpers', () {
      // 200 {"config", "ver"}
      final ok = {'config': configJson(), 'ver': 1796994528840936};
      expect(journalConfigVer(ok), 1796994528840936);
      final cfg = JournalConfig.maybe(ok['config'])!;
      expect(cfg.outOf, 70);
      // 409 {"error", "config", "ver"}
      final conflict = {'config': configJson(), 'error': 'өөр багш дүнгийн тохиргоог өөрчилсөн байна — дахин оролдоно уу', 'ver': 5};
      expect(journalConfigVer(conflict), 5);
      expect(JournalConfig.maybe(conflict['config'])!.activeCols, hasLength(1));
      expect(JournalConfig.maybe(null), isNull);

      // Зөвхөн out_of өөрчлөгдөнө; бусад талбар (багана, жин) хэвээр, нэмэлт талбаргүй (сервер хатуу задлана).
      final changed = cfg.withOutOf(50.5);
      expect(changed.raw['out_of'], 50.5);
      expect(changed.raw['on'], true);
      expect({...changed.raw}..remove('out_of'), {...cfg.raw}..remove('out_of'));
      expect(cfg.withOutOf(100).raw['out_of'], isA<int>()); // бүхэл тоо бүхлээрээ
      final off = cfg.withOn(false);
      expect(off.on, isFalse);
      expect(off.raw['out_of'], 70);
      expect(off.raw['cols'], cfg.raw['cols']);

      // Тохиргоогүй үед илгээх анхдагч тохиргоо (CONTRACT.md).
      expect(jsonEncode(JournalConfig.defaults(70).raw), jsonEncode({...configJson(), 'cols': <dynamic>[]}));
    });

    test('POST marks response and edit body', () {
      final r = JournalMarksResult.fromJson({
        'conflicts': [
          {'uid': _u2, 'col': _col, 'cur': {'v': 7, 'm': '', 'ver': 9, 'by_name': 'Дорж'}},
        ],
        'grades': {
          _u1: {'pct': 63.8, 'val': 44.7, 'out_of': 70, 'pass': true, 'cats': {'asg': 80, 'exam': 85, 'lesson': 0, 'manual': 90}, 'flags': ['missing:1']},
          _u2: {'pct': 20, 'val': 14, 'out_of': 70, 'pass': false, 'cats': {'asg': null, 'exam': 40, 'lesson': null, 'manual': 0}, 'flags': ['ungraded:1']},
        },
        'rejected': [
          {'uid': _u1, 'col': 'l:$_l1', 'reason': 'платформын нүдэнд зөвхөн «Ч» эсвэл «Т» тэмдэг тавина'},
        ],
        'saved': [
          {'uid': _u1, 'col': _col, 'v': 9, 'm': '', 'ver': 1796994528844936},
          {'uid': _u2, 'col': _col, 'v': null, 'm': 'AB', 'ver': 1796994528844936},
          {'uid': _u2, 'col': 'l:$_l1', 'v': null, 'm': 'EX', 'ver': 1796994528844936},
        ],
      });
      expect(r.saved[_u1]![_col]!.v, 9);
      expect(r.saved[_u2]![_col]!.absent, isTrue);
      expect(r.saved[_u2]!['l:$_l1']!.excused, isTrue);
      expect(r.saved[_u2]!['l:$_l1']!.v, isNull);
      expect(r.rejected[_u1]!['l:$_l1'], contains('«Ч»'));
      expect((r.conflicts[_u2]![_col]!.v, r.conflicts[_u2]![_col]!.byName), (7, 'Дорж'));
      expect(r.grades[_u1]!.val, 44.7);
      expect(r.grades[_u2]!.flag('ungraded'), 1);

      expect(JournalMarkEdit(uid: 'u', col: 'c_1', v: 9, setV: true, base: 3).toJson(), {'uid': 'u', 'col': 'c_1', 'v': 9, 'base': 3});
      expect(JournalMarkEdit(uid: 'u', col: 'c_1', setV: true, m: '').toJson(), {'uid': 'u', 'col': 'c_1', 'v': null, 'm': '', 'base': 0});
      expect(JournalMarkEdit(uid: 'u', col: 'l:x', m: 'EX').toJson(), {'uid': 'u', 'col': 'l:x', 'm': 'EX', 'base': 0});
    });

    test('parseOutOf, fmtScore, mnCompare', () {
      expect(parseOutOf('70'), 70);
      expect(parseOutOf(' 70,5 % '), 70.5);
      expect(parseOutOf('100'), 100);
      expect(parseOutOf('0.1'), 0.1);
      for (final bad in ['', '0', '-5', '100.1', '101', '70.55', 'abc', '7e1', '1000']) {
        expect(parseOutOf(bad), isNull, reason: bad);
      }
      expect(fmtScore(70), '70');
      expect(fmtScore(56.30), '56.3');
      expect(fmtScore(80.456), '80.46');
      expect(mnCompare('Оюун', 'Өлзий'), lessThan(0));
      expect(mnCompare('Уянга', 'Үүрээ'), lessThan(0));
    });
  });

  group('journal screen', () {
    Future<Session> session() async {
      final s = Session(store: MemoryKeyValueStore());
      await s.signIn(makeToken(exp: DateTime.now().add(const Duration(days: 7))), meJson());
      return s;
    }

    Finder inHScroll(Finder f) => find.ancestor(
          of: f,
          matching: find.byWidgetPredicate((w) => w is SingleChildScrollView && w.scrollDirection == Axis.horizontal),
        );

    testWidgets('exam %, assignment score, marks, pinned Нэгдсэн column; change with 409 retry', (tester) async {
      Map<String, dynamic>? cfg = configJson();
      var ver = 1;
      var puts = 0;
      final rec = Recorder((r) async {
        if (r.url.path == '/api/me/courses/c1/journal' && r.method == 'GET') {
          return jsonResponse(journalJson(config: cfg, ver: ver));
        }
        if (r.url.path == '/api/me/courses/c1/journal/config' && r.method == 'PUT') {
          puts++;
          final body = jsonDecode(r.body) as Map<String, dynamic>;
          if (puts == 1) {
            // Өөр багш дөнгөж өөрчилсөн: хуучин ver → 409, шинэ тохиргоо (тэнцэх босго 50), ver 2.
            cfg = {...configJson(), 'pass': 50};
            ver = 2;
            return jsonResponse({'error': 'өөр багш дүнгийн тохиргоог өөрчилсөн байна — дахин оролдоно уу', 'config': cfg, 'ver': ver}, 409);
          }
          cfg = body['config'] as Map<String, dynamic>;
          ver = 3;
          return jsonResponse({'config': cfg, 'ver': ver});
        }
        return jsonResponse({'error': 'олдсонгүй'}, 404);
      });
      final s = await session();
      await tester.pumpWidget(wrapApp(const JournalScreen(courseId: 'c1'), api: apiWith(rec.client, token: s.token), session: s));
      await tester.pumpAndSettle();

      expect(find.text('Нэгдсэн хувь: 70%'), findsOneWidget);
      expect(find.text('Нэгдсэн /70'), findsOneWidget);
      expect(find.text('44.7'), findsOneWidget); // 63.8% × 70%
      expect(find.text('14'), findsOneWidget);
      expect(find.text('85%'), findsOneWidget); // шалгалтын шилдэг хувь
      expect(find.text('40%'), findsOneWidget);
      expect(find.text('8'), findsOneWidget); // даалгаврын оноо
      expect(find.text('✓'), findsOneWidget); // илгээсэн, дүгнээгүй
      expect(find.text('9'), findsOneWidget); // гар багана
      expect(find.text('Ам1'), findsOneWidget);
      expect(find.text('Т'), findsOneWidget);
      expect(find.text('Ч'), findsOneWidget);
      expect(find.text('Тэнцээгүй'), findsOneWidget); // шүүлтийн чип
      expect(find.text('Өгөгдөл бүрэн ачаалагдаагүй — дүн буруу байж болно'), findsNothing);
      // «Нэгдсэн» багана нэрийн хажууд бэхлэгдсэн (хэвтээ гүйлгээнд ороогүй), хичээлийн нүд гүйлгэгдэнэ.
      expect(inHScroll(find.text('Нэгдсэн /70')), findsNothing);
      expect(inHScroll(find.text('44.7')), findsNothing);
      expect(inHScroll(find.text('Болд')), findsNothing);
      expect(inHScroll(find.text('85%')), findsOneWidget);

      // Нүдний хуудас: нийт % ба нэгдсэн дүн.
      await tester.tap(find.text('85%'));
      await tester.pumpAndSettle();
      expect(find.text('Шалгалт · Явцын шалгалт'), findsOneWidget);
      expect(find.text('85% — тэнцсэн'), findsOneWidget);
      expect(find.text('Нийт %'), findsOneWidget);
      expect(find.text('63.8%'), findsOneWidget);
      expect(find.text('44.7  (Дундаж 63.8% × 70% = 44.7)'), findsOneWidget);
      expect(find.text('Вэбээр засах'), findsOneWidget);
      await tester.tapAt(const Offset(10, 10));
      await tester.pumpAndSettle();

      // «Нэгдсэн хувь» → цонх: буруу утга хадгалагдахгүй.
      await tester.tap(find.byKey(const ValueKey('journal-outof')));
      await tester.pumpAndSettle();
      expect(find.text('Унтраах'), findsOneWidget);
      final field = find.byKey(const ValueKey('journal-outof-field'));
      expect(tester.widget<TextField>(field).controller!.text, '70');
      for (final bad in ['0', '100.5', '70.25', '']) {
        await tester.enterText(field, bad);
        await tester.tap(find.text('Хадгалах'));
        await tester.pump();
        expect(find.textContaining('0-ээс их, 100-аас ихгүй'), findsOneWidget, reason: bad);
      }
      expect(puts, 0);

      // 50,5 → PUT (ver 1) → 409 → шинэ тохиргоонд дахин хэрэглээд (ver 2) нэг удаа давтана.
      await tester.enterText(field, '50,5');
      await tester.tap(find.text('Хадгалах'));
      await tester.pumpAndSettle();
      final reqs = rec.requests.where((r) => r.method == 'PUT').toList();
      expect(reqs, hasLength(2));
      final first = jsonDecode(reqs[0].body) as Map<String, dynamic>;
      expect(first.keys.toSet(), {'ver', 'config'});
      expect(first['ver'], 1);
      expect(first['config'], {...configJson(), 'out_of': 50.5});
      final second = jsonDecode(reqs[1].body) as Map<String, dynamic>;
      expect(second['ver'], 2);
      expect(second['config'], {...configJson(), 'pass': 50, 'out_of': 50.5}); // нөгөө багшийн өөрчлөлт хадгалагдсан
      expect(find.text('Нэгдсэн хувь: 50.5%'), findsWidgets); // чип + мэдэгдэл
      expect(find.text('Нэгдсэн /50.5'), findsOneWidget);

      // Унтраах: on:false, бусад нь хэвээр.
      await tester.tap(find.byKey(const ValueKey('journal-outof')));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Унтраах'));
      await tester.pumpAndSettle();
      final off = jsonDecode(rec.requests.lastWhere((r) => r.method == 'PUT').body) as Map<String, dynamic>;
      expect(off['ver'], 3);
      expect(off['config'], {...configJson(), 'pass': 50, 'out_of': 50.5, 'on': false});
      expect(find.text('Нэгдсэн хувь'), findsOneWidget);
      expect(find.textContaining('Нэгдсэн /'), findsNothing);
      expect(find.text('85%'), findsOneWidget);

      await tester.pumpWidget(const SizedBox());
      s.dispose();
    });

    testWidgets('no config: plain chip, partial banner, default config on first save; sort and filter query', (tester) async {
      Map<String, dynamic>? cfg;
      final rec = Recorder((r) async {
        if (r.method == 'GET') return jsonResponse(journalJson(config: cfg, ver: 7, partial: true));
        if (r.method == 'PUT') {
          cfg = (jsonDecode(r.body) as Map<String, dynamic>)['config'] as Map<String, dynamic>;
          return jsonResponse({'config': cfg, 'ver': 7});
        }
        return jsonResponse({'error': 'олдсонгүй'}, 404);
      });
      final s = await session();
      await tester.pumpWidget(wrapApp(const JournalScreen(courseId: 'c1'), api: apiWith(rec.client, token: s.token), session: s));
      await tester.pumpAndSettle();
      expect(find.text('Нэгдсэн хувь'), findsOneWidget);
      expect(find.textContaining('Нэгдсэн /'), findsNothing);
      expect(find.text('Тэнцээгүй'), findsNothing);
      expect(find.text('Өгөгдөл бүрэн ачаалагдаагүй — дүн буруу байж болно'), findsOneWidget);
      expect(find.text('85%'), findsOneWidget);

      await tester.tap(find.byKey(const ValueKey('journal-outof')));
      await tester.pumpAndSettle();
      expect(find.text('Унтраах'), findsNothing);
      await tester.enterText(find.byKey(const ValueKey('journal-outof-field')), '70');
      await tester.tap(find.text('Хадгалах'));
      await tester.pumpAndSettle();
      final put = jsonDecode(rec.requests.singleWhere((r) => r.method == 'PUT').body) as Map<String, dynamic>;
      expect(put['ver'], 0);
      expect(put['config'], {...configJson(), 'cols': <dynamic>[]});
      expect(find.text('Нэгдсэн /70'), findsOneWidget);

      // Шүүлт, эрэмбэ серверт очно (300 мөрийн хязгаараас өмнө), хуудсанд мөн хэрэглэгдэнэ.
      await tester.tap(find.text('Тэнцээгүй'));
      await tester.pumpAndSettle();
      expect(rec.requests.last.url.queryParametersAll['f'], ['fail']);
      expect(find.text('Өлзий'), findsOneWidget);
      expect(find.text('Болд'), findsNothing);
      await tester.tap(find.text('Тэнцээгүй'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Дүгнээгүй'));
      await tester.pumpAndSettle();
      expect(rec.requests.last.url.queryParametersAll['f'], ['ungraded']);
      expect(find.text('Болд'), findsNothing);
      await tester.tap(find.text('Дүгнээгүй'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Идэвхээр'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Нийт ↑').last);
      await tester.pumpAndSettle();
      expect(rec.requests.last.url.queryParameters['sort'], 'final:asc');
      expect(tester.getTopLeft(find.text('Өлзий')).dy, lessThan(tester.getTopLeft(find.text('Болд')).dy));

      await tester.pumpWidget(const SizedBox());
      s.dispose();
    });
  });
}
