import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../api/surgalt_api.dart';
import '../../core/api_client.dart';
import '../../core/format.dart';
import '../../core/session.dart';
import '../../models/course.dart';
import '../../nav.dart';
import '../../theme.dart';
import '../../widgets/common.dart';
import 'lesson_state_text.dart';
import 'my_collab_card.dart';

class _CourseData {
  _CourseData(this.course, this.access);
  final PublicCourse course;
  final CourseAccess access;
}

/// Сургалтын хуудас: тойм, хичээлийн жагсаалт (бүлэг, түгжээ, drip, явц), үнэгүй элсэлт, нууц үгээр нээх.
/// Төлбөртэй бол вэбийн төлбөрийн цонх (WebView) руу.
class CourseScreen extends StatefulWidget {
  const CourseScreen({super.key, required this.courseId});
  final String courseId;
  @override
  State<CourseScreen> createState() => _CourseScreenState();
}

class _CourseScreenState extends State<CourseScreen> {
  final _key = GlobalKey<LoadViewState<_CourseData>>();

  Future<_CourseData> _load() async {
    final api = context.read<SurgaltApi>();
    final accessF = api.access(widget.courseId);
    final course = await api.course(widget.courseId);
    CourseAccess access;
    try {
      access = await accessF;
    } on ApiException catch (e) {
      if (e.status == 401) rethrow;
      access = CourseAccess.empty();
    }
    return _CourseData(course, access);
  }

  Future<void> _reload() async => _key.currentState?.reload();

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: LoadView<_CourseData>(
        key: _key,
        load: _load,
        builder: (context, d, reload) => RefreshIndicator(
          onRefresh: reload,
          child: _CourseBody(data: d, onChanged: _reload),
        ),
      ),
    );
  }
}

class _CourseBody extends StatelessWidget {
  const _CourseBody({required this.data, required this.onChanged});
  final _CourseData data;
  final Future<void> Function() onChanged;

  PublicCourse get pc => data.course;
  CourseAccess get a => data.access;

  Future<void> _enroll(BuildContext context) async {
    final api = context.read<SurgaltApi>();
    try {
      final r = await api.enroll(pc.course.id);
      if (!context.mounted) return;
      if (r.enrolled) {
        showSnack(context, '✓ Сургалтад элслээ');
        await onChanged();
      } else {
        openWeb(context, '/c/${pc.course.id}', title: pc.course.title); // төлбөр — вэбээр
      }
    } on ApiException catch (e) {
      if (!context.mounted) return;
      if (e.needCode) {
        await _unlock(context);
      } else {
        showSnack(context, e.message, error: true);
      }
    }
  }

  Future<void> _unlock(BuildContext context) async {
    final api = context.read<SurgaltApi>();
    final ok = await showDialog<bool>(context: context, builder: (c) => _UnlockDialog(api: api, courseId: pc.course.id));
    if (ok == true && context.mounted) {
      showSnack(context, '🔓 Сургалт нээгдлээ');
      await onChanged();
    }
  }

  Future<void> _teacherChat(BuildContext context) async {
    try {
      final t = await context.read<SurgaltApi>().teacherChat(pc.teacher.username);
      if (context.mounted) {
        context.push(Uri(path: '/chat/${t.conversation.id}', queryParameters: {'t': pc.teacher.name}).toString());
      }
    } catch (e) {
      if (context.mounted) showSnack(context, errorText(e), error: true);
    }
  }

