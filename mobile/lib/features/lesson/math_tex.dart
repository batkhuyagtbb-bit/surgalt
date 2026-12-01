// Хичээлийн rich text (Block.html) дэх LaTeX томьёо. Серверийн гэрээ (internal/httpapi/richtext.go):
//   <span class="rt-math">TeX</span>            — мөр доторх томьёо
//   <span class="rt-math rt-math-d">TeX</span>  — тусдаа мөрөнд голлуулсан томьёо
// TeX нь span-ийн текст (HTML-д escape хийгдсэн, parser нь entity-г тайлна), хүүхэд элементгүй. Вэб KaTeX-ээр,
// апп flutter_math_fork-оор (цэвэр Dart, KaTeX фонт) native-аар зурна.

import 'package:flutter/rendering.dart';
import 'package:flutter_math_fork/flutter_math.dart';
import 'package:flutter_widget_from_html_core/flutter_widget_from_html_core.dart';
import 'package:material_ui/material_ui.dart';

/// KaTeX-ийн `.katex { font-size: 1.21em }` — томьёо вэбийнхтэй ижил хэмжээтэй харагдана.
const double kMathScale = 1.21;

/// HtmlWidget-ийн factory (`factoryBuilder: RichHtmlFactory.new`): `span.rt-math`-ийг native томьёогоор сольдог.
/// Томьёо тухайн байрлалын бодит текстийн хэвийг (хэмжээ, өнгө — гарчиг, холбоос, тодруулга доторх) өвлөнө.
/// Хичээлийн rich text харуулдаг бүх HtmlWidget үүнийг ашиглана.
class RichHtmlFactory extends WidgetFactory {
  @override
  void parse(BuildTree tree) {
    super.parse(tree);
    final e = tree.element;
    if (e.localName == 'span' && e.classes.contains('rt-math')) {
      tree.register(_mathOp(e.text, display: e.classes.contains('rt-math-d')));
    }
  }
}

BuildOp _mathOp(String tex, {required bool display}) => BuildOp.v2(
      debugLabel: 'rt-math',
      priority: kPriorityInlineBlockDefault,
      onParsed: (tree) {
        // span доторх TeX текстийг хаяж, оронд нь томьёоны виджет тавина. Хэвийг build үед (theme, text scale
        // өөрчлөгдвөл ч) span-ийн өвлөсөн шинжээс авна — fwfh-ийн fontSize-д text scale аль хэдийн орсон.
        final resolvers = tree.inheritanceResolvers;
        final math = Builder(
          builder: (c) => MathTex(tex, display: display, style: resolvers.resolve(c).prepareTextStyle(), prescaled: true),
        );
        final parent = tree.parent;
        return parent.sub()..append(display ? WidgetBit.block(parent, math) : WidgetBit.inline(parent, math));
      },
    );

/// Нэг томьёо. [display] — тусдаа мөрөнд голлуулж, дэлгэцээс өргөн бол хэвтээ гүйлгэнэ; эс бол мөр дотор
/// (baseline-аар), мөрөөс өргөн бол багтаахаар жижигсгэнэ. Буруу TeX → эх бичвэрийг monospace-ээр (алдааны
/// улаан хайрцаггүй, exception шидэхгүй).
class MathTex extends StatelessWidget {
  const MathTex(this.tex, {super.key, this.display = false, this.style, this.prescaled = false});

  final String tex;
  final bool display;

  /// Эх текстийн хэв (хэмжээ, өнгө, дэвсгэр); null бол DefaultTextStyle.
  final TextStyle? style;

  /// [style]-ийн fontSize-д text scale аль хэдийн орсон эсэх (fwfh) — дахин томруулахгүй.
  final bool prescaled;

