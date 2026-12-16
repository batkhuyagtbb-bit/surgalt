import 'dart:async';

import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../api/surgalt_api.dart';
import '../../core/format.dart';
import '../../core/session.dart';
import '../../models/misc.dart';
import '../../nav.dart';
import '../../theme.dart';
import '../../widgets/common.dart';

String _studio(BuildContext context, [String hash = '']) {
  final u = context.read<Session>().user?.username ?? '';
  return '/t/$u$hash';
}

/// Багшийн «Миний сургалтууд» (GET /api/me/courses?shared=1).
class TeacherCoursesScreen extends StatelessWidget {
  const TeacherCoursesScreen({super.key});
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Миний сургалтууд'),
        actions: [
          IconButton(
            tooltip: 'Шинэ сургалт (студи)',
            icon: const Icon(Icons.add),
            onPressed: () => openWeb(context, _studio(context, '#courses'), title: 'Студи'),
          ),
        ],
      ),
      body: LoadView<List<MyCourse>>(
        load: () => context.read<SurgaltApi>().myCourses(),
        builder: (context, list, reload) => RefreshIndicator(
          onRefresh: reload,
          child: ContentWidth(
            child: list.isEmpty
                ? ListView(physics: const AlwaysScrollableScrollPhysics(), children: [
                    EmptyView(
                      icon: Icons.school_outlined,
                      title: 'Одоогоор сургалтгүй',
                      subtitle: 'Студид шинэ сургалт үүсгээд хичээлээ оруулаарай.',
                      action: FilledButton(
                        onPressed: () => openWeb(context, _studio(context, '#courses'), title: 'Студи'),
                        child: const Text('Студи нээх'),
                      ),
                    ),
                  ])
                : ListView.builder(
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: const EdgeInsets.symmetric(vertical: 8),
                    itemCount: list.length,
                    itemBuilder: (context, i) {
                      final m = list[i];
                      final c = m.course;
                      return ListTile(
                        leading: SizedBox(width: 64, child: CourseCover(cover: c.cover, title: c.title, height: 44, radius: 8)),
                        title: Text(c.title, maxLines: 2, overflow: TextOverflow.ellipsis),
                        subtitle: Text([
                          c.published ? 'Нийтэлсэн' : 'Ноорог',
                          '${c.lessonCount} хичээл',
                          money(c.price),
                          if (m.shared && m.orgName.isNotEmpty) m.orgName,
                        ].join(' · ')),
                        trailing: const Icon(Icons.chevron_right),
                        onTap: () => context.push('/teacher/course/${c.id}'),
                      );
                    },
                  ),
          ),
        ),
      ),
    );
  }
}

/// Багшийн сургалтын хичээлүүд (GET /api/me/courses/{id}) + журнал, тэмдэглэлийн статистик руу.
class TeacherCourseScreen extends StatelessWidget {
  const TeacherCourseScreen({super.key, required this.courseId});
  final String courseId;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Сургалт (багш)'),
        actions: [
          IconButton(
            tooltip: 'Студид засах',
            icon: const Icon(Icons.edit_outlined),
            onPressed: () => openWeb(context, _studio(context, '#course=$courseId'), title: 'Студи'),
          ),
        ],
      ),
      body: LoadView<MyCourseDetail>(
        load: () => context.read<SurgaltApi>().myCourse(courseId),
        builder: (context, d, reload) {
          final c = d.course;
          final cs = Theme.of(context).colorScheme;
          final lessons = [...d.lessons]..sort((a, b) => a.position.compareTo(b.position));
          return RefreshIndicator(
            onRefresh: reload,
            child: ContentWidth(
              child: ListView(physics: const AlwaysScrollableScrollPhysics(), padding: const EdgeInsets.only(bottom: 32), children: [
                Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    CourseCover(cover: c.cover, title: c.title, height: 120),
                    const SizedBox(height: 12),
                    Text(c.title, style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
                    const SizedBox(height: 8),
                    Wrap(spacing: 8, runSpacing: 8, children: [
                      Tag(c.published ? 'Нийтэлсэн' : 'Ноорог', color: c.published ? Brand.success : Brand.amberInk),
                      Tag(money(c.price)),
                      Tag('${lessons.length} хичээл'),
                      Tag('${fmtNumber(c.views)} үзэлт', icon: Icons.visibility_outlined),
                      if (d.accessCode.isNotEmpty) Tag('Нууц үг: ${d.accessCode}', icon: Icons.key_outlined),
                    ]),
                    const SizedBox(height: 14),
                    Wrap(spacing: 8, runSpacing: 8, children: [
                      FilledButton.icon(
                        onPressed: () => context.push('/teacher/course/$courseId/journal'),
                        icon: const Icon(Icons.table_chart_outlined),
                        label: const Text('Журнал'),
                      ),
                      OutlinedButton.icon(
                        onPressed: () => context.push('/teacher/course/$courseId/notes'),
                        icon: const Icon(Icons.sticky_note_2_outlined),
                        label: const Text('Тэмдэглэлийн статистик'),
                      ),
                      OutlinedButton.icon(
                        onPressed: () => context.push('/course/$courseId'),
                        icon: const Icon(Icons.visibility_outlined),
                        label: const Text('Суралцагчаар харах'),
                      ),
                      OutlinedButton.icon(
                        onPressed: () => context.push('/course/$courseId/chat'),
                        icon: const Icon(Icons.groups_outlined),
                        label: const Text('Бүлэг чат'),
                      ),
                    ]),
                  ]),
                ),
                const SectionTitle('Хичээлүүд'),
                if (lessons.isEmpty)
                  const EmptyView(icon: Icons.playlist_add, title: 'Хичээл алга', subtitle: 'Студид хичээл нэмнэ үү.'),
                for (var i = 0; i < lessons.length; i++)
                  ListTile(
                    leading: CircleAvatar(child: Text('${i + 1}')),
                    title: Text(lessons[i].title, maxLines: 2, overflow: TextOverflow.ellipsis),
                    subtitle: Text([
                      if (lessons[i].section.isNotEmpty) lessons[i].section,
                      if (lessons[i].exam != null) 'Шалгалт',
                      if (lessons[i].isAssignment) 'Даалгавар',
                      if (lessons[i].isFree) 'Үнэгүй',
                      if (lessons[i].hidden) 'Нуусан',
                      '${lessons[i].blocks.length} хэсэг',
                      if ((d.comments[lessons[i].id] ?? 0) > 0) '💬 ${d.comments[lessons[i].id]}',
                    ].join(' · '), style: TextStyle(color: lessons[i].hidden ? cs.onSurfaceVariant : null)),
                    trailing: const Icon(Icons.chevron_right),
                    onTap: () => context.push('/course/$courseId/lesson/${lessons[i].id}'),
                  ),
              ]),
            ),
          );
        },
      ),
    );
  }
}