  void _openLesson(BuildContext context, PublicLesson l, LessonAccessKind kind) {
    final cid = pc.course.id;
    switch (kind) {
      case LessonAccessKind.open:
      case LessonAccessKind.done:
        context.push('/course/$cid/lesson/${l.id}');
      case LessonAccessKind.needCode:
        _unlock(context);
      case LessonAccessKind.paid:
        _paywall(context, l);
      case LessonAccessKind.drip:
        final st = a.states[l.id]!;
        showDialog<void>(
          context: context,
          builder: (c) => AlertDialog(
            title: Text(st.reason == 'manual' ? 'Багш нээж өгөх хичээл' : 'Эхлээд өмнөх хичээлээ судлаарай'),
            content: Text(dripReasonText(st)),
            actions: [
              if (st.reason == 'manual')
                TextButton(
                  onPressed: () {
                    Navigator.pop(c);
                    openWeb(context, '/c/$cid#l=${l.id}', title: l.title); // нээлгэх хүсэлт — вэбээр
                  },
                  child: const Text('Хүсэлт илгээх'),
                ),
              FilledButton(onPressed: () => Navigator.pop(c), child: const Text('Ойлголоо')),
            ],
          ),
        );
      case LessonAccessKind.blocked:
        final b = a.blocks[l.id]!;
        showDialog<void>(
          context: context,
          builder: (c) => AlertDialog(
            title: Text(b.reason.startsWith('Шалгалт') ? 'Шалгалт хаагдсан байна' : 'Энэ хичээл хаагдсан байна'),
            content: Text(blockedText(b, a.maxWarnings)),
            actions: [FilledButton(onPressed: () => Navigator.pop(c), child: const Text('Ойлголоо'))],
          ),
        );
    }
  }

