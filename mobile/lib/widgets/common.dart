import 'dart:async';

import 'package:flutter_svg/flutter_svg.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../core/api_client.dart';
import '../core/config.dart';
import '../theme.dart';

/// Алдааны мессежийг хэрэглэгчид ойлгомжтой болгоно.
String errorText(Object e) {
  if (e is ApiException) return e.message;
  return 'Алдаа гарлаа — дахин оролдоно уу.';
}

void showSnack(BuildContext context, String message, {bool error = false}) {
  final m = ScaffoldMessenger.maybeOf(context);
  if (m == null) return;
  m.hideCurrentSnackBar();
  m.showSnackBar(SnackBar(
    content: Text(message),
    backgroundColor: error ? Theme.of(context).colorScheme.error : null,
  ));
}

/// Контентыг таблет дээр голлуулж, өргөнийг хязгаарлана.
class ContentWidth extends StatelessWidget {
  const ContentWidth({super.key, required this.child, this.maxWidth = kMaxContentWidth});
  final Widget child;
  final double maxWidth;
  @override
  Widget build(BuildContext context) => Center(
        child: ConstrainedBox(constraints: BoxConstraints(maxWidth: maxWidth), child: child),
      );
}

class ErrorView extends StatelessWidget {
  const ErrorView({super.key, required this.error, this.onRetry});
  final Object error;
  final VoidCallback? onRetry;

  @override
  Widget build(BuildContext context) {
    final offline = error is ApiException && (error as ApiException).isNetwork;
    final cs = Theme.of(context).colorScheme;
    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          Icon(offline ? Icons.wifi_off_rounded : Icons.error_outline_rounded, size: 48, color: cs.error),
          const SizedBox(height: 12),
          Text(offline ? 'Холболт алга' : 'Ачаалж чадсангүй',
              style: Theme.of(context).textTheme.titleMedium, textAlign: TextAlign.center),
          const SizedBox(height: 6),
          Text(errorText(error), textAlign: TextAlign.center, style: TextStyle(color: cs.onSurfaceVariant)),
          if (onRetry != null) ...[
            const SizedBox(height: 16),
            FilledButton.icon(onPressed: onRetry, icon: const Icon(Icons.refresh), label: const Text('Дахин оролдох')),
          ],
        ]),
      ),
    );
  }
}

class EmptyView extends StatelessWidget {
  const EmptyView({super.key, required this.icon, required this.title, this.subtitle, this.action});
  final IconData icon;
  final String title;
  final String? subtitle;
  final Widget? action;

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 32),
      child: Column(mainAxisSize: MainAxisSize.min, children: [
        Icon(icon, size: 44, color: cs.primary.withValues(alpha: .7)),
        const SizedBox(height: 12),
        Text(title, style: Theme.of(context).textTheme.titleMedium, textAlign: TextAlign.center),
        if (subtitle != null) ...[
          const SizedBox(height: 6),
          Text(subtitle!, textAlign: TextAlign.center, style: TextStyle(color: cs.onSurfaceVariant)),
        ],
        if (action != null) ...[const SizedBox(height: 16), action!],
      ]),
    );
  }
}

/// Future-ээр ачаалж: ачаалж байна / алдаа (дахин оролдох) / өгөгдөл. Доош татаж сэргээхэд [builder]-ийн
/// `reload`-ийг RefreshIndicator-т өгнө.
class LoadView<T> extends StatefulWidget {
  const LoadView({super.key, required this.load, required this.builder});
  final Future<T> Function() load;
  final Widget Function(BuildContext context, T data, Future<void> Function() reload) builder;

  @override
  State<LoadView<T>> createState() => LoadViewState<T>();
}

class LoadViewState<T> extends State<LoadView<T>> {
  T? _data;
  Object? _error;
  bool _loading = true;
  int _gen = 0;

  @override
  void initState() {
    super.initState();
    reload();
  }

  Future<void> reload() async {
    final gen = ++_gen;
    if (_data == null) setState(() => _loading = true);
    try {
      final d = await widget.load();
      if (!mounted || gen != _gen) return;
      setState(() {
        _data = d;
        _error = null;
        _loading = false;
      });
    } catch (e) {
      if (!mounted || gen != _gen) return;
      setState(() {
        _error = e;
        _loading = false;
      });
      if (_data != null && mounted) showSnack(context, errorText(e), error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final d = _data;
    if (d != null) return widget.builder(context, d, reload);
    if (_loading) return const Center(child: CircularProgressIndicator());
    return ErrorView(error: _error ?? 'error', onRetry: reload);
  }
}

/// Нэр эсвэл зурагтай дугуй аватар.
class Avatar extends StatelessWidget {
  const Avatar({super.key, required this.url, required this.name, this.size = 40});
  final String url;
  final String name;
  final double size;

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final initials = name.trim().isEmpty ? '?' : String.fromCharCode(name.trim().runes.first).toUpperCase();
    final fallback = CircleAvatar(
      radius: size / 2,
      backgroundColor: cs.primaryContainer,
      child: Text(initials, style: TextStyle(color: cs.onPrimaryContainer, fontWeight: FontWeight.w700, fontSize: size * .4)),
    );
    if (url.isEmpty) return ExcludeSemantics(child: fallback);
    final cfg = context.read<AppConfig>();
    return ExcludeSemantics(
      child: ClipOval(
        child: Image.network(
          cfg.resolve(url).toString(),
          width: size,
          height: size,
          fit: BoxFit.cover,
          errorBuilder: (_, _, _) => fallback,
        ),
      ),
    );
  }
}

/// Сургалтын нүүр зураг: t01..t120 → `/static/covers/<id>.svg`, эс бөгөөс гарчгаас өнгөт градиент.
class CourseCover extends StatelessWidget {
  const CourseCover({super.key, required this.cover, required this.title, this.height = 120, this.radius = 12});
  final String cover;
  final String title;
  final double height;
  final double radius;