/// Журнал (багшид): суралцагч × хичээл хүснэгт — нэр ба «Нэгдсэн /X» багана бэхлэгдсэн, бусад нь хэвтээ гүйлгэгдэнэ.
/// Дүнг зөвхөн сервер тооцно; апп харуулж, «Нэгдсэн хувь»-ийг (тохиргооны out_of) л өөрчилнө. Бусад засвар вэбээр.
class JournalScreen extends StatefulWidget {
  const JournalScreen({super.key, required this.courseId});
  final String courseId;
  @override
  State<JournalScreen> createState() => _JournalScreenState();
}

const _journalSorts = <(String, String)>[
  ('', 'Идэвхээр'),
  ('name:asc', 'А–Я'),
  ('final:desc', 'Нийт ↓'),
  ('final:asc', 'Нийт ↑'),
];

/// Платформын хэмжүүрээр эрэмбэлэх (CONTRACT §2.2) — зөвхөн сервер `metrics` өгсөн үед (хуучин сервер үл тоодог).
const _metricSorts = <(String, String)>[
  ('m:learn:desc', 'Суралцахуйн оноо ↓'),
  ('m:learn:asc', 'Суралцахуйн оноо ↑'),
  ('m:collab:desc', 'Хамтын ажиллагаа ↓'),
  ('m:collab:asc', 'Хамтын ажиллагаа ↑'),
];

class _JournalScreenState extends State<JournalScreen> {
  final _q = TextEditingController();
  final _key = GlobalKey<LoadViewState<Journal>>();
  Timer? _debounce;
  String _sort = '';
  String _group = '';
  bool _fail = false;
  bool _ungraded = false;

  @override
  void dispose() {
    _debounce?.cancel();
    _q.dispose();
    super.dispose();
  }

  void _reload() => _key.currentState?.reload();

  void _openWeb() =>
      openWeb(context, _studio(context, '#course=${widget.courseId}&view=journal'), title: 'Студи');

  /// «Нэгдсэн хувь» оруулах/унтраах: тохиргоогүй бол анхдагч тохиргоо, байвал зөвхөн out_of (эсвэл on) өөрчилнө.
  Future<void> _editOutOf(Journal j) async {
    final api = context.read<SurgaltApi>();
    final res = await showDialog<({double? outOf})>(
      context: context,
      builder: (_) => _OutOfDialog(
        initial: j.config?.outOf,
        on: j.gradingOn,
        save: (v) => api.changeJournalConfig(
          widget.courseId,
          j.config,
          j.configVer,
          (cur) => v == null ? cur?.withOn(false) : (cur == null ? JournalConfig.defaults(v) : cur.withOutOf(v)),
        ),
      ),
    );
    if (res == null || !mounted) return;
    final v = res.outOf;
    if (v == null) {
      // Дүн унтарсан: дүнгээр эрэмбэлэх, шүүх нь утгагүй болно.
      setState(() {
        _fail = false;
        if (_sort.startsWith('final')) _sort = '';
      });
    }
    showSnack(context, v == null ? 'Нэгдсэн хувь унтарлаа' : 'Нэгдсэн хувь: ${fmtScore(v)}%');
    _reload();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Журнал'),
        actions: [
          IconButton(tooltip: 'Вэбээр засах (дүн оруулах, Excel)', icon: const Icon(Icons.public), onPressed: _openWeb),
        ],
      ),
      body: Column(children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(12, 8, 12, 4),
          child: TextField(
            controller: _q,
            decoration: const InputDecoration(prefixIcon: Icon(Icons.search), hintText: 'Суралцагч хайх', isDense: true),
            onChanged: (_) {
              _debounce?.cancel();
              _debounce = Timer(const Duration(milliseconds: 450), _reload);
            },
          ),
        ),
        Expanded(
          child: LoadView<Journal>(
            key: _key,
            load: () => context.read<SurgaltApi>().journal(
                  widget.courseId,
                  q: _q.text,
                  group: _group,
                  sort: _sort,
                  f: [if (_fail) 'fail', if (_ungraded) 'ungraded'],
                ),
            builder: (context, j, reload) => Column(children: [
              _controls(j),
              if (j.partial) const _PartialBanner(),
              Expanded(
                child: RefreshIndicator(
                  onRefresh: reload,
                  child: _JournalTable(
                    j: j,
                    sort: _sort,
                    group: _group,
                    fail: _fail,
                    ungraded: _ungraded,
                    filtered: _q.text.trim().isNotEmpty || _group.isNotEmpty || _fail || _ungraded,
                    onWeb: _openWeb,
                  ),
                ),
              ),
            ]),
          ),
        ),
      ]),
    );
  }

  /// Дээд мөр: «Нэгдсэн хувь», эрэмбэ, шүүлтүүд, бүлгүүд (хэвтээ гүйлгэнэ).
  Widget _controls(Journal j) {
    final on = j.gradingOn;
    final outOf = j.config?.outOf;
    final sorts = [
      for (final s in _journalSorts) if (on || !s.$1.startsWith('final')) s,
      if (j.metrics != null) ..._metricSorts,
    ];
    final sortName = sorts.firstWhere((s) => s.$1 == _sort, orElse: () => sorts.first).$2;
    void set(VoidCallback f) {
      setState(f);
      _reload();
    }

    return SizedBox(
      width: double.infinity,
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
        child: Row(children: [
          ActionChip(
            key: const ValueKey('journal-outof'),
            avatar: const Icon(Icons.percent, size: 18),
            label: Text(on && outOf != null ? 'Нэгдсэн хувь: ${fmtScore(outOf)}%' : 'Нэгдсэн хувь'),
            tooltip: 'Бүх хичээлийн дунджийг энэ хувьд шилжүүлж тооцно',
            onPressed: () => _editOutOf(j),
          ),
          const SizedBox(width: 8),
          PopupMenuButton<String>(
            tooltip: 'Эрэмбэлэх',
            initialValue: _sort,
            onSelected: (v) => set(() => _sort = v),
            itemBuilder: (_) => [for (final s in sorts) PopupMenuItem(value: s.$1, child: Text(s.$2))],
            child: Chip(avatar: const Icon(Icons.sort, size: 18), label: Text(sortName)),
          ),
          if (on) ...[
            const SizedBox(width: 8),
            FilterChip(label: const Text('Тэнцээгүй'), selected: _fail, onSelected: (v) => set(() => _fail = v)),
          ],
          const SizedBox(width: 8),
          FilterChip(label: const Text('Дүгнээгүй'), selected: _ungraded, onSelected: (v) => set(() => _ungraded = v)),
          for (final g in j.groups) ...[
            const SizedBox(width: 8),
            FilterChip(
              label: Text('${g.name} · ${g.count}'),
              selected: _group.toLowerCase() == g.name.toLowerCase(),
              onSelected: (v) => set(() => _group = v ? g.name : ''),
            ),
          ],
        ]),
      ),
    );
  }
}

