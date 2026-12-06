import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'api/surgalt_api.dart';
import 'core/config.dart';
import 'core/push.dart';
import 'core/realtime.dart';
import 'core/session.dart';
import 'core/where.dart';
import 'features/notifications/notifications_controller.dart';
import 'nav.dart';
import 'router.dart';
import 'theme.dart';

/// Апп-ын үндэс: үйлчилгээнүүдийг Provider-оор өгч, нэвтрэлтийн төлөв ба апп-ын амьдралын мөчлөгөөр
/// WebSocket-ыг асаах/унтраах, push бүртгэлийг шинэчлэх, токены хугацааг шалгана.
class SurgaltApp extends StatefulWidget {
  const SurgaltApp({
    super.key,
    required this.config,
    required this.api,
    required this.session,
    required this.realtime,
    required this.notifications,
    required this.push,
  });

  final AppConfig config;
  final SurgaltApi api;
  final Session session;
  final Realtime realtime;
  final NotificationsController notifications;
  final PushService push;

  @override
  State<SurgaltApp> createState() => _SurgaltAppState();
}

class _SurgaltAppState extends State<SurgaltApp> with WidgetsBindingObserver {
  late final GoRouter _router = buildRouter(widget.session);
  String? _connectedToken;
  WhereReport? _where; // серверт сүүлд мэдэгдсэн байршил

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    widget.session.addListener(_syncRealtime);
    widget.push.tapHandler = _openPush; // cold start-ын хүлээгдэж буй tap ч энд ирнэ
    _router.routerDelegate.addListener(_tellWhere);
    _syncRealtime();
  }

  /// Апп-ын яг аль хэсэгт байгаагаа серверт мэдэгдэнэ (дэлгэц солигдох бүрт) — багш нь чатын жагсаалтаас харна.
  void _tellWhere() {
    if (widget.session.token == null) {
      _where = null;
      return;
    }
    final w = whereOf(_router.routerDelegate.currentConfiguration.uri);
    if (w == _where) return;
    _where = w;
    widget.api.tellWhere(path: w.path, hash: w.hash, act: w.act).catchError((Object _) {
      _where = null; // дараагийн шилжилтэд дахин оролдоно
    });
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    widget.session.removeListener(_syncRealtime);
    widget.push.tapHandler = null;
    _router.routerDelegate.removeListener(_tellWhere);
    _router.dispose();
    super.dispose();
  }

  void _syncRealtime() {
    final t = widget.session.token;
    if (t == null) {
      _connectedToken = null;
      widget.realtime.stop();
      return;
    }
    if (t != _connectedToken) {
      _connectedToken = t;
      widget.realtime.start(t);
      widget.notifications.refresh();
      widget.push.sync(); // нэвтэрсэн / сесс сэргэсэн: зөвшөөрөл → токен → бүртгэл
      _where = null;
      _tellWhere();
    }
  }

  /// Push мэдэгдэл дээр дарсан (уншсан болгохыг PushService хийсэн). Router-ийн navigator бэлэн болтол
  /// дараагийн frame-ийг хүлээнэ (cold start).
  void _openPush(PushMessage m, [int attempt = 0]) {
    if (!mounted) return;
    if (openPushTarget(_router, m.link, title: m.title)) return;
    if (attempt >= 30) return;
    WidgetsBinding.instance.addPostFrameCallback((_) => _openPush(m, attempt + 1));
    WidgetsBinding.instance.ensureVisualUpdate();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      widget.session.checkExpiry().then((ok) {
        final t = widget.session.token;
        if (ok && t != null) {
          widget.realtime.start(t);
          widget.notifications.refresh(); // арын горимд байхад ирсэн мэдэгдэл
          widget.push.sync(); // тохиргооноос мэдэгдэл асаасан/хаасан байж болно
          _where = null; // сервер дахин ассан байж болно — байршлаа дахин мэдэгдэнэ
          _tellWhere();
        }
      });
    } else if (state == AppLifecycleState.paused) {
      widget.realtime.stop(); // батарей хэмнэнэ; буцаж ороход дахин холбогдоно
    }
  }

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        Provider<AppConfig>.value(value: widget.config),
        Provider<SurgaltApi>.value(value: widget.api),
        Provider<Realtime>.value(value: widget.realtime),
        ChangeNotifierProvider<Session>.value(value: widget.session),
        ChangeNotifierProvider<NotificationsController>.value(value: widget.notifications),
        ChangeNotifierProvider<PushService>.value(value: widget.push),
      ],
      child: MaterialApp.router(
        title: 'surgalt.mn',
        debugShowCheckedModeBanner: false,
        theme: buildTheme(Brightness.light),
        darkTheme: buildTheme(Brightness.dark),
        themeMode: ThemeMode.system,
        // Material-ийн бэлэн текст (буцах, хаах, огноо) монголоор.
        locale: const Locale('mn'),
        supportedLocales: const [Locale('mn'), Locale('en')],
        localizationsDelegates: GlobalMaterialLocalizations.delegates,
        routerConfig: _router,
      ),
    );
  }
}
