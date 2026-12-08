import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../api/surgalt_api.dart';
import '../../core/format.dart';
import '../../core/session.dart';
import '../../models/home.dart';
import '../../nav.dart';
import '../../theme.dart';
import '../../widgets/common.dart';

/// Давтах үе шат (хоногоор 1, 3, 7, 14, 30) → 0–4 (app.js rvStage).
int reviewStageIndex(int stage) {
  const stages = [1, 3, 7, 14, 30];
  final i = stages.indexOf(stage);
  if (i >= 0) return i;
  var k = 0;
  for (var j = 0; j < stages.length; j++) {
    if (stage >= stages[j]) k = j;
  }
  return k;
}

/// "өнөөдөр үзсэн", "3 хоногийн өмнө үзсэн" (app.js rvAgo).
String reviewAgo(ReviewDue x, {DateTime? now}) {
  final n0 = now ?? DateTime.now();
  final t = x.viewedAt;
  int n;
  if (t == null) {
    n = x.stage;
  } else {
    final a = DateTime(n0.year, n0.month, n0.day), b = DateTime(t.year, t.month, t.day);
    n = (a.difference(b).inHours / 24).round();
  }
  if (n <= 0) return 'өнөөдөр үзсэн';
  if (n == 1) return 'өчигдөр үзсэн';
  if (n < 30) return '$n хоногийн өмнө үзсэн';
  return '${n ~/ 30} сарын өмнө үзсэн';
}

String taskStatusLabel(String s) => switch (s) {
      'open' => 'Нээлттэй',
      'submitted' => 'Илгээсэн',
      'graded' => 'Дүгнэсэн',
      'passed' => 'Тэнцсэн',
      'failed' => 'Тэнцээгүй',
      'need_pay' => 'Төлбөртэй',
      'closed' => 'Хаагдсан',
      _ => s,
    };

class _HomeData {
  _HomeData(this.home, this.reviews);
  final Home home;
  final List<ReviewDue> reviews;
}

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});
  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  Future<_HomeData> _load() async {
    final api = context.read<SurgaltApi>();
    final session = context.read<Session>();
    final reviews = api.reviewsDue().catchError((Object _) => <ReviewDue>[]);
    final home = await api.home();
    if (home.userJson != null) await session.updateUser(home.userJson!); // sg_user шинэ байна
    return _HomeData(home, await reviews);
  }

  @override
  Widget build(BuildContext context) {
    final name = context.select<Session, String>((s) => s.user?.name ?? '');
    return Scaffold(
      appBar: AppBar(
        title: Text(name.isEmpty ? 'Нүүр' : 'Сайн байна уу, $name', maxLines: 1, overflow: TextOverflow.ellipsis),
        actions: [
          IconButton(
            tooltip: 'QR уншуулах — багшийн профайл, сургалт руу орох',
            icon: const Icon(Icons.qr_code_scanner),
            onPressed: () => context.push('/scan'),
          ),
          IconButton(
            tooltip: 'Виртуал лаборатори',
            icon: const Icon(Icons.science_outlined),
            onPressed: () => openWeb(context, '/lab', title: 'Виртуал лаборатори'),
          ),
          IconButton(
            tooltip: 'Flash card давтах',
            icon: const Icon(Icons.style_outlined),
            onPressed: () => context.push('/cards'),
          ),
        ],
      ),
      body: LoadView<_HomeData>(
        load: _load,
        builder: (context, d, reload) => RefreshIndicator(
          onRefresh: reload,
          child: ContentWidth(child: _HomeBody(data: d)),
        ),
      ),
    );
  }
}

class _HomeBody extends StatelessWidget {
  const _HomeBody({required this.data});
  final _HomeData data;