  void _paywall(BuildContext context, PublicLesson l) {
    final c = pc.course;
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      builder: (s) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 20),
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Text('Энэ хичээл төлбөртэй', style: Theme.of(s).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w700)),
            const SizedBox(height: 6),
            Text('Төлбөрийг surgalt.mn-ийн аюулгүй төлбөрийн хуудсаар (QPay) төлнө.',
                style: TextStyle(color: Theme.of(s).colorScheme.onSurfaceVariant)),
            const SizedBox(height: 16),
            if (c.price > 0)
              FilledButton(
                onPressed: () {
                  Navigator.pop(s);
                  openWeb(context, '/c/${c.id}', title: c.title);
                },
                child: Text('Сургалтыг бүтнээр нь авах · ${money(c.price)}'),
              ),
            if (l.price > 0) ...[
              const SizedBox(height: 8),
              OutlinedButton(
                onPressed: () {
                  Navigator.pop(s);
                  openWeb(context, '/c/${c.id}#l=${l.id}', title: l.title);
                },
                child: Text('Зөвхөн энэ хичээлийг авах · ${money(l.price)}'),
              ),
            ],
            if (c.price == 0 && l.price == 0)
              FilledButton(
                onPressed: () {
                  Navigator.pop(s);
                  openWeb(context, '/c/${c.id}', title: c.title);
                },
                child: const Text('Багцаар нээх'),
              ),
          ]),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final c = pc.course;
    final cs = Theme.of(context).colorScheme;
    final me = context.read<Session>().user;
    final isOwner = a.owner; // суралцах горим: багш өөрийн сургалтад ч суралцагчийн адил (сервер owner=false өгнө)
    final teachesIt = a.teaches || (me != null && me.id == c.teacherId);
    final member = a.enrolled || a.all || a.lessons.isNotEmpty || isOwner;
    final progress = a.total > 0 ? a.done / a.total : 0.0;
    return CustomScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      slivers: [
        SliverAppBar(
          pinned: true,
          expandedHeight: 170,
          title: Text(c.title, maxLines: 1, overflow: TextOverflow.ellipsis),
          flexibleSpace: FlexibleSpaceBar(
            background: CourseCover(cover: c.cover, title: c.title, height: 230, radius: 0),
          ),
          actions: [
            IconButton(
              tooltip: 'Вэбээр нээх',
              icon: const Icon(Icons.public),
              onPressed: () => openWeb(context, '/c/${c.id}', title: c.title),
            ),
          ],
        ),
        SliverToBoxAdapter(
          child: ContentWidth(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Semantics(
                  header: true,
                  child: Text(c.title, style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
                ),
                const SizedBox(height: 10),
                InkWell(
                  onTap: pc.teacher.username.isEmpty
                      ? null
                      : () => openWeb(context, '/t/${pc.teacher.username}', title: pc.teacher.name),
                  child: Row(children: [
                    Avatar(url: pc.teacher.avatarUrl, name: pc.teacher.name, size: 36),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(pc.teacher.name, style: const TextStyle(fontWeight: FontWeight.w600)),
                        if (pc.teacher.headline.isNotEmpty)
                          Text(pc.teacher.headline, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(color: cs.onSurfaceVariant)),
                      ]),
                    ),
                  ]),
                ),
                const SizedBox(height: 12),
                Wrap(spacing: 8, runSpacing: 8, children: [
                  Tag(money(c.price), color: c.price == 0 ? Brand.success : cs.primary),
                  Tag('${pc.lessons.length} хичээл', icon: Icons.play_lesson_outlined),
                  if (c.freeLessonCount > 0 && c.price > 0) Tag('${c.freeLessonCount} үнэгүй хичээл', color: Brand.success),
                  if (c.certificate) const Tag('Сертификаттай', icon: Icons.workspace_premium_outlined),
                  if (c.locked) const Tag('Нууц үгтэй', icon: Icons.lock_outline),
                  if (c.drip) const Tag('Дараалсан нээлттэй', icon: Icons.stairs_outlined),
                ]),
                if (c.description.isNotEmpty) ...[
                  const SizedBox(height: 12),
                  Text(c.description, style: Theme.of(context).textTheme.bodyLarge),
                ],
                if (member && a.total > 0) ...[
                  const SizedBox(height: 16),
                  Semantics(
                    label: 'Явц: ${a.total} хичээлээс ${a.done} дууссан',
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text('${a.done}/${a.total} дууссан', style: const TextStyle(fontWeight: FontWeight.w600)),
                      const SizedBox(height: 6),
                      ClipRRect(
                        borderRadius: BorderRadius.circular(8),
                        child: LinearProgressIndicator(value: progress, minHeight: 8),
                      ),
                    ]),
                  ),
                ],
                const SizedBox(height: 16),
                _actions(context, isOwner, member, teachesIt),
                // Суралцагчийн өөрийн хамтын ажиллагаа: хэмжих зүйлгүй эсвэл хуучин сервер бол юу ч харагдахгүй.
                // Сэргээх бүрт (шинэ data) дахин ачаална.
                if (member && !isOwner && !teachesIt) MyCollabCard(key: ObjectKey(data), courseId: c.id),
              ]),
            ),
          ),
        ),
        for (final sec in pc.groupedSections) ...[
          if (sec.title.isNotEmpty)
            SliverToBoxAdapter(
              child: ContentWidth(
                child: SectionTitle(sec.title,
                    trailing: member
                        ? Padding(
                            padding: const EdgeInsets.only(right: 8),
                            child: Text('${sec.lessons.where((l) => a.isDone(l.id)).length}/${sec.lessons.length}',
                                style: TextStyle(color: cs.onSurfaceVariant)),
                          )
                        : null),
              ),
            ),
          SliverList.builder(
            itemCount: sec.lessons.length,
            itemBuilder: (context, i) {
              final l = sec.lessons[i];
              final kind = lessonAccessKind(l, a);
              return ContentWidth(child: _LessonRow(lesson: l, index: pc.lessons.indexOf(l) + 1, kind: kind, access: a, onTap: () => _openLesson(context, l, kind)));
            },
          ),
        ],
        const SliverToBoxAdapter(child: SizedBox(height: 32)),
      ],
    );
  }

  Widget _actions(BuildContext context, bool isOwner, bool member, bool teachesIt) {
    final c = pc.course;
    final buttons = <Widget>[];
    if (isOwner) {
      buttons.add(FilledButton.icon(
        onPressed: () => context.push('/teacher/course/${c.id}'),
        icon: const Icon(Icons.dashboard_outlined),
        label: const Text('Багшийн хэсэг'),
      ));
    } else if (a.needCode && !a.all) {
      buttons.add(FilledButton.icon(
        onPressed: () => _unlock(context),
        icon: const Icon(Icons.key_outlined),
        label: const Text('Нууц үгээр нээх'),
      ));
    } else if (c.price == 0 && !a.enrolled) {
      buttons.add(BusyButton(onPressed: () => _enroll(context), icon: const Icon(Icons.how_to_reg_outlined), child: const Text('Сургалтад элсэх')));
    } else if (c.price > 0 && !a.all) {
      buttons.add(FilledButton.icon(
        onPressed: () => openWeb(context, '/c/${c.id}', title: c.title),
        icon: const Icon(Icons.shopping_cart_outlined),
        label: Text('Худалдаж авах · ${money(c.price)}'),
      ));
    }
    if (teachesIt && !isOwner) {
      buttons.add(OutlinedButton.icon(
        onPressed: () => context.push('/teacher/course/${c.id}'),
        icon: const Icon(Icons.dashboard_outlined),
        label: const Text('Багшийн хэсэг'),
      ));
    }
    if (member) {
      buttons.add(OutlinedButton.icon(
        onPressed: () => context.push('/course/${c.id}/chat'),
        icon: const Icon(Icons.groups_outlined),
        label: const Text('Бүлэг чат'),
      ));
    }
    if (!isOwner && !teachesIt && pc.teacher.username.isNotEmpty) {
      buttons.add(BusyButton(
        outlined: true,
        onPressed: () => _teacherChat(context),
        icon: const Icon(Icons.chat_bubble_outline),
        child: const Text('Багштай чатлах'),
      ));
    }
    return Wrap(spacing: 8, runSpacing: 8, children: buttons);
  }
}

