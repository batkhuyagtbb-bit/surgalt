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

/// Журнал (зөвхөн харах): суралцагч × хичээл хүснэгт — хэвтээ, босоо гүйлгэнэ.
class JournalScreen extends StatefulWidget {
  const JournalScreen({super.key, required this.courseId});
  final String courseId;
  @override
  State<JournalScreen> createState() => _JournalScreenState();
}

class _JournalScreenState extends State<JournalScreen> {
  final _q = TextEditingController();
  final _key = GlobalKey<LoadViewState<Journal>>();
  Timer? _debounce;

  @override
  void dispose() {
    _debounce?.cancel();
    _q.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Журнал'),
        actions: [
          IconButton(
            tooltip: 'Вэбээр нээх (засах, Excel)',
            icon: const Icon(Icons.public),
            onPressed: () => openWeb(context, _studio(context, '#course=${widget.courseId}'), title: 'Студи'),
          ),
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
              _debounce = Timer(const Duration(milliseconds: 450), () => _key.currentState?.reload());
            },
          ),
        ),
        Expanded(
          child: LoadView<Journal>(
            key: _key,
            load: () => context.read<SurgaltApi>().journal(widget.courseId, q: _q.text),
            builder: (context, j, reload) => RefreshIndicator(onRefresh: reload, child: _JournalTable(j: j)),
          ),
        ),
      ]),
    );
  }
}

class _JournalTable extends StatelessWidget {
  const _JournalTable({required this.j});
  final Journal j;

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    if (j.students.isEmpty) {
      return ListView(physics: const AlwaysScrollableScrollPhysics(), children: const [
        EmptyView(icon: Icons.people_outline, title: 'Суралцагч алга', subtitle: 'Суралцагчид элсэхэд энд харагдана.'),
      ]);
    }
    final lessons = j.lessons.where((l) => !l.hidden).toList();
    const nameW = 150.0, statW = 64.0, cellW = 56.0, rowH = 48.0;
    Widget headCell(String text, double w, {String? tip}) => Tooltip(
          message: tip ?? text,
          child: Container(
            width: w,
            height: rowH,
            alignment: Alignment.center,
            padding: const EdgeInsets.symmetric(horizontal: 4),
            child: Text(text, maxLines: 2, overflow: TextOverflow.ellipsis, textAlign: TextAlign.center,
                style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12)),
          ),
        );
    Widget cell(Widget child, double w) => Container(width: w, height: rowH, alignment: Alignment.center, child: child);

    final header = Row(children: [
      headCell('Суралцагч', nameW),
      headCell('Дууссан', statW),
      headCell('Дундаж', statW),
      headCell('Идэвх', statW),
      for (var i = 0; i < lessons.length; i++) headCell('${i + 1}', cellW, tip: lessons[i].title),
    ]);
    // Бүлэг: «Дээд / Бүлэг» нэртэй бол эхний хэсэг нь дээд бүлэг (вэбийн журналтай адил). Бүлэггүй нь хамгийн сүүлд.
    // Бүлэг үүсгэх, суралцагч зөөх нь вэбийн журналд (дээрх «Вэбээр нээх» товч).
    final grouped = j.students.any((s) => s.group.isNotEmpty);
    final order = [for (var i = 0; i < j.students.length; i++) i];
    if (grouped) {
      int rank(JournalStudent s) => s.group.isEmpty ? 2 : (s.group.contains(' / ') ? 0 : 1);
      order.sort((a, b) {
        final x = j.students[a], y = j.students[b];
        final r = rank(x).compareTo(rank(y));
        if (r != 0) return r;
        final g = x.group.toLowerCase().compareTo(y.group.toLowerCase());
        return g != 0 ? g : a.compareTo(b);
      });
    }
    final tableW = nameW + statW * 3 + cellW * lessons.length;
    Widget band(String text, {bool parent = false}) => Container(
          width: tableW,
          height: 30,
          alignment: Alignment.centerLeft,
          padding: const EdgeInsets.symmetric(horizontal: 8),
          color: parent ? cs.primary : cs.primary.withValues(alpha: .12),
          child: Text(text, maxLines: 1, overflow: TextOverflow.ellipsis,
              style: TextStyle(fontWeight: FontWeight.w800, fontSize: 12, color: parent ? cs.onPrimary : cs.primary)),
        );
    Widget studentRow(JournalStudent s) => Row(children: [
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
          cell(Text('${s.done}/${lessons.length}'), statW),
          cell(Text(s.avg.toStringAsFixed(s.avg % 1 == 0 ? 0 : 1)), statW),
          cell(Text(fmtDuration(s.active), style: const TextStyle(fontSize: 11)), statW),
          for (final l in lessons) cell(_cellView(context, j.cells[s.userId]?[l.id]), cellW),
        ]);
    final rows = <Widget>[];
    String? prevG, prevP;
    for (final i in order) {
      final s = j.students[i];
      final key = s.group.toLowerCase();
      if (grouped && key != prevG) {
        prevG = key;
        final at = s.group.indexOf(' / ');
        final parent = at > 0 ? s.group.substring(0, at) : '';
        if (parent.toLowerCase() != prevP) {
          prevP = parent.toLowerCase();
          if (parent.isNotEmpty) rows.add(band(parent, parent: true));
        }
        final n = j.students.where((x) => x.group.toLowerCase() == key).length;
        rows.add(band('${s.group.isEmpty ? 'Бүлэггүй' : (at > 0 ? s.group.substring(at + 3) : s.group)} · $n'));
      }
      rows.add(studentRow(s));
    }
    return Scrollbar(
      child: SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        child: SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(8, 8, 8, 4),
              child: Text(
                '${j.courseTitle} · ${j.students.length}${j.studentsTotal > j.students.length ? '/${j.studentsTotal}' : ''} суралцагч',
                style: TextStyle(color: cs.onSurfaceVariant),
              ),
            ),
            Container(color: cs.primary.withValues(alpha: .08), child: header),
            for (var i = 0; i < rows.length; i++)
              Container(color: i.isOdd ? cs.onSurface.withValues(alpha: .03) : null, child: rows[i]),
            const SizedBox(height: 24),
          ]),
        ),
      ),
    );
  }

  Widget _cellView(BuildContext context, JournalCell? c) {
    if (c == null) return const Text('—', style: TextStyle(color: Colors.grey));
    if (c.disq) return const Tooltip(message: 'Оноо тооцогдоогүй', child: Text('⛔'));
    final pts = c.pts.round();
    final color = c.done ? Brand.success : (c.viewed ? Brand.amberInk : Colors.grey);
    return Tooltip(
      message: [
        c.done ? 'Дууссан' : (c.viewed ? 'Үзсэн' : 'Үзээгүй'),
        '$pts оноо',
        if (c.active > 0) fmtDuration(c.active),
      ].join(' · '),
      child: Text(c.done || c.viewed ? '$pts' : '·', style: TextStyle(color: color, fontWeight: FontWeight.w700)),
    );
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