class _PartialBanner extends StatelessWidget {
  const _PartialBanner();
  @override
  Widget build(BuildContext context) => Container(
        width: double.infinity,
        color: Brand.orange.withValues(alpha: .18),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        child: const Row(children: [
          Icon(Icons.warning_amber_rounded, size: 18, color: Brand.amberInk),
          SizedBox(width: 8),
          Expanded(
            child: Text('Өгөгдөл бүрэн ачаалагдаагүй — дүн буруу байж болно',
                style: TextStyle(color: Brand.amberInk, fontSize: 13)),
          ),
        ]),
      );
}

/// «Нэгдсэн хувь» оруулах цонх. [save]-д тоо (0 < x ≤ 100, нэг хүртэл орны бутархай) эсвэл null (унтраах) өгнө;
/// амжилттай бол ({outOf}) утгатай хаагдана, серверийн алдааг цонхон дотроо харуулна.
class _OutOfDialog extends StatefulWidget {
  const _OutOfDialog({required this.initial, required this.on, required this.save});
  final double? initial;
  final bool on;
  final Future<void> Function(double? outOf) save;
  @override
  State<_OutOfDialog> createState() => _OutOfDialogState();
}

class _OutOfDialogState extends State<_OutOfDialog> {
  late final _c = TextEditingController(text: widget.initial == null ? '' : fmtScore(widget.initial!));
  String? _error;
  bool _busy = false;

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  Future<void> _run(double? v) async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await widget.save(v);
      if (mounted) Navigator.of(context).pop((outOf: v));
    } catch (e) {
      if (mounted) {
        setState(() {
          _busy = false;
          _error = errorText(e);
        });
      }
    }
  }

  void _submit() {
    if (_busy) return;
    final v = parseOutOf(_c.text);
    if (v == null) {
      setState(() => _error = '0-ээс их, 100-аас ихгүй тоо оруулна уу (ж: 70 эсвэл 70.5)');
      return;
    }
    _run(v);
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('Нэгдсэн хувь'),
      content: SingleChildScrollView(
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Text('Суралцагч бүрийн бүх хичээлийн дунджийг энэ хувьд шилжүүлж тооцно. '
              'Жишээ нь 70 гэвэл 80%-ийн дундаж 56 болно; 100 гэвэл дундаж хэвээрээ.'),
          const SizedBox(height: 12),
          TextField(
            key: const ValueKey('journal-outof-field'),
            controller: _c,
            autofocus: true,
            enabled: !_busy,
            keyboardType: const TextInputType.numberWithOptions(decimal: true),
            textInputAction: TextInputAction.done,
            decoration: InputDecoration(labelText: 'Нэгдсэн хувь', hintText: '—', suffixText: '%', errorText: _error, errorMaxLines: 3),
            onChanged: (_) {
              if (_error != null) setState(() => _error = null);
            },
            onSubmitted: (_) => _submit(),
          ),
        ]),
      ),
      actions: [
        if (widget.on) TextButton(onPressed: _busy ? null : () => _run(null), child: const Text('Унтраах')),
        TextButton(onPressed: _busy ? null : () => Navigator.of(context).pop(), child: const Text('Болих')),
        FilledButton(
          onPressed: _busy ? null : _submit,
          child: _busy
              ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
              : const Text('Хадгалах'),
        ),
      ],
    );
  }
}

/// Хүснэгтийн нэг багана: хичээл ([lesson], [n] — дугаар), багшийн гар багана ([col]) эсвэл платформын хэмжүүр
/// ([metric] — зөвхөн харах).
class _JCol {
  _JCol.lesson(JournalLesson this.lesson, this.n)
      : col = null,
        metric = null;
  _JCol.manual(JournalCol this.col)
      : lesson = null,
        metric = null,
        n = 0;
  _JCol.metric(JournalMetricDef this.metric)
      : lesson = null,
        col = null,
        n = 0;
  final JournalLesson? lesson;
  final JournalCol? col;
  final JournalMetricDef? metric;
  final int n;

  /// Гар дүнгийн түлхүүр (marks): `l:<lessonID>`, `c_…` эсвэл `m:<id>`.
  String get markKey => lesson != null ? 'l:${lesson!.id}' : (col != null ? col!.id : metric!.key);
  String get title => lesson?.title ?? col?.title ?? metric!.title;
}

/// Хэмжүүрийн нүдний өнгө (CONTRACT §2.4): 70-аас дээш — ногоон, 40–69 — шар, 40-өөс доош — улаан.
Color metricColor(double v) => v >= 70 ? Brand.success : (v >= 40 ? Brand.amberInk : Brand.danger);

/// Хэмжүүрийн утга: хувь, өдөр, цаг, тоо. «Анхааруулгын хасалт» — сөрөг тэмдэгтэй (−6%).
String fmtMetric(JournalMetricDef d, double v, {bool unit = false}) {
  final s = d.isPenalty && v > 0 ? '−${fmtScore(v, 1)}' : fmtScore(v, 1);
  if (!unit) return s;
  return switch (d.unit) { 'pct' => '$s%', 'days' => '$s өдөр', 'hours' => '$s цаг', _ => s };
}

