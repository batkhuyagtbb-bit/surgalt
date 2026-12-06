import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../api/surgalt_api.dart';
import '../../core/format.dart';
import '../../core/links.dart';
import '../../core/config.dart';
import '../../models/misc.dart';
import '../../nav.dart';
import '../../widgets/common.dart';
import 'notifications_controller.dart';

/// Мэдэгдлийн төрлөөр дүрс (app.js N_TYPE).
IconData notificationIcon(String type) => switch (type) {
      'message' || 'comment' || 'reply' => Icons.chat_bubble_outline,
      'booking' => Icons.event_outlined,
      'payout' || 'purchase' => Icons.payments_outlined,
      'enroll' => Icons.school_outlined,
      'profile_view' || 'course_view' => Icons.visibility_outlined,
      'lesson_view' => Icons.play_circle_outline,
      'phone_view' => Icons.phone_outlined,
      'storage' => Icons.folder_outlined,
      'report' || 'violation' || 'peer_alert' => Icons.warning_amber_rounded,
      'blocked' || 'unblock' || 'access_request' || 'access_granted' => Icons.lock_outline,
      'assignment' => Icons.attach_file,
      'grade' => Icons.check_circle_outline,
      'exam' => Icons.assignment_turned_in_outlined,
      'remind' => Icons.campaign_outlined,
      'rank' => Icons.military_tech_outlined,
      'review' || 'book_view' => Icons.menu_book_outlined,
      _ => Icons.notifications_none,
    };

class NotificationsScreen extends StatefulWidget {
  const NotificationsScreen({super.key});
  @override
  State<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends State<NotificationsScreen> {
  bool _unreadOnly = false;
  final Map<String, String> _done = {}; // мэдэгдлийн ID → гүйцэтгэсэн үйлдлийн шошго

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) context.read<NotificationsController>().refresh();
    });
  }

  Future<void> _tap(AppNotification n) async {
    final ctl = context.read<NotificationsController>();
    ctl.markRead(n);
    if (n.link.isNotEmpty) openLink(context, n.link, title: n.title);
  }

  Future<void> _action(AppNotification n, ActionLink a) async {
    final api = context.read<SurgaltApi>();
    context.read<NotificationsController>().markRead(n);
    try {
      String label;
      if (a.kind == 'unblock' && a.args.length >= 2) {
        final r = await api.unblockStudent(a.args[0], a.args.sublist(1).join(':'));
        label = r['exam'] == true
            ? '✓ Шалгалт дахин нээгдлээ (+1 оролдлого)'
            : r['unblocked'] == true
                ? '✓ Дахин нээгдлээ — суралцагчид мэдэгдлээ'
                : '✓ Аль хэдийн нээлттэй';
      } else if (a.kind == 'grant' && a.args.length >= 2) {
        final r = await api.grantAccess(a.args[0], a.args[1], a.args.length > 2 ? a.args[2] : '');
        label = r['open'] == true && r['granted'] != true ? '✓ Аль хэдийн нээлттэй' : '✓ Нээгдлээ — суралцагчид мэдэгдлээ';
      } else {
        return;
      }
      if (mounted) setState(() => _done[n.id] = label);
    } catch (e) {
      if (mounted) showSnack(context, errorText(e), error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final ctl = context.watch<NotificationsController>();
    final items = _unreadOnly ? ctl.items.where((n) => !n.read).toList() : ctl.items;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Мэдэгдэл'),
        actions: [
          if (ctl.items.any((n) => !n.read))
            IconButton(
              tooltip: 'Бүгдийг уншсан болгох',
              icon: const Icon(Icons.done_all),
              onPressed: () async {
                try {
                  await ctl.markAllRead();
                  if (context.mounted) showSnack(context, '✓ Бүх мэдэгдлийг уншсан болголоо');
                } catch (e) {
                  if (context.mounted) showSnack(context, errorText(e), error: true);
                }
              },
            ),
        ],
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(52),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(12, 0, 12, 8),
            child: Row(children: [
              ChoiceChip(label: const Text('Бүгд'), selected: !_unreadOnly, onSelected: (_) => setState(() => _unreadOnly = false)),
              const SizedBox(width: 8),
              ChoiceChip(
                label: Text(ctl.unread > 0 ? 'Уншаагүй (${ctl.unread})' : 'Уншаагүй'),
                selected: _unreadOnly,
                onSelected: (_) => setState(() => _unreadOnly = true),
              ),
            ]),
          ),
        ),
      ),
      body: ContentWidth(child: _body(ctl, items)),
    );
  }

  Widget _body(NotificationsController ctl, List<AppNotification> items) {
    if (!ctl.loaded && ctl.error != null) return ErrorView(error: ctl.error!, onRetry: ctl.refresh);
    if (!ctl.loaded) return const Center(child: CircularProgressIndicator());
    final cfg = context.read<AppConfig>();
    return RefreshIndicator(
      onRefresh: ctl.refresh,
      child: items.isEmpty
          ? ListView(physics: const AlwaysScrollableScrollPhysics(), children: [
              EmptyView(
                icon: Icons.notifications_none,
                title: _unreadOnly ? 'Уншаагүй мэдэгдэл алга' : 'Одоогоор мэдэгдэл алга',
                subtitle: _unreadOnly ? 'Бүгдийг нь уншсан байна.' : 'Шинэ зүйл болоход энд харагдана.',
              ),
            ])
          : ListView.separated(
              physics: const AlwaysScrollableScrollPhysics(),
              itemCount: items.length + 1,
              separatorBuilder: (_, _) => const Divider(height: 1, indent: 72),
              itemBuilder: (context, i) {
                if (i == items.length) {
                  if (!ctl.more || _unreadOnly) return const SizedBox(height: 24);
                  return Padding(
                    padding: const EdgeInsets.all(12),
                    child: Center(
                      child: ctl.loadingOlder
                          ? const CircularProgressIndicator()
                          : TextButton(onPressed: ctl.loadOlder, child: const Text('Өмнөх мэдэгдлүүдийг харах')),
                    ),
                  );
                }
                final n = items[i];
                final act = mapLink(n.link, cfg);
                return _NotificationTile(
                  n: n,
                  action: act is ActionLink ? act : null,
                  doneLabel: _done[n.id],
                  onTap: () => _tap(n),
                  onAction: act is ActionLink ? () => _action(n, act) : null,
                );
              },
            ),
    );
  }
}

