import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../api/surgalt_api.dart';
import '../../models/misc.dart';
import '../../theme.dart';
import '../../widgets/common.dart';

/// «Миний хамтын ажиллагаа» (GET /api/courses/{id}/my-measure): түвшин, «≈ 75», 5 хэсгийн шатлал, өөрийн 8 хэмжүүр,
/// хамгийн сул хэсгүүдэд 2 хүртэл зөвлөмж. Зөвхөн серверийн өгсөн зүйлийг харуулна (үнэлэгчийн тоо, нэр, тэмдэглэгээ
/// хэзээ ч ирдэггүй). Хэмжих хамтын үйл ажиллагаагүй бол тайлбар ба өөрийн 8 хэмжүүр. Хуучин сервер (404), багш/гишүүн
/// биш (403), тооцоолж байгаа (503) эсвэл ямар нэг алдаа гарвал карт огт харагдахгүй — сургалтын хуудсыг саатуулахгүй.
class MyCollabCard extends StatefulWidget {
  const MyCollabCard({super.key, required this.courseId});
  final String courseId;
  @override
  State<MyCollabCard> createState() => _MyCollabCardState();
}

class _MyCollabCardState extends State<MyCollabCard> {
  MyMeasure? _m;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    MyMeasure? m;
    try {
      m = await context.read<SurgaltApi>().myMeasure(widget.courseId);
    } catch (_) {
      m = null;
    }
    if (mounted && m != null && m.visible) setState(() => _m = m);
  }

  @override
  Widget build(BuildContext context) {
    final m = _m;
    if (m == null) return const SizedBox.shrink();
    return Padding(padding: const EdgeInsets.only(top: 16), child: MyCollabView(m: m));
  }
}

/// Картын харагдац (тестэд шууд ашиглана).
class MyCollabView extends StatelessWidget {
  const MyCollabView({super.key, required this.m});
  final MyMeasure m;

  static const _bandLevels = ['', 'Анхаарах', 'Хөгжиж буй', 'Идэвхтэй', 'Тэргүүлэгч'];

  static Color _bandColor(int band) => band >= 3 ? Brand.success : (band == 2 ? Brand.amberInk : Brand.danger);
  static Color _valColor(int v) => v >= 70 ? Brand.success : (v >= 40 ? Brand.amberInk : Brand.danger);

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    final muted = TextStyle(color: cs.onSurfaceVariant, fontSize: 13);
    return Card(
      key: const ValueKey('my-collab-card'),
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Icon(Icons.diversity_3_outlined, color: cs.primary),
            const SizedBox(width: 8),
            Expanded(
              child: Semantics(
                header: true,
                child: Text('Миний хамтын ажиллагаа', style: tt.titleMedium?.copyWith(fontWeight: FontWeight.w800)),
              ),
            ),
          ]),
          const SizedBox(height: 10),
          // Хэмжих хамтын үйл ажиллагаагүй сургалт: тайлбар + өөрийн 8 хэмжүүр (вэбтэй адил).
          if (!m.applicable)
            Text(m.note.isNotEmpty ? m.note : msgCollabNothing, style: muted)
          else
            Wrap(crossAxisAlignment: WrapCrossAlignment.center, spacing: 10, runSpacing: 6, children: [
            if (m.score != null)
              Text('≈ ${m.score}',
                  style: tt.headlineSmall?.copyWith(fontWeight: FontWeight.w800, color: _valColor(m.score!))),
            Text(m.levelLabel, style: const TextStyle(fontWeight: FontWeight.w700)),
            if (m.confidence.isNotEmpty) Text('Найдвартай байдал: ${m.confidence}', style: muted),
            // Урьдчилсан: хэмжсэн хугацаа 7 хоногоос бага (вэбийн тайлбартай адил утга).
            if (m.provisional) const Tag('7 хоног хүрээгүй — урьдчилсан', color: Brand.amberInk),
          ]),
          if (m.parts.isNotEmpty) ...[
            const SizedBox(height: 12),
            for (final p in m.parts) _part(context, p),
          ],
          if (m.dims.isNotEmpty) ...[
            const SizedBox(height: 12),
            const Text('8 хэмжүүр', style: TextStyle(fontWeight: FontWeight.w700)),
            const SizedBox(height: 4),
            for (var i = 0; i < m.dims.length && i < 8; i++) _dim(context, i),
            if (m.learnIndex >= 0) ...[
              const SizedBox(height: 4),
              Text('Суралцахуйн оноо: ${m.learnIndex}', style: const TextStyle(fontWeight: FontWeight.w600)),
            ],
          ],
          if (m.tips.isNotEmpty) ...[
            const SizedBox(height: 12),
            for (final t in m.tips)
              Padding(
                padding: const EdgeInsets.only(bottom: 6),
                child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  const Icon(Icons.lightbulb_outline, size: 18, color: Brand.amberInk),
                  const SizedBox(width: 8),
                  Expanded(child: Text(t)),
                ]),
              ),
          ],
        ]),
      ),
    );
  }

  /// Хэсэг: нэр, 4 шатлалт зурвас (0 — «—»), «Найзуудын үнэлгээ» цуглаагүй бол серверийн тайлбар.
  Widget _part(BuildContext context, MyCollabPart p) {
    final cs = Theme.of(context).colorScheme;
    final c = _bandColor(p.band);
    final missing = p.band <= 0;
    final label = missing ? '—' : (p.score != null ? '≈ ${p.score}' : _bandLevels[p.band]);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Semantics(
        label: '${p.title}: ${missing ? (p.note.isNotEmpty ? p.note : '—') : _bandLevels[p.band]}',
        excludeSemantics: true,
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Expanded(child: Text(p.title, maxLines: 2, overflow: TextOverflow.ellipsis)),
            const SizedBox(width: 8),
            Text(label, style: TextStyle(fontWeight: FontWeight.w700, color: missing ? cs.onSurfaceVariant : c)),
          ]),
          const SizedBox(height: 4),
          Row(children: [
            for (var i = 1; i <= 4; i++) ...[
              Expanded(
                child: Container(
                  height: 6,
                  decoration: BoxDecoration(
                    color: !missing && i <= p.band ? c : cs.onSurface.withValues(alpha: .1),
                    borderRadius: BorderRadius.circular(3),
                  ),
                ),
              ),
              if (i < 4) const SizedBox(width: 3),
            ],
          ]),
          if (missing && p.note.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(top: 2),
              child: Text(p.note, style: TextStyle(color: cs.onSurfaceVariant, fontSize: 12)),
            ),
        ]),
      ),
    );
  }

  Widget _dim(BuildContext context, int i) {
    final cs = Theme.of(context).colorScheme;
    final v = m.dims[i];
    final name = i < m.dimNames.length ? m.dimNames[i] : '';
    final title = measureDimTitles[name] ?? (name.isNotEmpty ? name : '${i + 1}');
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 2),
      child: Row(children: [
        SizedBox(width: 130, child: Text(title, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13))),
        Expanded(
          child: ClipRRect(
            borderRadius: BorderRadius.circular(4),
            child: LinearProgressIndicator(
              value: v < 0 ? 0 : v.clamp(0, 100) / 100,
              minHeight: 6,
              color: v < 0 ? null : _valColor(v),
              backgroundColor: cs.onSurface.withValues(alpha: .1),
            ),
          ),
        ),
        SizedBox(
          width: 36,
          child: Text(v < 0 ? '—' : '$v',
              textAlign: TextAlign.right, style: TextStyle(fontSize: 13, color: v < 0 ? cs.onSurfaceVariant : null)),
        ),
      ]),
    );
  }
}
