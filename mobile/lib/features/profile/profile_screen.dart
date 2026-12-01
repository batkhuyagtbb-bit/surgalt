import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../api/surgalt_api.dart';
import '../../core/api_client.dart';
import '../../core/config.dart';
import '../../core/push.dart';
import '../../core/session.dart';
import '../../models/misc.dart';
import '../../nav.dart';
import '../../widgets/common.dart';

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});
  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  Future<List<MyCourse>>? _courses;
  bool _loggingOut = false;

  @override
  void initState() {
    super.initState();
    _courses = context.read<SurgaltApi>().myCourses();
  }

  Future<void> _refresh() async {
    final api = context.read<SurgaltApi>();
    final session = context.read<Session>();
    setState(() => _courses = api.myCourses());
    try {
      await session.updateUser(await api.me());
    } catch (_) {}
  }

  Future<void> _logout() async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        title: const Text('Гарах уу?'),
        content: const Text('Энэ төхөөрөмж дээрх нэвтрэлт, вэбийн сесс устгагдаж, мэдэгдэл энэ утсанд ирэхээ болино.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Болих')),
          FilledButton(onPressed: () => Navigator.pop(c, true), child: const Text('Гарах')),
        ],
      ),
    );
    if (ok != true || !mounted || _loggingOut) return;
    setState(() => _loggingOut = true);
    // logout: эхлээд push төхөөрөмжийг серверээс хасна (Bearer хэвээр, хугацаа хязгаартай), дараа нь сесс цэвэрлэнэ.
    await context.read<Session>().logout();
    if (mounted) setState(() => _loggingOut = false);
  }

  @override
  Widget build(BuildContext context) {
    final session = context.watch<Session>();
    final u = session.user;
    final cs = Theme.of(context).colorScheme;
    final cfg = context.read<AppConfig>();
    if (u == null) return const Scaffold(body: SizedBox.shrink());
    final exp = session.tokenInfo?.expiresAt?.toLocal();
    return Scaffold(
      appBar: AppBar(title: const Text('Профайл')),
      body: RefreshIndicator(
        onRefresh: _refresh,
        child: ContentWidth(
          child: ListView(physics: const AlwaysScrollableScrollPhysics(), padding: const EdgeInsets.only(bottom: 32), children: [
            Padding(
              padding: const EdgeInsets.all(16),
              child: Row(children: [
                Avatar(url: u.avatarUrl, name: u.name, size: 64),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(u.name, style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w700)),
                    Text('@${u.username}', style: TextStyle(color: cs.onSurfaceVariant)),
                    if (u.email.isNotEmpty) Text(u.email, style: TextStyle(color: cs.onSurfaceVariant)),
                    if (u.headline.isNotEmpty) ...[const SizedBox(height: 4), Text(u.headline)],
                  ]),
                ),
              ]),
            ),
            ListTile(
              leading: const Icon(Icons.person_outline),
              title: const Text('Профайл үзэх'),
              trailing: const Icon(Icons.open_in_new, size: 18),
              onTap: () => openWeb(context, '/t/${u.username}', title: u.name),
            ),
            ListTile(
              leading: const Icon(Icons.edit_outlined),
              title: const Text('Профайл засах'),
              trailing: const Icon(Icons.open_in_new, size: 18),
              onTap: () => openWeb(context, '/t/${u.username}#profile', title: 'Профайл засах'),
            ),
            ListTile(
              leading: const Icon(Icons.style_outlined),
              title: const Text('Flash card давтах'),
              onTap: () => context.push('/cards'),
            ),
            const PushStatusTile(),
            const Divider(),
            _teacherSection(u.username),
            const Divider(),
            ListTile(
              leading: const Icon(Icons.settings_outlined),
              title: const Text('Тохиргоо'),
              trailing: const Icon(Icons.open_in_new, size: 18),
              onTap: () => openWeb(context, '/t/${u.username}#settings', title: 'Тохиргоо'),
            ),
            ListTile(
              leading: const Icon(Icons.description_outlined),
              title: const Text('Үйлчилгээний нөхцөл'),
              onTap: () => openWeb(context, '/terms', title: 'Үйлчилгээний нөхцөл'),
            ),
            ListTile(
              leading: const Icon(Icons.privacy_tip_outlined),
              title: const Text('Нууцлалын бодлого'),
              onTap: () => openWeb(context, '/privacy', title: 'Нууцлалын бодлого'),
            ),
            ListTile(
              leading: Icon(Icons.logout, color: cs.error),
              title: Text('Гарах', style: TextStyle(color: cs.error, fontWeight: FontWeight.w600)),
              trailing: _loggingOut ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2)) : null,
              onTap: _loggingOut ? null : _logout,
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
              child: Text(
                'surgalt.mn апп 1.0.0 · ${cfg.host}${exp != null ? '\nНэвтрэлт ${exp.year}.${exp.month.toString().padLeft(2, '0')}.${exp.day.toString().padLeft(2, '0')} хүртэл хүчинтэй' : ''}',
                style: TextStyle(color: cs.onSurfaceVariant, fontSize: 12),
              ),
            ),
          ]),
        ),
      ),
    );
  }

  Widget _teacherSection(String username) {
    return FutureBuilder<List<MyCourse>>(
      future: _courses,
      builder: (context, snap) {
        if (snap.connectionState != ConnectionState.done) {
          return const ListTile(leading: Icon(Icons.school_outlined), title: Text('Багшийн хэсэг'), trailing: SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2)));
        }
        final err = snap.error;
        if (err is ApiException && err.planExpired) {
          return ListTile(
            leading: const Icon(Icons.school_outlined),
            title: const Text('Багшийн хэсэг'),
            subtitle: Text(err.message),
            trailing: const Icon(Icons.open_in_new, size: 18),
            onTap: () => openWeb(context, '/t/$username#settings', title: 'Багц'),
          );
        }
        final list = snap.data ?? const <MyCourse>[];
        if (list.isEmpty) {
          return ListTile(
            leading: const Icon(Icons.school_outlined),
            title: const Text('Багшлах'),
            subtitle: const Text('Өөрийн сургалтаа үүсгэж, хичээл заах — студид'),
            trailing: const Icon(Icons.open_in_new, size: 18),
            onTap: () => openWeb(context, '/t/$username#courses', title: 'Студи'),
          );
        }
        return Column(children: [
          SectionTitle('Багшийн хэсэг'),
          ListTile(
            leading: const Icon(Icons.menu_book_outlined),
            title: const Text('Миний сургалтууд'),
            subtitle: Text('${list.length} сургалт · ${list.where((c) => c.course.published).length} нийтэлсэн'),
            trailing: const Icon(Icons.chevron_right),
            onTap: () => context.push('/teacher/courses'),
          ),
          ListTile(
            leading: const Icon(Icons.edit_note_outlined),
            title: const Text('Студи (засварлах)'),
            trailing: const Icon(Icons.open_in_new, size: 18),
            onTap: () => openWeb(context, '/t/$username#courses', title: 'Студи'),
          ),
          ListTile(
            leading: const Icon(Icons.people_outline),
            title: const Text('Суралцагчид'),
            trailing: const Icon(Icons.open_in_new, size: 18),
            onTap: () => openWeb(context, '/t/$username#students', title: 'Суралцагчид'),
          ),
          ListTile(
            leading: const Icon(Icons.account_balance_wallet_outlined),
            title: const Text('Хэтэвч, орлого'),
            trailing: const Icon(Icons.open_in_new, size: 18),
            onTap: () => openWeb(context, '/t/$username#wallet', title: 'Хэтэвч'),
          ),
        ]);
      },
    );
  }
}