  @override
  Widget build(BuildContext context) {
    final h = data.home;
    final now = DateTime.now();
    final meetings = h.meetings.where((m) => m.startsAt == null || m.startsAt!.isAfter(now.subtract(const Duration(hours: 3)))).toList();
    final tasks = h.tasks.where((t) => t.status != 'closed').toList();
    return ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.only(bottom: 24),
      children: [
        if (data.reviews.isNotEmpty) _ReviewCard(items: data.reviews),
        if (meetings.isNotEmpty) ...[
          const SectionTitle('Шууд хичээл'),
          for (final m in meetings) _MeetingTile(m: m),
        ],
        if (tasks.isNotEmpty) ...[
          const SectionTitle('Даалгавар, шалгалт'),
          for (final t in tasks) _TaskTile(t: t),
        ],
        const _LabCard(),
        SectionTitle('Миний сургалтууд',
            trailing: TextButton(
              onPressed: () => StatefulNavigationShell.maybeOf(context)?.goBranch(1),
              child: const Text('Сургалт хайх'),
            )),
        if (h.courses.isEmpty && h.lessons.isEmpty)
          EmptyView(
            icon: Icons.school_outlined,
            title: 'Одоогоор сургалтгүй байна',
            subtitle: 'Сонирхсон сургалтаа хайж олоод, үнэгүй хичээлээс эхлээрэй.',
            action: FilledButton.icon(
              onPressed: () => StatefulNavigationShell.maybeOf(context)?.goBranch(1),
              icon: const Icon(Icons.search),
              label: const Text('Сургалт хайх'),
            ),
          ),
        for (final c in h.courses) _CourseTile(c: c),
        if (h.lessons.isNotEmpty) ...[
          const SectionTitle('Худалдаж авсан хичээлүүд'),
          for (final l in h.lessons)
            ListTile(
              leading: const Icon(Icons.play_circle_outline),
              title: Text(l.title),
              onTap: () => context.push('/course/${l.courseId}/lesson/${l.lessonId}'),
            ),
        ],
        if (h.teaches) _TeacherCard(panel: h.teacher!),
      ],
    );
  }
}

/// 🧪 Хамтын ажиллагааны лаборатори — 18 салбарын виртуал 3D лаборатори (вэбийн /lab хуудсыг WebView-ээр нээнэ).
class _LabCard extends StatelessWidget {
  const _LabCard();

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
      child: Card(
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: () => openWeb(context, '/lab', title: 'Виртуал лаборатори'),
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Row(children: [
              Container(
                width: 48,
                height: 48,
                decoration: BoxDecoration(color: cs.primaryContainer, borderRadius: BorderRadius.circular(14)),
                child: Icon(Icons.science_outlined, color: cs.onPrimaryContainer),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('Виртуал 3D лаборатори', style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 2),
                  Text('Хими, биологи, физик, анагаах, МТ, робот, урлаг… 200 гаруй лаборатори',
                      maxLines: 2, overflow: TextOverflow.ellipsis, style: Theme.of(context).textTheme.bodySmall),
                ]),
              ),
              const Icon(Icons.chevron_right),
            ]),
          ),
        ),
      ),
    );
  }
}

class _ReviewCard extends StatelessWidget {
  const _ReviewCard({required this.items});
  final List<ReviewDue> items;

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
      child: Card(
        color: Brand.orange.withValues(alpha: .12),
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              const ExcludeSemantics(child: Text('🧠', style: TextStyle(fontSize: 26))),
              const SizedBox(width: 10),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Semantics(
                    header: true,
                    child: Text('Давтах цаг боллоо!',
                        style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
                  ),
                  Text(
                    '${items.length > 1 ? '${items.length} хичээлээ' : 'Хичээлээ'} мартахаас өмнө давтвал удаан тогтооно — хэдхэн минут л болно.',
                    style: TextStyle(color: cs.onSurfaceVariant),
                  ),
                ]),
              ),
            ]),
            const SizedBox(height: 8),
            for (final x in items)
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: CircleAvatar(
                  radius: 18,
                  backgroundColor: cs.primaryContainer,
                  child: Text('${reviewStageIndex(x.stage) + 1}/5',
                      style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: cs.onPrimaryContainer)),
                ),
                title: Text(x.lessonTitle.isEmpty ? 'Хичээл' : x.lessonTitle, maxLines: 2, overflow: TextOverflow.ellipsis),
                subtitle: Text([if (x.courseTitle.isNotEmpty) x.courseTitle, reviewAgo(x)].join(' · ')),
                trailing: TextButton(
                  onPressed: () => context.push('/course/${x.courseId}/lesson/${x.lessonId}?review=1'),
                  child: const Text('▶ Давтах'),
                ),
              ),
            const SizedBox(height: 4),
            OutlinedButton.icon(
              onPressed: () => context.push('/cards'),
              icon: const Icon(Icons.style_outlined),
              label: const Text('Flash card давтах'),
            ),
          ]),
        ),
      ),
    );
  }
}

