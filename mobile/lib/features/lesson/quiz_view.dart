import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../api/surgalt_api.dart';
import '../../core/config.dart';
import '../../models/lesson.dart';
import '../../nav.dart';
import '../../theme.dart';
import '../../widgets/common.dart';
import 'lesson_scope.dart';

/// Хичээл доторх асуулт (single, multi, text, match, order, fill, group) — native. Зурган дээр заах (image) асуулт вэбээр.
/// Сэжүүртэй асуултад буруу хариулахад зөв хариу гарахгүй — сэжүүр гарч, дахин оролдоно.
class QuizView extends StatefulWidget {
  const QuizView({super.key, required this.block, this.onDone});
  final Block block;

  /// Эцсийн хариу (зөв эсвэл зөв хариултыг харуулсан) ирэхэд — видеон доторх асуултын цонхонд.
  final VoidCallback? onDone;
  @override
  State<QuizView> createState() => _QuizViewState();
}

class _QuizViewState extends State<QuizView> {
  final Set<int> _picked = {};
  final _text = TextEditingController();
  late List<int?> _match;
  late List<int> _order; // order: одоогийн байрлал дахь (харагдаж буй) индексүүд
  late List<TextEditingController> _fills;
  late List<int?> _groups;
  int _tries = 0;
  String? _hint;
  int _hintsLeft = 0;
  QuizResult? _result;
  bool _busy = false;
  int _gen = 0; // «Дахин оролдох»-д dropdown-уудыг шинээр үүсгэнэ
  final DateTime _shownAt = DateTime.now();

  Quiz get q => widget.block.quiz!;

  @override
  void initState() {
    super.initState();
    _match = List<int?>.filled(q.left.length, null);
    _order = [for (var i = 0; i < q.options.length; i++) i];
    _fills = [for (var i = 0; i < q.blanks; i++) TextEditingController()];
    _groups = List<int?>.filled(q.options.length, null);
  }

  @override
  void dispose() {
    _text.dispose();
    for (final c in _fills) {
      c.dispose();
    }
    super.dispose();
  }

  void _reset() => setState(() {
        _result = null;
        _gen++;
        _picked.clear();
        _text.clear();
        _match = List<int?>.filled(q.left.length, null);
        _order = [for (var i = 0; i < q.options.length; i++) i];
        for (final c in _fills) {
          c.clear();
        }
        _groups = List<int?>.filled(q.options.length, null);
        _tries = 0;
        _hint = null;
      });

  void _move(int p, int d) => setState(() {
        final x = _order[p];
        _order[p] = _order[p + d];
        _order[p + d] = x;
      });

