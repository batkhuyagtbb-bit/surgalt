import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../api/surgalt_api.dart';
import '../../core/config.dart';
import '../../models/lesson.dart';
import '../../nav.dart';
import '../../theme.dart';
import '../../widgets/common.dart';
import 'lesson_scope.dart';

/// Хичээл доторх асуулт (single, multi, text, match) — native. Зурган дээр заах (image) асуулт вэбээр.
class QuizView extends StatefulWidget {
  const QuizView({super.key, required this.block});
  final Block block;
  @override
  State<QuizView> createState() => _QuizViewState();
}

class _QuizViewState extends State<QuizView> {
  final Set<int> _picked = {};
  final _text = TextEditingController();
  late List<int?> _match;
  QuizResult? _result;
  bool _busy = false;
  int _gen = 0; // «Дахин оролдох»-д dropdown-уудыг шинээр үүсгэнэ
  final DateTime _shownAt = DateTime.now();

  Quiz get q => widget.block.quiz!;

  @override
  void initState() {
    super.initState();
    _match = List<int?>.filled(q.left.length, null);
  }

  @override
  void dispose() {
    _text.dispose();
    super.dispose();
  }

  void _reset() => setState(() {
        _result = null;
        _gen++;
        _picked.clear();
        _text.clear();
        _match = List<int?>.filled(q.left.length, null);
      });

  Future<void> _submit() async {
    if (_result != null) {
      _reset();
      return;
    }
    List<int>? answer;
    String? text;
    List<int>? match;
    switch (q.kind) {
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
            ms: DateTime.now().difference(_shownAt).inMilliseconds,
          );
      if (!mounted) return;
      setState(() => _result = r);
      scope.onQuizResult(widget.block.id, r.correct, r.mastered && r.quizTotal > 0);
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
          ]),
          const SizedBox(height: 8),
          Text(q.question, style: Theme.of(context).textTheme.titleMedium),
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
