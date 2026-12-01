import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/session.dart';
import '../auth/auth_screens.dart';
import '../notifications/notifications_controller.dart';

/// Доод цэс: Нүүр, Хайх, Мэдэгдэл (уншаагүйн тэмдэг), Чат, Профайл. Өргөн дэлгэцэд (таблет) хажуугийн цэс.
class HomeShell extends StatefulWidget {
  const HomeShell({super.key, required this.shell});
  final StatefulNavigationShell shell;

  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  bool _consentAsked = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      final n = context.read<NotificationsController>();
      if (!n.loaded) n.refresh();
      _maybeConsent();
    });
  }

  void _maybeConsent() {
    final u = context.read<Session>().user;
    if (!_consentAsked && u != null && u.consentNeeded) {
      _consentAsked = true;
      showConsentDialog(context);
    }
  }

  void _go(int i) => widget.shell.goBranch(i, initialLocation: i == widget.shell.currentIndex);

  @override
  Widget build(BuildContext context) {
    final unread = context.select<NotificationsController, int>((n) => n.unread);
    final bell = Badge(
      isLabelVisible: unread > 0,
      label: Text(unread > 99 ? '99+' : '$unread'),
      child: const Icon(Icons.notifications_outlined),
    );
    final bellOn = Badge(
      isLabelVisible: unread > 0,
      label: Text(unread > 99 ? '99+' : '$unread'),
      child: const Icon(Icons.notifications),
    );
    final bellLabel = unread > 0 ? 'Мэдэгдэл, $unread уншаагүй' : 'Мэдэгдэл';
    final wide = MediaQuery.sizeOf(context).width >= 840;
    if (wide) {
      return Scaffold(
        body: Row(children: [
          NavigationRail(
            selectedIndex: widget.shell.currentIndex,
            onDestinationSelected: _go,
            labelType: NavigationRailLabelType.all,
            destinations: [
              const NavigationRailDestination(icon: Icon(Icons.home_outlined), selectedIcon: Icon(Icons.home), label: Text('Нүүр')),
              const NavigationRailDestination(icon: Icon(Icons.search), label: Text('Хайх')),
              NavigationRailDestination(icon: Semantics(label: bellLabel, child: bell), selectedIcon: bellOn, label: const Text('Мэдэгдэл')),
              const NavigationRailDestination(icon: Icon(Icons.chat_bubble_outline), selectedIcon: Icon(Icons.chat_bubble), label: Text('Чат')),
              const NavigationRailDestination(icon: Icon(Icons.person_outline), selectedIcon: Icon(Icons.person), label: Text('Профайл')),
            ],
          ),
          const VerticalDivider(width: 1),
          Expanded(child: widget.shell),
        ]),
      );
    }
    return Scaffold(
      body: widget.shell,
      bottomNavigationBar: NavigationBar(
        selectedIndex: widget.shell.currentIndex,
        onDestinationSelected: _go,
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
        destinations: [
          const NavigationDestination(icon: Icon(Icons.home_outlined), selectedIcon: Icon(Icons.home), label: 'Нүүр'),
          const NavigationDestination(icon: Icon(Icons.search), label: 'Хайх'),
          NavigationDestination(icon: bell, selectedIcon: bellOn, label: 'Мэдэгдэл', tooltip: bellLabel),
          const NavigationDestination(icon: Icon(Icons.chat_bubble_outline), selectedIcon: Icon(Icons.chat_bubble), label: 'Чат'),
          const NavigationDestination(icon: Icon(Icons.person_outline), selectedIcon: Icon(Icons.person), label: 'Профайл'),
        ],
      ),
    );
  }
}
