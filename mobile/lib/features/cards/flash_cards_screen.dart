import 'dart:math';

import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../api/surgalt_api.dart';
import '../../core/config.dart';
import '../../models/home.dart';
import '../../models/misc.dart';
import '../../nav.dart';
import '../../theme.dart';
import '../../widgets/common.dart';

const _fcMax = 100;
final _lessonIdRe = RegExp(r'^[0-9a-f]{24}$');

/// Flash card давталтын үр дүнгээс POST /api/me/story-view-ийн бие (вэбийн logView-тэй ижил дүрэм):
/// карт давтсан хичээлүүд түрүүнд, дараа нь хүрсэн картын хичээлүүд; 20 хүртэл; slides/total 1–500.
({List<String> lessons, int slides, int total, Map<String, ({int seen, int known})> cards})? storyViewBody({
  required List<FlashCard> deck,
  required int reached,
  required Map<int, bool> graded,
}) {
  if (deck.isEmpty) return null;
  final cards = <String, ({int seen, int known})>{};
  graded.forEach((i, ok) {
    if (i < 0 || i >= deck.length) return;
    final lid = deck[i].lessonId;
    if (!_lessonIdRe.hasMatch(lid)) return;
    final c = cards[lid] ?? (seen: 0, known: 0);
    if (c.seen < 500) cards[lid] = (seen: c.seen + 1, known: c.known + (ok ? 1 : 0));
  });
  final touched = <String>[];
  for (var k = 0; k <= reached && k < deck.length; k++) {
    final lid = deck[k].lessonId;
    if (_lessonIdRe.hasMatch(lid) && !touched.contains(lid)) touched.add(lid);
  }
  for (final lid in cards.keys) {
    if (!touched.contains(lid)) touched.add(lid);
  }
  final lessons = [...cards.keys.where(touched.contains), ...touched.where((x) => !cards.containsKey(x))].take(20).toList();
  if (lessons.isEmpty) return null;
  return (
    lessons: lessons,
    slides: min(min(reached + 1, deck.length), 500),
    total: min(deck.length, 500),
    cards: {for (final e in cards.entries) if (lessons.contains(e.key)) e.key: e.value},
  );
}

class _Deck {
  _Deck(this.cards, this.due);
  final List<FlashCard> cards;
  final List<ReviewDue> due;
}

/// 🃏 Flash card: нүүр — асуулт, дарж эргүүлэхэд — санах хэсэг; «Санасан / Санасангүй».
class FlashCardsScreen extends StatelessWidget {
  const FlashCardsScreen({super.key});

  Future<_Deck> _load(BuildContext context) async {
    final api = context.read<SurgaltApi>();
    final dueF = api.reviewsDue().catchError((Object _) => <ReviewDue>[]);
    final stories = await api.notes();
    final cards = <FlashCard>[
      for (final s in stories)
        for (final n in s.notes)
          if (n.isCard) FlashCard(note: n, story: s),
    ]..shuffle();
    return _Deck(cards.take(_fcMax).toList(), await dueF);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Flash card')),
      body: LoadView<_Deck>(
        load: () => _load(context),
        builder: (context, d, reload) => d.cards.isEmpty
            ? RefreshIndicator(
                onRefresh: reload,
                child: ListView(physics: const AlwaysScrollableScrollPhysics(), children: const [
                  EmptyView(
                    icon: Icons.style_outlined,
                    title: '🃏 Давтах flash card одоогоор алга байна',
                    subtitle: 'Хичээл үзэхдээ текстээ тодруулаад «асуулт, санах хэсэг» нэмбэл энд карт болж харагдана.',
                  ),
                ]),
              )
            : _Review(deck: d),
      ),
    );
  }
}

class _Review extends StatefulWidget {
  const _Review({required this.deck});
  final _Deck deck;
  @override
  State<_Review> createState() => _ReviewState();
}

class _ReviewState extends State<_Review> {
  int _i = 0;
  int _reached = 0;
  bool _flipped = false;
  bool _done = false;
  final Map<int, bool> _graded = {};
  bool _reported = false;
  late final SurgaltApi _api;

  List<FlashCard> get cards => widget.deck.cards;

  @override
  void initState() {
    super.initState();
    _api = context.read<SurgaltApi>();
  }

  @override
  void dispose() {
    _report();
    super.dispose();
  }

  /// Багшийн статистикт (story-view) ба давтах сануулгыг хаахад (reviews/{lid}/done) нэг удаа илгээнэ.
  void _report() {
    if (_reported) return;
    _reported = true;
    final body = storyViewBody(deck: cards, reached: _reached, graded: _graded);
    if (body != null) {
      _api
          .storyView(lessons: body.lessons, slides: body.slides, total: body.total, review: true, cards: body.cards)
          .catchError((Object _) {});
    }
    final reviewed = {for (final i in _graded.keys) cards[i].lessonId};
    for (final r in widget.deck.due) {
      if (reviewed.contains(r.lessonId)) _api.reviewDone(r.lessonId).catchError((Object _) {});
    }
  }

  void _grade(bool ok) {
    setState(() {
      _graded[_i] = ok;
      if (_i < cards.length - 1) {
        _i++;
        _reached = max(_reached, _i);
        _flipped = false;
      } else {
        _done = true;
      }
    });
    if (_done) _report();
  }