  Future<void> _submit() async {
    if (_result != null) {
      _reset();
      return;
    }
    List<int>? answer;
    String? text;
    List<int>? match;
    List<int>? order;
    List<String>? fills;
    List<int>? groups;
    switch (q.kind) {
      case 'order':
        order = List.of(_order);
      case 'fill':
        if (_fills.every((c) => c.text.trim().isEmpty)) return _empty();
        fills = [for (final c in _fills) c.text.trim()];
      case 'group':
        if (_groups.every((x) => x == null)) return _empty();
        groups = [for (final x in _groups) x ?? -1];
      case 'text':
        if (_text.text.trim().isEmpty) return _empty();
        text = _text.text.trim();
      case 'match':
        if (_match.any((x) => x == null)) return _empty();
        match = [for (final x in _match) x!];
      default:
        if (_picked.isEmpty) return _empty();
        answer = _picked.toList()..sort();
    }
    final scope = LessonScope.of(context);
    setState(() => _busy = true);
    try {
      final r = await context.read<SurgaltApi>().answerQuiz(
            scope.courseId,
            scope.lessonId,
            widget.block.id,
            answer: answer,
            text: text,
            match: match,
            order: order,
            fills: fills,
            groups: groups,
            tries: _tries,
            ms: DateTime.now().difference(_shownAt).inMilliseconds,
          );
      if (!mounted) return;
      if (r.retry) {
        setState(() {
          _hint = r.hint;
          _hintsLeft = r.hintsLeft;
          _tries++;
        });
        scope.onQuizResult(widget.block.id, false, false);
        return;
      }
      setState(() {
        _result = r;
        _hint = null;
        _tries = 0;
      });
      scope.onQuizResult(widget.block.id, r.correct, r.mastered && r.quizTotal > 0);
      widget.onDone?.call();
    } catch (e) {
      if (mounted) showSnack(context, errorText(e), error: true);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  void _empty() => showSnack(context, 'Хариултаа сонгоно уу');

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final scope = LessonScope.of(context);
    final prev = scope.quizProgress[widget.block.id];
    final r = _result;
    final cfg = context.read<AppConfig>();
    if (!q.nativeSupported) {
      return Card(
        child: ListTile(
          leading: const Icon(Icons.touch_app_outlined),
          title: Text(q.question.isEmpty ? 'Зурган дээр заах асуулт' : q.question),
          subtitle: const Text('Энэ төрлийн асуултад вэбээр хариулна.'),
          trailing: const Icon(Icons.open_in_new),
          onTap: () => openWeb(context, scope.webPath),
        ),
      );
    }
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Wrap(spacing: 8, runSpacing: 6, crossAxisAlignment: WrapCrossAlignment.center, children: [
            Row(mainAxisSize: MainAxisSize.min, children: [
              Icon(Icons.quiz_outlined, color: cs.primary, size: 20),
              const SizedBox(width: 6),
              Flexible(
                child: Text(_kindLabel(q.kind), style: TextStyle(color: cs.primary, fontWeight: FontWeight.w600, fontSize: 13)),
              ),
            ]),
            if (prev != null && r == null)
              Tag(prev ? '✓ Өмнө нь зөв хариулсан' : 'Өмнөх хариулт буруу — дахин оролдоорой',
                  color: prev ? Brand.success : Brand.amberInk),
            if (q.levelName.isNotEmpty)
              Tag('📶 ${q.levelName}',
                  color: q.level == 'hard'
                      ? Brand.danger
                      : q.level == 'easy'
                          ? Brand.success
                          : Brand.amberInk),
            if (q.hintN > 0 && r == null) Tag('💡 ${q.hintN} сэжүүртэй', color: Brand.amberInk),
          ]),
          const SizedBox(height: 8),
          Text(q.kind == 'fill' ? q.question.replaceAll('[[ ]]', '_____') : q.question, style: Theme.of(context).textTheme.titleMedium),
          if (q.image.isNotEmpty) ...[
            const SizedBox(height: 8),
            ClipRRect(
              borderRadius: BorderRadius.circular(10),
              child: Image.network(cfg.resolve(q.image).toString(), errorBuilder: (_, _, _) => const SizedBox.shrink()),
            ),
          ],
          const SizedBox(height: 8),
          ..._answerArea(r),
          const SizedBox(height: 10),
          Row(children: [
            FilledButton(
              onPressed: _busy ? null : _submit,
              child: _busy
                  ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
                  : Text(r == null ? 'Шалгах' : 'Дахин оролдох'),
            ),
          ]),
          if (r == null && _hint != null) ...[
            const SizedBox(height: 10),
            Semantics(
              liveRegion: true,
              child: Text(
                '✗ Буруу — сэжүүрийг уншаад дахин оролдоорой${_hintsLeft > 0 ? ' (өөр $_hintsLeft сэжүүр бий)' : ''}',
                style: TextStyle(color: cs.error, fontWeight: FontWeight.w700),
              ),
            ),
            const SizedBox(height: 6),
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(color: cs.primary.withValues(alpha: .07), borderRadius: BorderRadius.circular(10)),
              child: Text('💡 Сэжүүр: $_hint'),
            ),
          ],
          if (r != null) ...[
            const SizedBox(height: 10),
            Semantics(
              liveRegion: true,
              child: Text(
                '${r.correct ? '✓ Зөв! Сайн ажиллалаа' : '✗ Энэ удаад буруу — зөв хариултыг ногооноор харууллаа'}'
                '${r.quizTotal > 0 ? ' · Асуулт ${r.quizCorrect}/${r.quizTotal}' : ''}',
                style: TextStyle(color: r.correct ? Brand.success : cs.error, fontWeight: FontWeight.w700),
              ),
            ),
            if (r.explain.isNotEmpty) ...[
              const SizedBox(height: 6),
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(color: cs.primary.withValues(alpha: .07), borderRadius: BorderRadius.circular(10)),
                child: Text('💡 ${r.explain}'),
              ),
            ],
          ],
        ]),
      ),
    );
  }

  String _kindLabel(String k) => switch (k) {
        'multi' => 'Олон сонголттой асуулт',
        'text' => 'Бичгээр хариулах асуулт',
        'match' => 'Харгалзуулах асуулт',
        'order' => 'Зөв дараалалд оруулах асуулт',
        'fill' => 'Хоосон зай нөхөх асуулт',
        'group' => 'Ангилах асуулт',
        _ => 'Нэг сонголттой асуулт',
      };

  List<Widget> _answerArea(QuizResult? r) {
    switch (q.kind) {
      case 'text':
        return [
          TextField(
            controller: _text,
            enabled: r == null,
            decoration: const InputDecoration(hintText: 'Хариултаа бичнэ үү'),
            onSubmitted: (_) => _submit(),
          ),
          if (r != null && !r.correct && r.answers.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(top: 6),
              child: Text('Зөв хариулт: ${r.answers.join(', ')}', style: const TextStyle(color: Brand.success, fontWeight: FontWeight.w600)),
            ),
        ];
      case 'match':
        return [
          for (var i = 0; i < q.left.length; i++)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 4),
              child: LayoutBuilder(builder: (context, box) {
                final narrow = box.maxWidth < 420;
                final left = Text(q.left[i], style: const TextStyle(fontWeight: FontWeight.w600));
                final dd = DropdownButtonFormField<int>(
                  key: ValueKey('m$i-$_gen'),
                  initialValue: _match[i],
                  isExpanded: true,
                  decoration: InputDecoration(
                    isDense: true,
                    hintText: 'Сонгох',
                    helperText: (r != null && r.match.length > i && r.match[i] != _match[i] && r.match[i] < q.right.length)
                        ? 'Зөв: ${q.right[r.match[i]]}'
                        : null,
                    helperStyle: const TextStyle(color: Brand.success, fontWeight: FontWeight.w600),
                  ),
                  items: [
                    for (var j = 0; j < q.right.length; j++)
                      DropdownMenuItem(value: j, child: Text(q.right[j], overflow: TextOverflow.ellipsis)),
                  ],
                  onChanged: r != null ? null : (v) => setState(() => _match[i] = v),
                );
                return narrow
                    ? Column(crossAxisAlignment: CrossAxisAlignment.start, children: [left, const SizedBox(height: 4), dd])
                    : Row(children: [Expanded(child: left), const SizedBox(width: 10), Expanded(child: dd)]);
              }),
            ),
        ];
      case 'order':
        return [
          for (var p = 0; p < _order.length; p++)
            ListTile(
              key: ValueKey('o${_order[p]}'),
              contentPadding: EdgeInsets.zero,
              dense: true,
              leading: Text('${p + 1}.', style: const TextStyle(fontWeight: FontWeight.w700)),
              title: Text(
                q.options[_order[p]],
                style: TextStyle(
                  color: r == null ? null : (r.order.length > p && r.order[p] == _order[p] ? Brand.success : Theme.of(context).colorScheme.error),
                ),
              ),
              trailing: r != null
                  ? null
                  : Row(mainAxisSize: MainAxisSize.min, children: [
                      IconButton(tooltip: 'Дээш зөөх', icon: const Icon(Icons.arrow_upward), onPressed: p == 0 ? null : () => _move(p, -1)),
                      IconButton(
                          tooltip: 'Доош зөөх',
                          icon: const Icon(Icons.arrow_downward),
                          onPressed: p == _order.length - 1 ? null : () => _move(p, 1)),
                    ]),
            ),
          if (r != null && !r.correct && r.order.length == q.options.length && r.order.every((i) => i >= 0 && i < q.options.length))
            Padding(
              padding: const EdgeInsets.only(top: 6),
              child: Text('Зөв дараалал: ${[for (final i in r.order) q.options[i]].join(' → ')}',
                  style: const TextStyle(color: Brand.success, fontWeight: FontWeight.w600)),
            ),
        ];
      case 'fill':
        return [
          for (var i = 0; i < _fills.length; i++)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 4),
              child: TextField(
                controller: _fills[i],
                enabled: r == null,
                decoration: InputDecoration(
                  isDense: true,
                  labelText: '${i + 1}-р хоосон зай',
                  helperText: (r != null && !r.correct && r.fills.length > i) ? 'Зөв: ${r.fills[i]}' : null,
                  helperStyle: const TextStyle(color: Brand.success, fontWeight: FontWeight.w600),
                ),
              ),
            ),
        ];
      case 'group':
        return [
          for (var i = 0; i < q.options.length; i++)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 4),
              child: LayoutBuilder(builder: (context, box) {
                final narrow = box.maxWidth < 420;
                final item = Text(q.options[i], style: const TextStyle(fontWeight: FontWeight.w600));
                final dd = DropdownButtonFormField<int>(
                  key: ValueKey('g$i-$_gen'),
                  initialValue: _groups[i],
                  isExpanded: true,
                  decoration: InputDecoration(
                    isDense: true,
                    hintText: 'Ангилал',
                    helperText: (r != null && r.groups.length > i && r.groups[i] != _groups[i] && r.groups[i] >= 0 && r.groups[i] < q.left.length)
                        ? 'Зөв: ${q.left[r.groups[i]]}'
                        : null,
                    helperStyle: const TextStyle(color: Brand.success, fontWeight: FontWeight.w600),
                  ),
                  items: [
                    for (var j = 0; j < q.left.length; j++) DropdownMenuItem(value: j, child: Text(q.left[j], overflow: TextOverflow.ellipsis)),
                  ],
                  onChanged: r != null ? null : (v) => setState(() => _groups[i] = v),
                );
                return narrow
                    ? Column(crossAxisAlignment: CrossAxisAlignment.start, children: [item, const SizedBox(height: 4), dd])
                    : Row(children: [Expanded(child: item), const SizedBox(width: 10), Expanded(child: dd)]);
              }),
            ),
        ];
      default:
        final multi = q.kind == 'multi';
        return [
          for (var i = 0; i < q.options.length; i++) _option(i, multi, r),
        ];
    }
  }

  Widget _option(int i, bool multi, QuizResult? r) {
    final picked = _picked.contains(i);
    final correct = r != null && r.answer.contains(i);
    final wrong = r != null && picked && !correct;
    final color = correct ? Brand.success : (wrong ? Theme.of(context).colorScheme.error : null);
    final onChanged = r != null
        ? null
        : (bool? v) => setState(() {
              if (multi) {
                (v ?? false) ? _picked.add(i) : _picked.remove(i);
              } else {
                _picked
                  ..clear()
                  ..add(i);
              }
            });
    final title = Text(q.options[i], style: TextStyle(color: color, fontWeight: correct ? FontWeight.w700 : null));
    final secondary = correct ? const Icon(Icons.check_circle, color: Brand.success) : (wrong ? Icon(Icons.cancel, color: color) : null);
    if (multi) {
      return CheckboxListTile(
        value: picked,
        onChanged: onChanged,
        title: title,
        secondary: secondary,
        controlAffinity: ListTileControlAffinity.leading,
        contentPadding: EdgeInsets.zero,
        dense: true,
      );
    }
    return ListTile(
      contentPadding: EdgeInsets.zero,
      dense: true,
      leading: Icon(picked ? Icons.radio_button_checked : Icons.radio_button_unchecked,
          color: picked ? Theme.of(context).colorScheme.primary : null),
      title: title,
      trailing: secondary,
      selected: picked,
      onTap: onChanged == null ? null : () => onChanged(true),
    );
  }
}