  @override
  Widget build(BuildContext context) {
    final src = tex.trim();
    if (src.isEmpty) return const SizedBox.shrink();
    final base = DefaultTextStyle.of(context).style.merge(style);
    final color = base.color ?? Theme.of(context).colorScheme.onSurface;
    final size = base.fontSize ?? 16;
    final bg = base.backgroundColor ?? base.background?.color;
    final scale = prescaled ? 1.0 : MediaQuery.textScalerOf(context).scale(size) / size;

    Widget fallback(Object _) => _TexFallback(src, color: color, fontSize: size * scale);

    final math = Math.tex(
      src,
      mathStyle: display ? MathStyle.display : MathStyle.text,
      // KaTeX шиг тод/налуу хэвийг өвлөхгүй (вэб дээр .katex нь font-weight: normal).
      textStyle: TextStyle(color: color, fontSize: size * kMathScale, fontWeight: FontWeight.normal),
      textScaleFactor: scale,
      onErrorFallback: fallback, // зурах үеийн алдаа
    );
    final parsed = math.parseError == null;
    // Задлах алдаатай бол эх бичвэрийг шууд (мөр дотор бол мөр шилжин) харуулна.
    Widget child = parsed ? math : fallback(math.parseError!);
    child = Semantics(label: 'Томьёо: $src', child: ExcludeSemantics(child: child));
    if (bg != null && bg.a > 0) child = DecoratedBox(decoration: BoxDecoration(color: bg), child: child);
    if (!display) return parsed ? _FitWidth(child: child) : child;
    return Padding(
      padding: EdgeInsets.symmetric(vertical: size * scale * 0.4),
      child: Center(
        child: SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          // Налуу үсгийн сүүл, том тэмдгийн ирмэг тайрагдахгүй.
          padding: const EdgeInsets.symmetric(horizontal: 2, vertical: 2),
          child: child,
        ),
      ),
    );
  }
}

/// Задарч чадаагүй томьёо: TeX эх бичвэр monospace-ээр, бүдэг дэвсгэртэй (гэрэл/бараан горимд аль алинд нь).
class _TexFallback extends StatelessWidget {
  const _TexFallback(this.tex, {required this.color, required this.fontSize});
  final String tex;
  final Color color;
  final double fontSize;

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 1),
      decoration: BoxDecoration(color: cs.surfaceContainerHighest, borderRadius: BorderRadius.circular(4)),
      child: Text(
        tex,
        // fontSize-д text scale орсон.
        textScaler: TextScaler.noScaling,
        style: TextStyle(fontFamily: 'monospace', fontSize: fontSize * 0.9, color: color, height: 1.3),
      ),
    );
  }
}

/// Мөр доторх томьёо мөрийн өргөнөөс давбал багтаахаар жижигсгэнэ (FittedBox-оос ялгаатай нь baseline-аа
/// хадгалж, текстийн мөртэй зэрэгцэнэ).
class _FitWidth extends SingleChildRenderObjectWidget {
  const _FitWidth({required super.child});
  @override
  RenderObject createRenderObject(BuildContext context) => _RenderFitWidth();
}

class _RenderFitWidth extends RenderProxyBox {
  double _scale = 1;

  static double _scaleFor(Size natural, BoxConstraints c) =>
      c.hasBoundedWidth && natural.width > c.maxWidth && natural.width > 0 ? c.maxWidth / natural.width : 1;

  Matrix4 get _transform => Matrix4.diagonal3Values(_scale, _scale, 1);

  @override
  void performLayout() {
    final child = this.child;
    if (child == null) {
      size = constraints.smallest;
      return;
    }
    child.layout(const BoxConstraints(), parentUsesSize: true);
    _scale = _scaleFor(child.size, constraints);
    size = constraints.constrain(child.size * _scale);
  }

  @override
  Size computeDryLayout(covariant BoxConstraints constraints) {
    final child = this.child;
    if (child == null) return constraints.smallest;
    final natural = child.getDryLayout(const BoxConstraints());
    return constraints.constrain(natural * _scaleFor(natural, constraints));
  }

  @override
  double? computeDistanceToActualBaseline(TextBaseline baseline) {
    final d = child?.getDistanceToActualBaseline(baseline);
    return d == null ? null : d * _scale;
  }

  @override
  double? computeDryBaseline(covariant BoxConstraints constraints, TextBaseline baseline) {
    final child = this.child;
    if (child == null) return null;
    final d = child.getDryBaseline(const BoxConstraints(), baseline);
    return d == null ? null : d * _scaleFor(child.getDryLayout(const BoxConstraints()), constraints);
  }

  @override
  void paint(PaintingContext context, Offset offset) {
    final child = this.child;
    if (child == null) return;
    if (_scale == 1) {
      layer = null;
      context.paintChild(child, offset);
      return;
    }
    layer = context.pushTransform(
      needsCompositing,
      offset,
      _transform,
      (c, o) => c.paintChild(child, o),
      oldLayer: layer is TransformLayer ? layer as TransformLayer : null,
    );
  }

  @override
  void applyPaintTransform(RenderBox child, Matrix4 transform) => transform.multiply(_transform);

  @override
  bool hitTestChildren(BoxHitTestResult result, {required Offset position}) {
    final child = this.child;
    if (child == null) return false;
    return result.addWithPaintTransform(
      transform: _transform,
      position: position,
      hitTest: (r, p) => child.hitTest(r, position: p),
    );
  }
}