  void _restart() {
    setState(() {
      _graded.clear();
      _i = 0;
      _reached = 0;
      _flipped = false;
      _done = false;
      _reported = false;
      cards.shuffle();
    });
  }

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    if (_done) {
      final known = _graded.values.where((x) => x).length;
      return Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            const Text('🎉', style: TextStyle(fontSize: 56)),
            const SizedBox(height: 8),
            Text('Сайн ажиллалаа!', style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
            const SizedBox(height: 8),
            Text('${cards.length} картаа давтлаа.\nТогтмол давтах тусам удаан тогтооно 💡', textAlign: TextAlign.center),
            const SizedBox(height: 12),
            Text('😊 $known санасан   ·   😕 ${_graded.length - known} санаагүй',
                style: const TextStyle(fontWeight: FontWeight.w700)),
            const SizedBox(height: 20),
            FilledButton.icon(onPressed: _restart, icon: const Icon(Icons.replay), label: const Text('Дахин давтах')),
            const SizedBox(height: 8),
            TextButton(onPressed: () => Navigator.of(context).maybePop(), child: const Text('Хаах')),
          ]),
        ),
      );
    }
    final c = cards[_i];
    final n = c.note;
    final cfg = context.read<AppConfig>();
    final from = n.kind.isNotEmpty ? '${n.kind == 'time' ? '▶' : '📄'} ${n.text}' : (n.text.trim() != n.answer.trim() ? n.text : '');
    return SafeArea(
      child: ContentWidth(
        maxWidth: 560,
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(children: [
            Row(children: [
              Expanded(
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(6),
                  child: LinearProgressIndicator(value: (_i + 1) / cards.length, minHeight: 6),
                ),
              ),
              const SizedBox(width: 10),
              Text('${_i + 1}/${cards.length}', style: const TextStyle(fontWeight: FontWeight.w600)),
            ]),
            const SizedBox(height: 8),
            Text(c.story.title, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(color: cs.onSurfaceVariant)),
            const SizedBox(height: 12),
            Expanded(
              child: Semantics(
                button: true,
                label: _flipped ? 'Санах хэсэг: ${n.answer}' : 'Асуулт: ${n.question}. Хариуг харахын тулд дарна уу',
                excludeSemantics: true,
                child: GestureDetector(
                  onTap: () => setState(() => _flipped = !_flipped),
                  child: AnimatedSwitcher(
                    duration: const Duration(milliseconds: 280),
                    transitionBuilder: (child, a) => ScaleTransition(scale: Tween(begin: .92, end: 1.0).animate(a), child: FadeTransition(opacity: a, child: child)),
                    child: Container(
                      key: ValueKey('$_i-$_flipped'),
                      width: double.infinity,
                      padding: const EdgeInsets.all(20),
                      decoration: BoxDecoration(
                        color: _flipped ? Brand.highlight(n.color).withValues(alpha: .35) : cs.surface,
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(color: _flipped ? Brand.orange : cs.outlineVariant, width: 2),
                      ),
                      child: SingleChildScrollView(
                        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Text(_flipped ? '💡 Санах хэсэг' : '❓ Асуулт',
                              style: TextStyle(color: cs.primary, fontWeight: FontWeight.w700)),
                          const SizedBox(height: 14),
                          Text(_flipped ? n.answer : n.question,
                              style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w600)),
                          if (_flipped && n.image.isNotEmpty) ...[
                            const SizedBox(height: 12),
                            ClipRRect(
                              borderRadius: BorderRadius.circular(10),
                              child: Image.network(cfg.resolve(n.image).toString(), errorBuilder: (_, _, _) => const SizedBox.shrink()),
                            ),
                          ],
                          if (_flipped && from.trim().isNotEmpty) ...[
                            const SizedBox(height: 12),
                            Text(n.kind.isEmpty ? '📖 $from' : from,
                                maxLines: 4, overflow: TextOverflow.ellipsis, style: TextStyle(color: cs.onSurfaceVariant)),
                          ],
                          if (!_flipped) ...[
                            const SizedBox(height: 24),
                            Text('👆 Дарж эргүүлнэ', style: TextStyle(color: cs.onSurfaceVariant)),
                          ],
                        ]),
                      ),
                    ),
                  ),
                ),
              ),
            ),
            const SizedBox(height: 14),
            if (_flipped)
              Row(children: [
                Expanded(
                  child: OutlinedButton(onPressed: () => _grade(false), child: const Text('😕 Санасангүй')),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: FilledButton(onPressed: () => _grade(true), child: const Text('😊 Санасан')),
                ),
              ])
            else
              Row(children: [
                Expanded(
                  child: FilledButton.tonal(onPressed: () => setState(() => _flipped = true), child: const Text('Хариуг харах')),
                ),
              ]),
            if (c.story.url.isNotEmpty) ...[
              const SizedBox(height: 4),
              TextButton(
                onPressed: () => openLink(context, c.story.url),
                child: Text(c.story.kind == 'book' ? 'Ном руу очих' : 'Хичээл рүү очих'),
              ),
            ],
          ]),
        ),
      ),
    );
  }
}
