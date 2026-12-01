import 'package:material_ui/material_ui.dart';

import 'api/surgalt_api.dart';
import 'app.dart';
import 'core/api_client.dart';
import 'core/config.dart';
import 'core/push.dart';
import 'core/push_firebase.dart';
import 'core/realtime.dart';
import 'core/session.dart';
import 'features/notifications/notifications_controller.dart';
import 'features/web/web_session.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final config = AppConfig.fromEnvironment();
  final session = Session(store: SecureKeyValueStore());
  final client = ApiClient(config: config);
  client.tokenProvider = () => session.token;
  client.onUnauthorized = () => session.expire(); // 401 → сесс цэвэрлэж, нэвтрэх дэлгэц рүү
  final api = SurgaltApi(client);
  final realtime = Realtime(config);
  final notifications = NotificationsController(api, realtime);
  // Push: firebase.json-гүй build-д backend null → бүрэн унтраалттай (зөвшөөрөл асуухгүй).
  final push = PushService(
    backend: createFirebasePushBackend(),
    api: api,
    session: session,
    markRead: notifications.markReadById,
    onForeground: (_) => notifications.refresh(),
  );
  // Өөрөө гарахад: Bearer арилахаас өмнө серверээс төхөөрөмжийг хасна.
  session.logoutHooks.add(push.beforeLogout);
  session.signOutHooks.addAll([
    () async => realtime.stop(),
    () async => notifications.reset(),
    push.onSignedOut, // 401/хугацаа дууссан үед ч: локал төлөв + FCM токеныг локалд устгах
    clearWebData, // WebView-ийн sg_token/sg_user, кэш, күүки
  ]);
  await session.restore();
  push.start(); // Firebase эхлүүлэх, хаалттай апп-ыг нээсэн мэдэгдэл — эхний frame-ийг хүлээлгэхгүй
  runApp(SurgaltApp(
    config: config,
    api: api,
    session: session,
    realtime: realtime,
    notifications: notifications,
    push: push,
  ));
}
