import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';

import 'core/config.dart';
import 'core/links.dart';
import 'widgets/common.dart';

/// Сайтын хуудсыг апп доторх WebView-д (нэвтэрсэн сесстэй) нээнэ.
void openWeb(BuildContext context, String path, {String? title}) {
  final q = <String, String>{'u': path};
  if (title != null && title.isNotEmpty) q['t'] = title;
  context.push(Uri(path: '/web', queryParameters: q).toString());
}

Future<void> openExternal(BuildContext context, Uri uri) async {
  try {
    final ok = await launchUrl(uri, mode: LaunchMode.externalApplication);
    if (!ok && context.mounted) showSnack(context, 'Холбоосыг нээж чадсангүй', error: true);
  } catch (_) {
    if (context.mounted) showSnack(context, 'Холбоосыг нээж чадсангүй', error: true);
  }
}

/// Сайтын холбоосыг (мэдэгдэл, хичээл доторх холбоос) зохих дэлгэц рүү нээнэ. Үйлдлийн холбоос
/// (unblock:/grant:) бол false буцаана — дуудагч өөрөө товчоор шийднэ.
bool openLink(BuildContext context, String link, {String? title}) {
  final cfg = context.read<AppConfig>();
  final m = mapLink(link, cfg);
  switch (m) {
    case RouteLink(:final location):
      // Доод цэсний таб (/home г.м) бол тэр таб руу шилжинэ — shell-ийг дээр нь давхар push хийхгүй.
      if (tabRoots.contains(location)) {
        context.go(location);
      } else {
        context.push(location);
      }
      return true;
    case WebLink(:final path):
      openWeb(context, path, title: title);
      return true;
    case ExternalLink(:final uri):
      openExternal(context, uri);
      return true;
    case ActionLink():
    case NoLink():
      return false;
  }
}

/// Доод цэсний табуудын зам (router.dart-ийн StatefulShellRoute).
const tabRoots = {'/home', '/search', '/notifications', '/chats', '/profile'};

/// Мэдэгдэл дээр дарсан (push): мэдэгдлийн жагсаалттай ижил [openLink]; үйлдлийн (`grant:`/`unblock:`)
/// эсвэл холбоосгүй бол «Мэдэгдэл» таб — тэнд «Нээх»/«Дахин нээх» товч байгаа.
void openNotificationTarget(BuildContext context, String link, {String? title}) {
  if (!openLink(context, link, title: title)) context.go('/notifications');
}

/// Push-ийн tap-ыг router-ийн navigator-оор нээнэ. Navigator хараахан бүтээгдээгүй (cold start-ын эхний
/// frame) бол false — дуудагч дараагийн frame-д дахин оролдоно.
bool openPushTarget(GoRouter router, String link, {String? title}) {
  final ctx = router.routerDelegate.navigatorKey.currentContext;
  if (ctx == null || !ctx.mounted) return false;
  openNotificationTarget(ctx, link, title: title);
  return true;
}
