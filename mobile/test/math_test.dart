import 'package:flutter_math_fork/flutter_math.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:surgalt_app/core/config.dart';
import 'package:surgalt_app/features/lesson/blocks.dart';
import 'package:surgalt_app/features/lesson/math_tex.dart';
import 'package:surgalt_app/theme.dart';

import 'helpers.dart';

/// RichTextView-г тухайн горимд (гэрэл/бараан) зурна.
Widget rich(String html, {Brightness brightness = Brightness.light}) => Provider<AppConfig>.value(
      value: testConfig,
      child: MaterialApp(
        theme: buildTheme(brightness),
        home: Scaffold(
          body: SingleChildScrollView(padding: const EdgeInsets.all(16), child: RichTextView(html: html)),
        ),
      ),
    );

Future<void> narrowPhone(WidgetTester tester) async {
  tester.view.physicalSize = const Size(360 * 3, 640 * 3);
  tester.view.devicePixelRatio = 3;
  addTearDown(() {
    tester.view.resetPhysicalSize();
    tester.view.resetDevicePixelRatio();
  });
}

bool insideText(WidgetTester tester, Finder f) =>
    find.ancestor(of: f, matching: find.byType(RichText)).evaluate().isNotEmpty;

/// Апп дахь бодит (localize хийгдсэн, хэмжээтэй) догол мөрийн хэв.
TextStyle bodyStyle(WidgetTester tester) => Theme.of(tester.element(find.byType(RichTextView))).textTheme.bodyLarge!;