/// Нүдний харагдац: текст, өнгө, тайлбар.
typedef _CellLook = ({String text, Color? color, String tip, bool bold});

class _JournalTable extends StatelessWidget {
  const _JournalTable({
    required this.j,
    required this.onWeb,
    this.sort = '',
    this.group = '',
    this.fail = false,
    this.ungraded = false,
    this.filtered = false,
  });
  final Journal j;
  final VoidCallback onWeb;
  final String sort;
  final String group;
  final bool fail;
  final bool ungraded;

  /// Хайлт эсвэл шүүлт идэвхтэй (хоосон үеийн тайлбарт).
  final bool filtered;

  /// Хуудасны мөрүүд: шүүлт, эрэмбийг сервер хийдэг ч хуучин сервер үл тоодог тул энд мөн адил хэрэглэнэ.
  List<JournalStudent> _rows() {
    final on = j.gradingOn;
    final list = [
      for (final s in j.students)
        if ((group.isEmpty || s.group.toLowerCase() == group.toLowerCase()) &&
            (!fail || !on || (s.grade?.pct != null && !s.grade!.pass)) &&
            (!ungraded || (j.cells[s.userId]?.values.any((c) => c.asg != null && c.asg!.score == null) ?? false)))
          s,
    ];
    if (sort == 'name:asc') {
      list.sort((a, b) => mnCompare(a.name, b.name));
    } else if (on && sort.startsWith('final')) {
      final desc = sort.endsWith('desc');
      list.sort((a, b) {
        final x = a.grade?.pct, y = b.grade?.pct;
        if (x == null || y == null) return x == y ? 0 : (x == null ? 1 : -1); // хоосон нь үргэлж төгсгөлд
        return desc ? y.compareTo(x) : x.compareTo(y);
      });
    } else if (sort.startsWith('m:') && j.metrics != null) {
      final p = sort.split(':'); // m:<id>:asc|desc
      final id = p.length > 1 ? p[1] : '';
      final desc = sort.endsWith(':desc');
      final pos = {for (var i = 0; i < list.length; i++) list[i].userId: i};
      list.sort((a, b) {
        final x = j.metricSortVal(a.userId, id), y = j.metricSortVal(b.userId, id);
        final c = (x == null || y == null)
            ? (x == y ? 0 : (x == null ? 1 : -1)) // хоосон нь үргэлж төгсгөлд
            : (desc ? y.compareTo(x) : x.compareTo(y));
        return c != 0 ? c : pos[a.userId]!.compareTo(pos[b.userId]!);
      });
    }
    return list;
  }

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final students = _rows();
    if (students.isEmpty) {
      return ListView(physics: const AlwaysScrollableScrollPhysics(), children: [
        filtered
            ? const EmptyView(icon: Icons.search_off, title: 'Тохирох суралцагч алга', subtitle: 'Хайлт, шүүлтээ өөрчилж үзнэ үү.')
            : const EmptyView(icon: Icons.people_outline, title: 'Суралцагч алга', subtitle: 'Суралцагчид элсэхэд энд харагдана.'),
      ]);
    }
    final cfg = j.config;
    final on = j.gradingOn;
    final letter = on && (cfg?.hasLetter ?? false);
    final lessons = j.lessons.where((l) => !l.hidden).toList();
    // Баганууд: хичээлүүд дарааллаараа; гар багана нь `after` хичээлийнхээ ард (олдохгүй бол төгсгөлд).
    final manual = cfg?.activeCols ?? const <JournalCol>[];
    final ids = {for (final l in lessons) l.id};
    final cols = <_JCol>[
      for (var i = 0; i < lessons.length; i++) ...[
        _JCol.lesson(lessons[i], i + 1),
        for (final c in manual)
          if (c.after == lessons[i].id) _JCol.manual(c),
      ],
      for (final c in manual)
        if (!ids.contains(c.after)) _JCol.manual(c),
      // Платформын хэмжүүр: гар баганын ард (вэбийн «Хэмжүүр» бүлэгтэй адил), зөвхөн «харуулах» гэсэн нь.
      for (final d in j.metrics?.shown ?? const <JournalMetricDef>[]) _JCol.metric(d),
    ];
    final nameW = on ? 124.0 : 150.0;
    const finW = 68.0, letW = 56.0, statW = 64.0, cellW = 56.0, rowH = 48.0, bandH = 30.0;
    final leftW = nameW + (on ? finW : 0) + (letter ? letW : 0);
    final rightW = statW * 3 + cellW * cols.length;
    final outOf = cfg?.outOf ?? 100;

    Widget headCell(String text, double w, {String? tip, Color? color}) => Tooltip(
          message: tip ?? text,
          child: Container(
            width: w,
            height: rowH,
            alignment: Alignment.center,
            padding: const EdgeInsets.symmetric(horizontal: 4),
            child: Text(text, maxLines: 2, overflow: TextOverflow.ellipsis, textAlign: TextAlign.center,
                style: TextStyle(fontWeight: FontWeight.w700, fontSize: 12, color: color)),
          ),
        );
    Widget cell(Widget child, double w, {VoidCallback? onTap}) {
      final box = Container(width: w, height: rowH, alignment: Alignment.center, child: child);
      return onTap == null ? box : InkWell(onTap: onTap, child: box);
    }

    Widget look(_CellLook v) => Tooltip(
          message: v.tip,
          child: Text(v.text, maxLines: 1, overflow: TextOverflow.ellipsis,
              style: TextStyle(color: v.color, fontWeight: v.bold ? FontWeight.w700 : FontWeight.w400)),
        );

    String colHead(_JCol c) {
      if (c.metric != null) return c.metric!.head;
      final l = c.lesson;
      if (l == null) return c.col!.head;
      return l.isExam ? '${c.n}\nШ' : (l.isAssignment ? '${c.n}\nД' : '${c.n}');
    }