  static final _coverRe = RegExp(r'^t\d{2,3}$');

  @override
  Widget build(BuildContext context) {
    final h = title.codeUnits.fold<int>(7, (a, c) => (a * 31 + c) & 0x7fffffff);
    final hue = (h % 360).toDouble();
    final grad = Container(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            HSLColor.fromAHSL(1, hue, .55, .35).toColor(),
            HSLColor.fromAHSL(1, (hue + 40) % 360, .6, .5).toColor(),
          ],
        ),
      ),
    );
    Widget child = grad;
    if (_coverRe.hasMatch(cover)) {
      final url = context.read<AppConfig>().resolve('/static/covers/$cover.svg').toString();
      child = Stack(fit: StackFit.expand, children: [
        grad,
        SvgPicture.network(url, fit: BoxFit.cover, placeholderBuilder: (_) => const SizedBox.shrink()),
      ]);
    } else if (cover.isNotEmpty && !cover.startsWith('embed:')) {
      // Багшийн оруулсан зураг (холбоос эсвэл /files/…); ачаалагдахгүй бол градиент үлдэнэ.
      final url = context.read<AppConfig>().resolve(cover).toString();
      child = Stack(fit: StackFit.expand, children: [
        grad,
        Image.network(url, fit: BoxFit.cover, errorBuilder: (_, __, ___) => const SizedBox.shrink()),
      ]);
    }
    return ExcludeSemantics(
      child: ClipRRect(
        borderRadius: BorderRadius.circular(radius),
        child: SizedBox(height: height, width: double.infinity, child: child),
      ),
    );
  }
}

class SectionTitle extends StatelessWidget {
  const SectionTitle(this.text, {super.key, this.trailing});
  final String text;
  final Widget? trailing;
  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.fromLTRB(16, 20, 8, 8),
        child: Row(children: [
          Expanded(
            child: Semantics(
              header: true,
              child: Text(text, style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
            ),
          ),
          ?trailing,
        ]),
      );
}

/// Жижиг шошго (чип) — «Үнэгүй», «Дууссан» г.м.
class Tag extends StatelessWidget {
  const Tag(this.text, {super.key, this.color, this.icon});
  final String text;
  final Color? color;
  final IconData? icon;
  @override
  Widget build(BuildContext context) {
    final c = color ?? Theme.of(context).colorScheme.primary;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(color: c.withValues(alpha: .12), borderRadius: BorderRadius.circular(999)),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        if (icon != null) ...[Icon(icon, size: 14, color: c), const SizedBox(width: 4)],
        Flexible(
          child: Text(text,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(color: c, fontSize: 12, fontWeight: FontWeight.w600)),
        ),
      ]),
    );
  }
}

/// Асинхрон үйлдэлтэй товч: дарахад ачаалж байгааг харуулж, давхар дарахаас сэргийлнэ.
class BusyButton extends StatefulWidget {
  const BusyButton({super.key, required this.onPressed, required this.child, this.icon, this.outlined = false});
  final Future<void> Function()? onPressed;
  final Widget child;
  final Widget? icon;
  final bool outlined;

  @override
  State<BusyButton> createState() => _BusyButtonState();
}

class _BusyButtonState extends State<BusyButton> {
  bool _busy = false;

  Future<void> _run() async {
    if (_busy || widget.onPressed == null) return;
    setState(() => _busy = true);
    try {
      await widget.onPressed!();
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final onTap = widget.onPressed == null || _busy ? null : _run;
    final spinner = const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2));
    final icon = _busy ? spinner : widget.icon;
    if (widget.outlined) {
      return icon == null
          ? OutlinedButton(onPressed: onTap, child: widget.child)
          : OutlinedButton.icon(onPressed: onTap, icon: icon, label: widget.child);
    }
    return icon == null
        ? FilledButton(onPressed: onTap, child: _busy ? spinner : widget.child)
        : FilledButton.icon(onPressed: onTap, icon: icon, label: widget.child);
  }
}

/// Хугацаа тоологч (секунд тутам дахин зурна) — шууд хичээл, хугацаа.
class Ticker extends StatefulWidget {
  const Ticker({super.key, required this.builder, this.period = const Duration(seconds: 30)});
  final WidgetBuilder builder;
  final Duration period;
  @override
  State<Ticker> createState() => _TickerState();
}

class _TickerState extends State<Ticker> {
  Timer? _t;
  @override
  void initState() {
    super.initState();
    _t = Timer.periodic(widget.period, (_) {
      if (mounted) setState(() {});
    });
  }

  @override
  void dispose() {
    _t?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.builder(context);
}