void main() {
  group('LaTeX томьёо (span.rt-math)', () {
    testWidgets('мөр доторх томьёо текстийн мөрөнд, догол мөрийн хэмжээ/өнгөөр', (tester) async {
      final semantics = tester.ensureSemantics();
      await tester.pumpWidget(rich('<p>Пифагор: <span class="rt-math">a^2+b^2=c^2</span> болно.</p>'));
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
      expect(find.textContaining('Пифагор', findRichText: true), findsOneWidget);
      expect(find.textContaining('болно', findRichText: true), findsOneWidget);
      expect(find.textContaining('a^2', findRichText: true), findsNothing); // TeX эх бичвэр харагдахгүй

      final mt = tester.widget<MathTex>(find.byType(MathTex));
      expect(mt.tex, 'a^2+b^2=c^2');
      expect(mt.display, isFalse);
      expect(insideText(tester, find.byType(MathTex)), isTrue); // WidgetSpan — мөр дотор

      final math = tester.widget<Math>(find.byType(Math));
      expect(math.parseError, isNull);
      expect(math.mathStyle, MathStyle.text);
      final body = bodyStyle(tester);
      expect(math.textStyle!.fontSize, closeTo(body.fontSize! * kMathScale, 0.01));
      expect(math.textStyle!.color, body.color);
      // Дэлгэц уншигч догол мөрийн текстийн дунд томьёог уншина.
      expect(find.bySemanticsLabel(RegExp('Пифагор:\\s*${RegExp.escape('Томьёо: a^2+b^2=c^2')}\\s*болно')), findsOneWidget);
      semantics.dispose();
    });

    testWidgets('тусдаа мөрийн томьёо голлуулж, display хэвээр', (tester) async {
      await tester.pumpWidget(rich(r'<p>Интеграл:</p><p><span class="rt-math rt-math-d">\int_0^1 x\,dx=\frac12</span></p>'));
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);

      final mt = tester.widget<MathTex>(find.byType(MathTex));
      expect(mt.display, isTrue);
      expect(insideText(tester, find.byType(MathTex)), isFalse); // блок — өөрийн мөрөнд
      expect(tester.widget<Math>(find.byType(Math)).mathStyle, MathStyle.display);

      final scroll = find.ancestor(of: find.byType(Math), matching: find.byType(SingleChildScrollView)).first;
      expect(tester.widget<SingleChildScrollView>(scroll).scrollDirection, Axis.horizontal);
      // 800 өргөн тестийн дэлгэц, 2×16 доголтой — гол нь 400.
      expect(tester.getCenter(find.byType(Math)).dx, closeTo(400, 1));
      expect(tester.getTopLeft(find.byType(Math)).dy, greaterThan(tester.getBottomLeft(find.textContaining('Интеграл', findRichText: true)).dy));
    });

    testWidgets('дэлгэцээс өргөн display томьёо хэвтээ гүйлгэнэ, overflow алдаагүй', (tester) async {
      await narrowPhone(tester);
      final long = List.generate(30, (i) => 'x_{$i}').join('+');
      await tester.pumpWidget(rich('<p><span class="rt-math rt-math-d">$long=y</span></p>'));
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
      final scrollable = find.descendant(
        of: find.ancestor(of: find.byType(Math), matching: find.byType(SingleChildScrollView)).first,
        matching: find.byType(Scrollable),
      );
      final pos = tester.state<ScrollableState>(scrollable).position;
      expect(pos.maxScrollExtent, greaterThan(0));
      await tester.drag(find.ancestor(of: find.byType(Math), matching: find.byType(SingleChildScrollView)).first, const Offset(-200, 0));
      await tester.pumpAndSettle();
      expect(pos.pixels, greaterThan(0));
    });

    testWidgets('мөрөөс өргөн мөр доторх томьёо мөрөнд багтана', (tester) async {
      await narrowPhone(tester);
      final long = List.generate(30, (i) => 'x_{$i}').join('+');
      await tester.pumpWidget(rich('<p>Нийлбэр <span class="rt-math">$long</span> гэж бичнэ.</p>'));
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
      // Томьёоны жинхэнэ өргөн 360 − 2×16 = 328-аас их, харин жижигсэж дэлгэцэнд багтсан.
      expect(tester.getSize(find.byType(Math)).width, greaterThan(328));
      final rect = tester.getRect(find.byType(Math));
      expect(rect.left, greaterThanOrEqualTo(15.5));
      expect(rect.right, lessThanOrEqualTo(344.5));
      expect(tester.getSize(find.byType(MathTex)).width, lessThanOrEqualTo(328.5));
      expect(find.textContaining('гэж бичнэ', findRichText: true), findsOneWidget);
    });

    testWidgets('&amp; / &gt; entity-тэй aligned орчин зурагдана', (tester) async {
      await tester.pumpWidget(rich(r'<p><span class="rt-math rt-math-d">\begin{aligned}x&amp;&gt;1\\y&amp;=2\end{aligned}</span></p>'));
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
      expect(tester.widget<MathTex>(find.byType(MathTex)).tex, r'\begin{aligned}x&>1\\y&=2\end{aligned}');
      expect(tester.widget<Math>(find.byType(Math)).parseError, isNull);
    });

    testWidgets('entity-тэй бутархай (\\frac{a&lt;b}{2}) алдаагүй зурагдана', (tester) async {
      final semantics = tester.ensureSemantics();
      await tester.pumpWidget(rich(r'<p>Харьцаа <span class="rt-math">\frac{a&lt;b}{2}</span>.</p>'));
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
      expect(tester.widget<MathTex>(find.byType(MathTex)).tex, r'\frac{a<b}{2}');
      expect(tester.widget<Math>(find.byType(Math)).parseError, isNull);
      expect(find.text(r'\frac{a<b}{2}'), findsNothing); // fallback биш
      expect(find.bySemanticsLabel(RegExp(RegExp.escape(r'Томьёо: \frac{a<b}{2}'))), findsOneWidget);
      semantics.dispose();
    });

    testWidgets('буруу TeX → эх бичвэр monospace-ээр, exception/улаан хайрцаггүй', (tester) async {
      await tester.pumpWidget(rich(
        r'<p>Алдаатай <span class="rt-math">\frac{1}{</span> томьёо</p>'
        r'<p><span class="rt-math rt-math-d">x^{2</span></p>',
      ));
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
      expect(find.byType(ErrorWidget), findsNothing);
      for (final src in [r'\frac{1}{', 'x^{2']) {
        final t = find.text(src);
        expect(t, findsOneWidget);
        expect(tester.widget<Text>(t).style!.fontFamily, 'monospace');
      }
      expect(find.byType(Math), findsNothing);
      expect(find.textContaining('томьёо', findRichText: true), findsOneWidget);
    });

    testWidgets('том текст (text scale 1.6) — томьёо тексттэй адил нэг л удаа томорно', (tester) async {
      tester.platformDispatcher.textScaleFactorTestValue = 1.6;
      addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
      await tester.pumpWidget(rich(r'<p>Том <span class="rt-math">\frac{1}{2}</span></p><p><span class="rt-math rt-math-d">\sqrt{x}</span></p>'));
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
      final body = bodyStyle(tester).fontSize!;
      for (final m in tester.widgetList<Math>(find.byType(Math))) {
        expect(m.textStyle!.fontSize, closeTo(body * 1.6 * kMathScale, 0.01));
        expect(m.textScaleFactor, 1.0);
      }
    });

    testWidgets('бараан горимд томьёо цайвар, гэрэлд бараан өнгөтэй', (tester) async {
      for (final b in Brightness.values) {
        await tester.pumpWidget(rich('<p>Тэгшитгэл <span class="rt-math">x+1=2</span></p>', brightness: b));
        await tester.pumpAndSettle();
        expect(tester.takeException(), isNull);
        final c = tester.widget<Math>(find.byType(Math)).textStyle!.color!;
        if (b == Brightness.dark) {
          expect(c.computeLuminance(), greaterThan(0.5));
        } else {
          expect(c.computeLuminance(), lessThan(0.2));
        }
      }
    });

    testWidgets('гарчиг, тодруулга, хүснэгт доторх томьёо орчныхоо хэвийг өвлөнө', (tester) async {
      await tester.pumpWidget(rich(
        '<h2>Гарчиг <span class="rt-math">E=mc^2</span></h2>'
        '<p><mark>Чухал <span class="rt-math">x=1</span></mark></p>'
        '<table><tr><td><span class="rt-math">\\sqrt{2}</span></td><td><span class="rt-math rt-math-d">\\pi</span></td></tr></table>',
        brightness: Brightness.dark,
      ));
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
      final maths = tester.widgetList<Math>(find.byType(Math)).toList();
      expect(maths, hasLength(4));
      final body = bodyStyle(tester).fontSize! * kMathScale;
      expect(maths[0].textStyle!.fontSize, greaterThan(body)); // h2 том
      expect(maths[1].textStyle!.color, const Color(0xFF131B31)); // <mark>-ийн өнгө
      expect(
        // Paint-ийн өнгө float32 — ARGB-ээр харьцуулна.
        find.ancestor(
          of: find.byWidget(maths[1]),
          matching: find.byWidgetPredicate(
              (w) => w is DecoratedBox && w.decoration is BoxDecoration && (w.decoration as BoxDecoration).color?.toARGB32() == 0xFFFFE58A),
        ),
        findsOneWidget,
      ); // тодруулгын дэвсгэр томьёоны ард ч
    });
  });
}