    String colTip(_JCol c) {
      final m = c.metric;
      if (m != null) {
        final note = !m.applicable ? (j.metrics!.collabNote.isNotEmpty ? j.metrics!.collabNote : msgCollabNothing) : '';
        return [m.title, if (m.hint.isNotEmpty) m.hint, if (note.isNotEmpty) note].join(' — ');
      }
      final l = c.lesson;
      if (l == null) return '${c.col!.title} (гар дүн${c.col!.isPass ? '' : ', дээд оноо ${fmtScore(c.col!.max)}'})';
      return l.isExam ? '${l.title} (шалгалт, %)' : (l.isAssignment ? '${l.title} (даалгавар, оноо)' : l.title);
    }

    final leftHead = Row(children: [
      headCell('Суралцагч', nameW),
      if (on) headCell('Нэгдсэн /${fmtScore(outOf)}', finW, tip: 'Нийт % × ${fmtScore(outOf)}% — бүх хичээлийн дундаж ${fmtScore(outOf)}-д шилжүүлснээр', color: cs.primary),
      if (letter) headCell('Үнэлгээ', letW),
    ]);
    final rightHead = Row(children: [
      headCell('Дууссан', statW),
      headCell(on ? 'Идэвх (оноо)' : 'Дундаж', statW, tip: 'Хичээлүүдийн идэвхийн дундаж оноо'),
      headCell('Хугацаа', statW, tip: 'Нийт идэвхтэй хугацаа'),
      for (final c in cols)
        headCell(colHead(c), cellW,
            tip: colTip(c), color: c.col != null ? Brand.amberInk : (c.metric != null ? cs.tertiary : null)),
    ]);