/// Профайл дээрх «Мэдэгдэл» мөр: push асаалттай/хаалттай/тохируулаагүй, татгалзсан бол системийн тохиргоо нээх.
class PushStatusTile extends StatelessWidget {
  const PushStatusTile({super.key});

  @override
  Widget build(BuildContext context) {
    final push = context.watch<PushService>();
    final cs = Theme.of(context).colorScheme;
    final (IconData icon, String text, String? action, VoidCallback? onAction) = switch (push.status) {
      PushStatus.enabled => (Icons.notifications_active_outlined, 'Асаалттай — апп хаалттай үед ч утсанд ирнэ', null, null),
      PushStatus.denied => (
          Icons.notifications_off_outlined,
          'Хаалттай — утасны тохиргооноос surgalt.mn-д мэдэгдэл зөвшөөрнө үү',
          'Тохиргоо нээх',
          () async {
            final ok = await push.openSettings();
            if (!ok && context.mounted) showSnack(context, 'Тохиргоог нээж чадсангүй — утасны «Тохиргоо → Апп»-аас нээнэ үү', error: true);
          },
        ),
      PushStatus.notAsked => (Icons.notifications_none, 'Зөвшөөрөл өгөөгүй байна', 'Асаах', push.enable),
      PushStatus.error => (Icons.sync_problem_outlined, 'Утсыг бүртгэж чадсангүй — дараа автоматаар дахин оролдоно', 'Дахин оролдох', push.sync),
      PushStatus.notConfigured => (
          Icons.notifications_paused_outlined,
          'Энэ хувилбарт push тохируулаагүй — мэдэгдэл зөвхөн апп нээлттэй үед ирнэ',
          null,
          null,
        ),
      PushStatus.checking => (Icons.notifications_none, 'Шалгаж байна…', null, null),
    };
    return ListTile(
      leading: Icon(icon, color: push.status == PushStatus.enabled ? cs.primary : null),
      title: const Text('Мэдэгдэл'),
      subtitle: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(text),
        if (action != null)
          Padding(
            padding: const EdgeInsets.only(top: 4),
            child: OutlinedButton.icon(
              onPressed: onAction,
              icon: Icon(push.status == PushStatus.denied ? Icons.open_in_new : Icons.notifications_active_outlined, size: 18),
              label: Text(action),
            ),
          ),
      ]),
      isThreeLine: action != null,
    );
  }
}