class _LessonRow extends StatelessWidget {
  const _LessonRow({required this.lesson, required this.index, required this.kind, required this.access, required this.onTap});
  final PublicLesson lesson;
  final int index;
  final LessonAccessKind kind;
  final CourseAccess access;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final l = lesson;
    final (IconData icon, Color color, String note) = switch (kind) {
      LessonAccessKind.done => (Icons.check_circle, Brand.success, 'Дууссан'),
      LessonAccessKind.open => (Icons.play_circle_outline, cs.primary, l.isFree && !access.all && !access.owner ? 'Үнэгүй' : ''),
      LessonAccessKind.paid => (Icons.lock_outline, cs.onSurfaceVariant, l.price > 0 ? money(l.price) : 'Багцаар нээгдэнэ'),
      LessonAccessKind.needCode => (Icons.key_outlined, cs.onSurfaceVariant, 'Нууц үгтэй'),
      LessonAccessKind.drip => (Icons.hourglass_top, Brand.amberInk, dripShortText(access.states[l.id]!)),
      LessonAccessKind.blocked => (Icons.block, Brand.danger, 'Хаагдсан'),
    };
    final kindLabel = l.isExam ? 'Шалгалт' : (l.isAssignment ? 'Даалгавар' : '');
    return ListTile(
      onTap: onTap,
      leading: CircleAvatar(
        backgroundColor: color.withValues(alpha: .12),
        child: Icon(icon, color: color, semanticLabel: note.isEmpty ? null : note),
      ),
      title: Text('$index. ${l.title}', maxLines: 2, overflow: TextOverflow.ellipsis),
      subtitle: (note.isEmpty && kindLabel.isEmpty && l.activeMin == 0)
          ? null
          : Text(
              [
                if (kindLabel.isNotEmpty) kindLabel,
                if (l.activeMin > 0) '${l.activeMin} мин',
                if (note.isNotEmpty) note,
              ].join(' · '),
              style: TextStyle(color: kind == LessonAccessKind.drip ? Brand.amberInk : null),
            ),
      trailing: const Icon(Icons.chevron_right),
    );
  }
}

class _UnlockDialog extends StatefulWidget {
  const _UnlockDialog({required this.api, required this.courseId});
  final SurgaltApi api;
  final String courseId;
  @override
  State<_UnlockDialog> createState() => _UnlockDialogState();
}

class _UnlockDialogState extends State<_UnlockDialog> {
  final _code = TextEditingController();
  String? _error;
  bool _busy = false;

  @override
  void dispose() {
    _code.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final code = _code.text.trim();
    if (code.length < 4) {
      setState(() => _error = 'Нууц үг дор хаяж 4 тэмдэгт');
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await widget.api.unlock(widget.courseId, code);
      if (mounted) Navigator.pop(context, true);
    } catch (e) {
      if (mounted) setState(() => _error = errorText(e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
        title: const Text('Нууц үгтэй сургалт'),
        content: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Text('Багшаас авсан нууц үгээ оруулбал бүх хичээл нээгдэнэ.'),
          const SizedBox(height: 12),
          TextField(
            controller: _code,
            autofocus: true,
            onSubmitted: (_) => _submit(),
            decoration: InputDecoration(labelText: 'Нууц үг', errorText: _error),
          ),
        ]),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Болих')),
          FilledButton(
            onPressed: _busy ? null : _submit,
            child: _busy
                ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
                : const Text('Нээх'),
          ),
        ],
      );
}