    Widget leftRow(JournalStudent s) {
      final g = s.grade;
      return Row(children: [
        cell(
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 8),
            child: Align(
              alignment: Alignment.centerLeft,
              child: Text(s.name, maxLines: 2, overflow: TextOverflow.ellipsis,
                  style: TextStyle(color: s.archived ? cs.onSurfaceVariant : null)),
            ),
          ),
          nameW,
        ),
        if (on)
          cell(
            look((
              text: g?.val == null ? '—' : fmtScore(g!.val!),
              color: g?.val == null ? cs.onSurfaceVariant : (g!.pass ? Brand.success : Brand.danger),
              tip: g == null ? 'Дүн алга' : _formula(g, outOf),
              bold: true,
            )),
            finW,
            onTap: g == null ? null : () => _showGrade(context, s, g),
          ),
        if (letter) cell(Text(g?.letter.isNotEmpty == true ? g!.letter : '—', style: const TextStyle(fontWeight: FontWeight.w700)), letW),
      ]);
    }

    Widget rightRow(JournalStudent s) => Row(children: [
          cell(Text('${s.done}/${lessons.length}'), statW),
          cell(Text(s.avg.toStringAsFixed(s.avg % 1 == 0 ? 0 : 1)), statW),
          cell(Text(fmtDuration(s.active), style: const TextStyle(fontSize: 11)), statW),
          for (final c in cols)
            cell(look(_cellLook(cs, c, s)), cellW, onTap: () => _showCell(context, c, s)),
        ]);

    // Бүлэг: «Дээд / Бүлэг» нэртэй бол эхний хэсэг нь дээд бүлэг (вэбийн журналтай адил). Бүлэггүй нь хамгийн сүүлд.
    // Эрэмбэ нь бүлэг дотроо үйлчилнэ. Бүлэг үүсгэх, суралцагч зөөх нь вэбийн журналд.
    final grouped = students.any((s) => s.group.isNotEmpty);
    final order = [for (var i = 0; i < students.length; i++) i];
    if (grouped) {
      int rank(JournalStudent s) => s.group.isEmpty ? 2 : (s.group.contains(' / ') ? 0 : 1);
      order.sort((a, b) {
        final x = students[a], y = students[b];
        final r = rank(x).compareTo(rank(y));
        if (r != 0) return r;
        final g = x.group.toLowerCase().compareTo(y.group.toLowerCase());
        return g != 0 ? g : a.compareTo(b);
      });
    }
    Widget band(String text, double w, {bool parent = false}) => Container(
          width: w,
          height: bandH,
          alignment: Alignment.centerLeft,
          padding: const EdgeInsets.symmetric(horizontal: 8),
          color: parent ? cs.primary : cs.primary.withValues(alpha: .12),
          child: Text(text, maxLines: 1, overflow: TextOverflow.ellipsis,
              style: TextStyle(fontWeight: FontWeight.w800, fontSize: 12, color: parent ? cs.onPrimary : cs.primary)),
        );
    final left = <Widget>[Container(color: cs.primary.withValues(alpha: .08), child: leftHead)];
    final right = <Widget>[Container(color: cs.primary.withValues(alpha: .08), child: rightHead)];
    String? prevG, prevP;
    var stripe = 0;
    for (final i in order) {
      final s = students[i];
      final key = s.group.toLowerCase();
      if (grouped && key != prevG) {
        prevG = key;
        final at = s.group.indexOf(' / ');
        final parent = at > 0 ? s.group.substring(0, at) : '';
        if (parent.toLowerCase() != prevP) {
          prevP = parent.toLowerCase();
          if (parent.isNotEmpty) {
            left.add(band(parent, leftW, parent: true));
            right.add(band('', rightW, parent: true));
          }
        }
        final n = students.where((x) => x.group.toLowerCase() == key).length;
        left.add(band('${s.group.isEmpty ? 'Бүлэггүй' : (at > 0 ? s.group.substring(at + 3) : s.group)} · $n', leftW));
        right.add(band('', rightW));
      }
      final bg = (stripe++).isOdd ? cs.onSurface.withValues(alpha: .03) : null;
      left.add(Container(color: bg, child: leftRow(s)));
      right.add(Container(color: bg, child: rightRow(s)));
    }
    return Scrollbar(
      child: SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 4, 12, 4),
            child: Text(
              '${j.courseTitle} · ${students.length}${j.studentsTotal > students.length ? '/${j.studentsTotal}' : ''} суралцагч',
              style: TextStyle(color: cs.onSurfaceVariant),
            ),
          ),
          Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            // Бэхлэгдсэн хэсэг: нэр, «Нэгдсэн /X», «Үнэлгээ».
            DecoratedBox(
              decoration: BoxDecoration(border: Border(right: BorderSide(color: cs.outlineVariant))),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: left),
            ),
            Expanded(
              child: SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: right),
              ),
            ),
          ]),
          const SizedBox(height: 24),
        ]),
      ),
    );
  }

  /// «Дундаж 80.4% × 70% = 56.3».
  static String _formula(JournalGrade g, double outOf) {
    if (g.pct == null || g.val == null) return 'Тооцох дүн алга';
    return 'Дундаж ${fmtScore(g.pct!)}% × ${fmtScore(g.outOf ?? outOf)}% = ${fmtScore(g.val!)}';
  }

  /// Нүд — вэбийн журналын тэмдэглэгээгээр: шалгалт — шилдэг %, даалгавар — оноо (дүгнээгүй бол ✓), хичээл — оноо
  /// (⛔ — тооцогдоогүй), гар багана — утга; багшийн тэмдэг Ч (чөлөөтэй) / Т (тасалсан) нь бүгдийг дарна.
  _CellLook _cellLook(ColorScheme cs, _JCol c, JournalStudent s) {
    if (c.metric != null) return _metricLook(cs, c.metric!, s);
    final muted = cs.onSurfaceVariant;
    final mark = j.mark(s.userId, c.markKey);
    if (mark != null && mark.excused) return (text: 'Ч', color: muted, tip: 'Чөлөөтэй — нийт дүнд тооцохгүй', bold: true);
    if (mark != null && mark.absent) return (text: 'Т', color: Brand.danger, tip: 'Тасалсан — 0 гэж тооцно', bold: true);
    final pass = j.config?.pass ?? 60;
    final col = c.col;
    if (col != null) {
      final v = mark?.v;
      if (v == null) return (text: '—', color: muted, tip: 'Дүн оруулаагүй', bold: false);
      if (col.isPass) {
        return v > 0
            ? (text: '✓', color: Brand.success, tip: 'Тэнцсэн', bold: true)
            : (text: '✗', color: Brand.danger, tip: 'Тэнцээгүй', bold: true);
      }
      final ok = col.max > 0 && v / col.max * 100 >= pass;
      return (text: fmtScore(v), color: ok ? Brand.success : Brand.danger, tip: '${fmtScore(v)} / ${fmtScore(col.max)}', bold: true);
    }
    final l = c.lesson!;
    final x = j.cells[s.userId]?[l.id];
    if (x == null) return (text: '—', color: muted, tip: 'Эхлээгүй', bold: false);
    final exam = x.exam, asg = x.asg;
    if (l.isExam && exam != null) {
      if (exam.best < 0) return (text: '—', color: muted, tip: 'Дүнгүй', bold: false);
      return (
        text: '${exam.best}%',
        color: exam.passed ? Brand.success : Brand.danger,
        tip: '${exam.passed ? 'Тэнцсэн' : 'Тэнцээгүй'} · ${exam.tries} оролдлого',
        bold: true,
      );
    }
    if (l.isAssignment && asg != null) {
      final sc = asg.score;
      if (sc == null) return (text: '✓', color: Brand.amberInk, tip: 'Илгээсэн — дүгнээгүй', bold: true);
      final mx = asg.max > 0 ? asg.max : 100.0;
      return (
        text: fmtScore(sc),
        color: sc / mx * 100 >= pass ? Brand.success : Brand.danger,
        tip: '${fmtScore(sc)} / ${fmtScore(mx)} оноо${asg.late ? ' · хоцорсон' : ''}',
        bold: true,
      );
    }
    if (x.disq) return (text: '⛔', color: null, tip: 'Оноо тооцогдоогүй', bold: false);
    if (!x.viewed && !x.done) return (text: '—', color: muted, tip: 'Үзээгүй', bold: false);
    final pts = x.pts.round();
    return (
      text: '$pts',
      color: x.done ? Brand.success : Brand.amberInk,
      tip: [x.done ? 'Дууссан' : 'Үзсэн', '$pts оноо', if (x.active > 0) fmtDuration(x.active)].join(' · '),
      bold: true,
    );
  }

  /// Хэмжүүрийн нүд: «Ч» тэмдэг; утгагүй, хамаарахгүй бол «—»; урьдчилсан хамтын ажиллагаа — тоо, бүдэг (дүнд тооцогдохгүй); эс бөгөөс тоо
  /// 70 / 40 босгоор өнгөтэй (зөвхөн хувиар хэмжигдэх нь).
  _CellLook _metricLook(ColorScheme cs, JournalMetricDef d, JournalStudent s) {
    final muted = cs.onSurfaceVariant;
    final ms = j.metrics!;
    if (j.mark(s.userId, d.key)?.excused ?? false) {
      return (text: 'Ч', color: muted, tip: 'Чөлөөтэй — нийт дүнд тооцохгүй', bold: true);
    }
    if (!d.applicable) {
      return (text: '—', color: muted, tip: ms.collabNote.isNotEmpty ? ms.collabNote : msgCollabNothing, bold: false);
    }
    final v = ms.value(s.userId, d.id);
    if (v == null) {
      return (
        text: '—',
        color: muted,
        tip: ms.loaded ? 'Өгөгдөл хангалтгүй' : 'Хэмжилт тооцоолж байна — хэдэн секундийн дараа дахин оролдоно уу',
        bold: false,
      );
    }
    // Урьдчилсан хамтын ажиллагаа: тоо нь харагдана (CONTRACT §2.4, вэбтэй адил), өнгөгүй, тод бус — дүнд тооцогдохгүй.
    if (d.id == 'collab' && (ms.collab[s.userId]?.provisional ?? false)) {
      return (text: fmtMetric(d, v), color: muted, tip: 'Урьдчилсан (7 хоногоос бага): ${fmtMetric(d, v)} — дүнд тооцохгүй', bold: false);
    }
    return (
      text: fmtMetric(d, v),
      color: d.isPenalty ? (v > 0 ? Brand.danger : Brand.success) : (d.isPct && d.id != 'violations' ? metricColor(v) : null),
      tip: '${d.title}: ${fmtMetric(d, v, unit: true)}',
      bold: true,
    );
  }

  /// Хэмжүүрийн нүдийг дарахад: хамтын ажиллагаа — 5 хэсэг, найдвартай байдал, үнэлэгчийн тоо; «Суралцахуйн оноо» —
  /// 8 хэмжүүр; бусад — утга ба бүтэн нэр. Тохиргоо (харуулах, дүнд тооцох) — вэбээр.
  void _showMetric(BuildContext context, JournalMetricDef d, JournalStudent s) {
    final ms = j.metrics!;
    final rows = <(String, String)>[];
    if (j.mark(s.userId, d.key)?.excused ?? false) rows.add(('Тэмдэг', 'Ч — чөлөөтэй (нийт дүнд тооцохгүй)'));
    String val(String id) {
      final def = ms.def(id);
      final v = ms.value(s.userId, id);
      if (def == null || v == null || !def.applicable) return '—';
      final prov = id == 'collab' && (ms.collab[s.userId]?.provisional ?? false);
      return '${fmtMetric(def, v, unit: true)}${prov ? ' (урьдчилсан — дүнд тооцохгүй)' : ''}';
    }

    rows.add((d.title, val(d.id)));
    if (d.id == 'collab') {
      final r = ms.collab[s.userId];
      if (!d.applicable) {
        rows.add(('Тайлбар', ms.collabNote.isNotEmpty ? ms.collabNote : msgCollabNothing));
      } else if (r != null) {
        for (var i = 0; i < collabPartTitles.length; i++) {
          final p = r.parts[i];
          final peer = i == 3 && r.raters > 0 ? ' (${r.raters} үнэлэгч)' : '';
          rows.add((collabPartTitles[i], '${p < 0 ? '—' : '$p'}$peer'));
        }
        if (r.confidence >= 0) rows.add(('Найдвартай байдал', '${r.confidence}% — ${collabConfLabel(r.confidence)}'));
        if (r.provisional) rows.add(('Төлөв', 'Урьдчилсан (7 хоногоос бага)'));
      }
    } else if (d.id == 'learn') {
      for (final id in learnDimIds) {
        final def = ms.def(id);
        if (def != null) rows.add((def.title, val(id)));
      }
    }
    if (d.hint.isNotEmpty) rows.add(('Тайлбар', d.hint));
    final g = s.grade;
    if (g != null) rows.addAll(_gradeRows(g));
    _sheet(context, s.name, 'Платформын хэмжүүр · ${d.title}', rows,
        note: 'Хэмжүүр харуулах, нуух, дүнд тооцох тохиргоо — вэбээр.');
  }

  void _sheet(BuildContext context, String title, String subtitle, List<(String, String)> rows, {String note = ''}) {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      isScrollControlled: true,
      builder: (ctx) {
        final cs = Theme.of(ctx).colorScheme;
        return SafeArea(
          child: ConstrainedBox(
            constraints: BoxConstraints(maxHeight: MediaQuery.of(ctx).size.height * .75),
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
              child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(title, style: Theme.of(ctx).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w800)),
                if (subtitle.isNotEmpty) Text(subtitle, style: TextStyle(color: cs.onSurfaceVariant)),
                const SizedBox(height: 8),
                for (final (k, v) in rows)
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 4),
                    child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Expanded(flex: 5, child: Text(k, style: TextStyle(color: cs.onSurfaceVariant))),
                      const SizedBox(width: 12),
                      Expanded(flex: 6, child: Text(v, style: const TextStyle(fontWeight: FontWeight.w600))),
                    ]),
                  ),
                if (note.isNotEmpty) ...[
                  const SizedBox(height: 8),
                  Text(note, style: TextStyle(color: cs.onSurfaceVariant, fontSize: 13)),
                ],
                const SizedBox(height: 12),
                OutlinedButton.icon(
                  onPressed: () {
                    Navigator.of(ctx).pop();
                    onWeb();
                  },
                  icon: const Icon(Icons.public),
                  label: const Text('Вэбээр засах'),
                ),
              ]),
            ),
          ),
        );
      },
    );
  }

  /// Нийт дүнгийн мөрүүд (нүд, дүнгийн аль ч хуудсанд).
  List<(String, String)> _gradeRows(JournalGrade g) {
    final outOf = g.outOf ?? j.config?.outOf ?? 100;
    return [
      ('Нийт %', g.pct == null ? '—' : '${fmtScore(g.pct!)}%'),
      ('Нэгдсэн /${fmtScore(outOf)}', g.val == null ? '—' : '${fmtScore(g.val!)}  (${_formula(g, outOf)})'),
    ];
  }

  /// «Нэгдсэн» нүдийг дарахад: нийт %, нэгдсэн дүн, үнэлгээ, ангиллын дундаж, анхааруулга.
  void _showGrade(BuildContext context, JournalStudent s, JournalGrade g) {
    final cats = {for (final c in j.config?.cats ?? const <JournalCat>[]) c.id: c.name};
    final ungraded = g.flag('ungraded'), missing = g.flag('missing'), penalty = g.flagText('penalty');
    _sheet(context, s.name, 'Нийт дүн', [
      ..._gradeRows(g),
      if (g.letter.isNotEmpty) ('Үнэлгээ', g.gpa == null ? g.letter : '${g.letter} (голч ${fmtScore(g.gpa!)})'),
      if (g.pct != null) ('Төлөв', g.pass ? 'Тэнцсэн' : 'Тэнцээгүй'),
      for (final e in g.cats.entries) (cats[e.key] ?? e.key, e.value == null ? '—' : '${fmtScore(e.value!)}%'),
      if (ungraded > 0) ('Дүгнээгүй даалгавар', '$ungraded'),
      if (missing > 0) ('Хоосон дүн (0 гэж тооцсон эсвэл хугацаа өнгөрсөн)', '$missing'),
      if (penalty.isNotEmpty) ('Анхааруулгын хасалт', '−$penalty%'),
    ]);
  }

  /// Нүдийг дарахад: дэлгэрэнгүй (зөвхөн харах).
  void _showCell(BuildContext context, _JCol c, JournalStudent s) {
    if (c.metric != null) return _showMetric(context, c.metric!, s);
    final rows = <(String, String)>[];
    final mark = j.mark(s.userId, c.markKey);
    if (mark != null && mark.excused) rows.add(('Тэмдэг', 'Ч — чөлөөтэй (нийт дүнд тооцохгүй)'));
    if (mark != null && mark.absent) rows.add(('Тэмдэг', 'Т — тасалсан (0 гэж тооцно)'));
    final col = c.col, l = c.lesson;
    var kind = 'Хичээл';
    if (col != null) {
      kind = 'Гар дүн';
      final v = mark?.v;
      rows.add(('Дүн', v == null ? '—' : (col.isPass ? (v > 0 ? 'Тэнцсэн' : 'Тэнцээгүй') : '${fmtScore(v)} / ${fmtScore(col.max)}')));
      if (col.date.isNotEmpty) rows.add(('Огноо', col.date));
    } else {
      final x = j.cells[s.userId]?[l!.id];
      final exam = x?.exam, asg = x?.asg;
      if (l!.isExam) {
        kind = 'Шалгалт';
        if (exam == null || exam.best < 0) {
          rows.add(('Шилдэг дүн', 'Өгөөгүй'));
        } else {
          rows.add(('Шилдэг дүн', '${exam.best}% — ${exam.passed ? 'тэнцсэн' : 'тэнцээгүй'}'));
          rows.add(('Оролдлого', '${exam.tries}'));
          if (exam.terminated > 0) rows.add(('Зогсоосон оролдлого', '${exam.terminated}'));
        }
      } else if (l.isAssignment) {
        kind = 'Даалгавар';
        if (asg == null) {
          rows.add(('Дүн', 'Илгээгээгүй'));
        } else {
          final mx = asg.max > 0 ? asg.max : 100.0;
          rows.add(('Дүн', asg.score == null ? 'Илгээсэн — дүгнээгүй' : '${fmtScore(asg.score!)} / ${fmtScore(mx)}'));
          if (asg.at != null) rows.add(('Илгээсэн', '${fmtDate(asg.at)}${asg.late ? ' · хоцорсон' : ''}'));
          if (asg.feedback.isNotEmpty) rows.add(('Багшийн тайлбар', asg.feedback));
        }
      }
      if (l.due != null) rows.add(('Дуусах хугацаа', fmtDate(l.due)));
      if (x != null && (x.viewed || x.done || x.disq)) {
        rows.add(('Хичээлийн явц', x.done ? 'Дууссан' : 'Үзсэн'));
        rows.add(('Идэвхийн оноо', x.disq ? 'Тооцогдоогүй' : '${x.pts.round()}'));
        if (x.qN > 0) rows.add(('Асуулт', '${x.qOk}/${x.qN} зөв'));
        if (x.active > 0) rows.add(('Идэвхтэй хугацаа', fmtDuration(x.active)));
        if (x.hasVideo) rows.add(('Видео', '${x.video}%'));
        if (x.tabs > 0) rows.add(('Таб сольсон', '${x.tabs}'));
        if (x.reasons.isNotEmpty) rows.add(('Үндэслэл', x.reasons.join(', ')));
        if (x.last != null) rows.add(('Сүүлд', fmtDate(x.last)));
      } else if (!l.isExam && !l.isAssignment) {
        rows.add(('Хичээлийн явц', 'Үзээгүй'));
      }
    }
    final g = s.grade;
    if (g != null) rows.addAll(_gradeRows(g));
    _sheet(context, s.name, '$kind · ${c.title}', rows);
  }
}