class _NotificationTile extends StatelessWidget {
  const _NotificationTile({required this.n, required this.onTap, this.action, this.onAction, this.doneLabel});
  final AppNotification n;
  final VoidCallback onTap;
  final ActionLink? action;
  final Future<void> Function()? onAction;
  final String? doneLabel;

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final leading = n.actor != null
        ? Stack(clipBehavior: Clip.none, children: [
            Avatar(url: n.actor!.avatarUrl, name: n.actor!.name, size: 44),
            Positioned(
              right: -4,
              bottom: -4,
              child: CircleAvatar(radius: 11, backgroundColor: cs.primary, child: Icon(notificationIcon(n.type), size: 13, color: cs.onPrimary)),
            ),
          ])
        : CircleAvatar(radius: 22, backgroundColor: cs.primaryContainer, child: Icon(notificationIcon(n.type), color: cs.onPrimaryContainer));
    return Semantics(
      label: n.read ? null : 'Уншаагүй',
      child: InkWell(
        onTap: onTap,
        child: Container(
          color: n.read ? null : cs.primary.withValues(alpha: .05),
          padding: const EdgeInsets.fromLTRB(16, 12, 12, 12),
          child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            leading,
            const SizedBox(width: 12),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(n.title, style: TextStyle(fontWeight: n.read ? FontWeight.w500 : FontWeight.w700)),
                if (n.body.isNotEmpty) ...[
                  const SizedBox(height: 2),
                  Text(n.body, maxLines: 3, overflow: TextOverflow.ellipsis, style: TextStyle(color: cs.onSurfaceVariant)),
                ],
                const SizedBox(height: 4),
                Text(ago(n.createdAt), style: TextStyle(color: cs.onSurfaceVariant, fontSize: 12)),
                if (action != null) ...[
                  const SizedBox(height: 8),
                  doneLabel != null
                      ? Text(doneLabel!, style: TextStyle(color: cs.tertiary, fontWeight: FontWeight.w600))
                      : BusyButton(
                          outlined: true,
                          onPressed: onAction,
                          icon: const Icon(Icons.lock_open, size: 18),
                          child: Text(action!.kind == 'unblock' ? 'Дахин нээх' : 'Нээх'),
                        ),
                ],
              ]),
            ),
            if (!n.read)
              Padding(
                padding: const EdgeInsets.only(top: 6, left: 6),
                child: CircleAvatar(radius: 5, backgroundColor: cs.primary),
              ),
          ]),
        ),
      ),
    );
  }
}