class _MeetingTile extends StatelessWidget {
  const _MeetingTile({required this.m});
  final HomeMeeting m;
  @override
  Widget build(BuildContext context) {
    return Ticker(builder: (context) {
      final live = m.isLive(DateTime.now());
      return ListTile(
        leading: Icon(live ? Icons.sensors : Icons.videocam_outlined, color: live ? Brand.danger : null),
        title: Text(m.title.isEmpty ? m.courseTitle : m.title),
        subtitle: Text([
          if (m.startsAt != null) fmtDate(m.startsAt),
          if (m.durationMin > 0) '${m.durationMin} мин',
          if (m.courseTitle.isNotEmpty && m.title.isNotEmpty) m.courseTitle,
          if (m.mode == 'offline' && m.location.isNotEmpty) m.location,
        ].join(' · ')),
        trailing: live ? const Tag('Шууд', color: Brand.danger) : null,
        onTap: () {
          if (m.meetUrl.isNotEmpty) {
            openExternal(context, Uri.parse(m.meetUrl));
          } else if (m.courseId.isNotEmpty) {
            openWeb(context, '/c/${m.courseId}#meet=${m.id}', title: m.title);
          } else if (m.teacherUsername.isNotEmpty) {
            openWeb(context, '/t/${m.teacherUsername}#appt', title: m.title);
          }
        },
      );
    });
  }
}

class _TaskTile extends StatelessWidget {
  const _TaskTile({required this.t});
  final HomeTask t;
  @override
  Widget build(BuildContext context) {
    final done = t.status == 'passed' || t.status == 'graded' || t.status == 'submitted';
    final bad = t.status == 'failed' || t.due.late;
    final color = done ? Brand.success : (bad ? Brand.danger : Theme.of(context).colorScheme.primary);
    return ListTile(
      leading: Icon(t.kind == 'exam' ? Icons.assignment_turned_in_outlined : Icons.attach_file),
      title: Text(t.title),
      subtitle: Text([
        t.courseTitle,
        if (t.due.at != null) 'Хугацаа: ${fmtDate(t.due.at)}',
        if (t.score != null && t.maxScore != null) 'Оноо: ${t.score!.toStringAsFixed(t.score! % 1 == 0 ? 0 : 1)}/${t.maxScore!.toStringAsFixed(0)}',
      ].join(' · ')),
      trailing: Tag(taskStatusLabel(t.status), color: color),
      onTap: () => context.push('/course/${t.courseId}/lesson/${t.lessonId}'),
    );
  }
}

class _CourseTile extends StatelessWidget {
  const _CourseTile({required this.c});
  final HomeCourse c;
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final course = c.course;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
      child: Card(
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: () => context.push('/course/${course.id}'),
          child: Row(children: [
            SizedBox(width: 96, height: 72, child: CourseCover(cover: course.cover, title: course.title, height: 72, radius: 0)),
            const SizedBox(width: 12),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 8),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(course.title, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 2),
                  Text(
                    [
                      if (c.teacher != null) c.teacher!.name,
                      '${course.lessonCount} хичээл',
                      if (c.access == 'lessons') '${c.ownedLessons} хичээл авсан',
                    ].join(' · '),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(color: cs.onSurfaceVariant, fontSize: 13),
                  ),
                ]),
              ),
            ),
            const Icon(Icons.chevron_right),
            const SizedBox(width: 8),
          ]),
        ),
      ),
    );
  }
}

class _TeacherCard extends StatelessWidget {
  const _TeacherCard({required this.panel});
  final HomeTeacherPanel panel;
  @override
  Widget build(BuildContext context) {
    final username = context.read<Session>().user?.username ?? '';
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 20, 16, 0),
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Semantics(
              header: true,
              child: Text('Багшийн самбар', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
            ),
            const SizedBox(height: 8),
            Wrap(spacing: 8, runSpacing: 8, children: [
              Tag('${panel.courses} сургалт', icon: Icons.school_outlined),
              Tag('${panel.published} нийтэлсэн', icon: Icons.public),
              Tag('${fmtNumber(panel.students)} суралцагч', icon: Icons.people_outline),
              Tag('${fmtNumber(panel.profileViews)} профайл үзэлт', icon: Icons.visibility_outlined),
            ]),
            const SizedBox(height: 12),
            Wrap(spacing: 8, runSpacing: 8, children: [
              FilledButton.icon(
                onPressed: () => context.push('/teacher/courses'),
                icon: const Icon(Icons.menu_book_outlined),
                label: const Text('Миний сургалтууд'),
              ),
              OutlinedButton.icon(
                onPressed: username.isEmpty ? null : () => openWeb(context, '/t/$username#courses', title: 'Студи'),
                icon: const Icon(Icons.edit_outlined),
                label: const Text('Студи нээх'),
              ),
            ]),
          ]),
        ),
      ),
    );
  }
}