/// Тэмдэглэлийн статистикийн нэгтгэл (GET /api/me/courses/{id}/notes-stats).
class NotesStatsScreen extends StatelessWidget {
  const NotesStatsScreen({super.key, required this.courseId});
  final String courseId;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Тэмдэглэлийн статистик')),
      body: LoadView<NotesStatsSummary>(
        load: () => context.read<SurgaltApi>().notesStats(courseId),
        builder: (context, s, reload) {
          final items = <(IconData, String, String)>[
            (Icons.edit_note, 'Тэмдэглэл бичсэн суралцагч', '${s.writers}'),
            (Icons.sticky_note_2_outlined, 'Нийт тэмдэглэл', fmtNumber(s.notes)),
            (Icons.auto_stories_outlined, 'Story үзэлт', fmtNumber(s.storyViews)),
            (Icons.people_outline, 'Story үзсэн суралцагч', '${s.viewers}'),
            (Icons.done_all, 'Story-г дуустал үзсэн', '${s.storyDone}'),
            (Icons.style_outlined, 'Flash card', fmtNumber(s.cards)),
            (Icons.visibility_outlined, 'Давтсан карт', fmtNumber(s.cardsSeen)),
            (Icons.lightbulb_outline, 'Санасан карт', fmtNumber(s.cardsKnown)),
            (Icons.person_search_outlined, 'Карт давтсан суралцагч', '${s.cardReviewers}'),
          ];
          final known = s.cardsSeen > 0 ? (s.cardsKnown * 100 / s.cardsSeen).round() : null;
          return RefreshIndicator(
            onRefresh: reload,
            child: ContentWidth(
              child: ListView(physics: const AlwaysScrollableScrollPhysics(), padding: const EdgeInsets.all(16), children: [
                if (known != null)
                  Card(
                    child: ListTile(
                      leading: const Icon(Icons.insights_outlined),
                      title: Text('Карт санасан хувь: $known%'),
                      subtitle: const Text('Давтсан картуудаас «Санасан» гэж үнэлсэн нь'),
                    ),
                  ),
                const SizedBox(height: 8),
                LayoutBuilder(builder: (context, box) {
                  final cols = box.maxWidth > 600 ? 3 : 2;
                  final w = (box.maxWidth - (cols - 1) * 10) / cols;
                  return Wrap(spacing: 10, runSpacing: 10, children: [
                    for (final (icon, label, value) in items)
                      SizedBox(
                        width: w,
                        child: Card(
                          child: Padding(
                            padding: const EdgeInsets.all(12),
                            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                              Icon(icon, color: Theme.of(context).colorScheme.primary),
                              const SizedBox(height: 6),
                              Text(value, style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
                              Text(label, style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant, fontSize: 13)),
                            ]),
                          ),
                        ),
                      ),
                  ]);
                }),
                const SizedBox(height: 12),
                OutlinedButton.icon(
                  onPressed: () => openWeb(context, _studio(context, '#course=$courseId'), title: 'Студи'),
                  icon: const Icon(Icons.public),
                  label: const Text('Дэлгэрэнгүй (суралцагч, хичээл бүрээр) — вэбээр'),
                ),
              ]),
            ),
          );
        },
      ),
    );
  }
}

