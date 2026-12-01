import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';

import '../api/surgalt_api.dart';
import 'json.dart';
import 'session.dart';

/// Firebase-ийн тохиргоо — build үед `--dart-define-from-file=firebase.json` (жишээ: `firebase.example.json`).
/// Тухайн платформын аль нэг утга дутуу бол push бүхэлдээ унтраалттай (апп өмнөх шигээ ажиллана).
class PushConfig {
  const PushConfig({
    required this.apiKey,
    required this.appId,
    required this.senderId,
    required this.projectId,
    this.iosBundleId = '',
  });

  final String apiKey;
  final String appId;
  final String senderId;
  final String projectId;
  final String iosBundleId;

  /// Build-д орсон `--dart-define` утгууд (const байх ёстой — эс бөгөөс хөрвүүлэгч оруулахгүй).
  static const Map<String, String> environment = {
    'FIREBASE_PROJECT_ID': String.fromEnvironment('FIREBASE_PROJECT_ID'),
    'FIREBASE_SENDER_ID': String.fromEnvironment('FIREBASE_SENDER_ID'),
    'FIREBASE_ANDROID_API_KEY': String.fromEnvironment('FIREBASE_ANDROID_API_KEY'),
    'FIREBASE_ANDROID_APP_ID': String.fromEnvironment('FIREBASE_ANDROID_APP_ID'),
    'FIREBASE_IOS_API_KEY': String.fromEnvironment('FIREBASE_IOS_API_KEY'),
    'FIREBASE_IOS_APP_ID': String.fromEnvironment('FIREBASE_IOS_APP_ID'),
    'FIREBASE_IOS_BUNDLE_ID': String.fromEnvironment('FIREBASE_IOS_BUNDLE_ID'),
  };

  /// [platform]-ын тохиргоо; дутуу эсвэл дэмжигдэхгүй платформ (вэб, desktop, тест) бол null.
  static PushConfig? resolve(TargetPlatform platform, [Map<String, String> env = environment]) {
    String v(String k) => (env[k] ?? '').trim();
    final project = v('FIREBASE_PROJECT_ID');
    final sender = v('FIREBASE_SENDER_ID');
    final String key;
    final String app;
    switch (platform) {
      case TargetPlatform.android:
        key = v('FIREBASE_ANDROID_API_KEY');
        app = v('FIREBASE_ANDROID_APP_ID');
      case TargetPlatform.iOS:
        key = v('FIREBASE_IOS_API_KEY');
        app = v('FIREBASE_IOS_APP_ID');
      default:
        return null;
    }
    if (project.isEmpty || sender.isEmpty || key.isEmpty || app.isEmpty) return null;
    return PushConfig(
      apiKey: key,
      appId: app,
      senderId: sender,
      projectId: project,
      iosBundleId: platform == TargetPlatform.iOS ? v('FIREBASE_IOS_BUNDLE_ID') : '',
    );
  }

  /// Серверийн гэрээний `platform` талбар.
  static String platformName(TargetPlatform p) => p == TargetPlatform.iOS ? 'ios' : 'android';
}

/// Мэдэгдлийн зөвшөөрөл (Firebase-ийн AuthorizationStatus-ийг хялбарчилсан).
enum PushPermission {
  granted,

  /// Татгалзсан (Android 13+-ийн «дахин асууж болох» ба «бүр мөсөн» хоёулаа) — дахин асуухгүй, тохиргоо руу.
  denied,

  /// Хараахан асуугаагүй (iOS, Android 13+).
  notDetermined,
}

/// Push-ийн мессеж: `data` = {id, type, link} (мэдэгдлийн жагсаалтын ижил `link`), `notification` = {title, body}.
class PushMessage {
  const PushMessage({this.id = '', this.type = '', this.link = '', this.title = '', this.body = ''});

  factory PushMessage.fromData(Map<String, dynamic> data, {String? title, String? body}) => PushMessage(
        id: asString(data['id']),
        type: asString(data['type']),
        link: asString(data['link']),
        title: title ?? '',
        body: body ?? '',
      );

  final String id;
  final String type;
  final String link;
  final String title;
  final String body;

  @override
  String toString() => 'PushMessage($id, $type, $link)';
}

/// Push-ийн платформын давхарга (бодит нь `push_firebase.dart`, тестэд хуурамч).
abstract class PushBackend {
  /// 'android' | 'ios'
  String get platform;

  /// Firebase эхлүүлэх.
  Future<void> init();
  Future<PushPermission> permission();

  /// Системийн зөвшөөрлийн цонх (Android 13+ POST_NOTIFICATIONS, iOS alert/badge/sound).
  Future<PushPermission> requestPermission();

  /// FCM registration token (iOS-д APNs токен ирээгүй бол null).
  Future<String?> getToken();
  Future<void> deleteToken();
  Stream<String> get onTokenRefresh;

  /// Апп нээлттэй үед ирсэн мессеж.
  Stream<PushMessage> get onMessage;

  /// Арын горимд байхад мэдэгдэл дээр дарж апп-ыг нээсэн.
  Stream<PushMessage> get onMessageOpenedApp;

  /// Хаалттай апп-ыг мэдэгдэл дээр дарж нээсэн бол тэр мессеж (нэг удаа).
  Future<PushMessage?> getInitialMessage();
}

/// Профайл дээрх «Мэдэгдэл» мөрийн төлөв.
enum PushStatus {
  /// Firebase тохиргоо build-д ороогүй (firebase.json байхгүй) — push унтраалттай.
  notConfigured,

  /// Нэвтрээгүй эсвэл хараахан шалгаж дуусаагүй.
  checking,

  /// Зөвшөөрсөн, төхөөрөмж серверт бүртгэгдсэн.
  enabled,

  /// Хэрэглэгч татгалзсан — системийн тохиргооноос асаана.
  denied,

  /// Зөвшөөрөл хараахан асуугаагүй.
  notAsked,

  /// Firebase/сервер түр алдаа — дараагийн удаа (апп сэргэхэд) дахин оролдоно.
  error,
}

/// Push мэдэгдэл: зөвшөөрөл асуух, FCM токеныг `POST /api/me/push-devices`-д бүртгэх, гарахад `DELETE`,
/// мэдэгдэл дээр дарахад уншсан болгож холбоос руу шилжих.
///
/// Бүртгэл: апп эхлэх бүрт (хүчинтэй сесстэй), нэвтрэх бүрт, `onTokenRefresh`-д POST хийнэ. Давхардлыг зөвхөн
/// энэ процессын санах ойд шүүнэ — «бүртгэсэн» төлөвийг дискэнд ХАДГАЛАХГҮЙ: сервер мөрийг 270 хоногийн TTL-ээр,
/// нууц үг сэргээх / байгууллагаас хасах үед бүгдийг устгадаг тул хадгалсан кэш push-ийг чимээгүй зогсооно.
///
/// Тохиргоогүй (`backend == null`) бол юу ч хийхгүй: зөвшөөрөл асуухгүй, сүлжээнд хандахгүй.
class PushService extends ChangeNotifier {
  PushService({
    required PushBackend? backend,
    required SurgaltApi api,
    required this._session,
    Future<void> Function(String id)? markRead,
    this._onForeground,
    Future<bool> Function()? openSettings,
    this.promptDelay = const Duration(milliseconds: 1200),
    this.logoutTimeout = const Duration(seconds: 5),
  })  : _backend = backend,
        _api = api,
        _markRead = markRead ?? api.markRead,
        _openSettings = openSettings ?? openSystemNotificationSettings,
        _status = backend == null ? PushStatus.notConfigured : PushStatus.checking;

  final PushBackend? _backend;
  final SurgaltApi _api;
  final Session _session;
  final Future<void> Function(String id) _markRead;
  final void Function(PushMessage message)? _onForeground;
  final Future<bool> Function() _openSettings;

  /// Нэвтэрсний дараа зөвшөөрлийн цонхыг нүүр дэлгэц харагдсаны дараа гаргах хүлээлт.
  final Duration promptDelay;

  /// Гарах үеийн DELETE-ийн дээд хугацаа — гарахыг хэзээ ч удаан саатуулахгүй.
  final Duration logoutTimeout;

  PushStatus _status;
  bool _ready = false;
  bool _prompted = false; // энэ ажиллагаанд зөвшөөрөл аль хэдийн асуусан
  String? _refreshedToken;

  /// Энэ процесст амжилттай POST хийсэн {uid, token} (зөвхөн санах ойд).
  ({String uid, String token})? _registered;
  Future<void>? _running;
  bool _rerun = false;
  Future<void>? _deleting;
  bool _loggingOut = false; // beforeLogout аль хэдийн deleteToken эхлүүлсэн
  PushMessage? _pendingTap;
  void Function(PushMessage message)? _tapHandler;
  final List<StreamSubscription<Object?>> _subs = [];

  PushStatus get status => _status;
  bool get isConfigured => _backend != null;

  String? get _uid => _session.isLoggedIn ? _session.user?.id : null;

  void _setStatus(PushStatus s) {
    if (_status == s) return;
    _status = s;
    notifyListeners();
  }

  /// Апп эхлэхэд нэг удаа (runApp-ийг хүлээлгэхгүй). Firebase эхлүүлж, хаалттай апп-ыг нээсэн мэдэгдлийг авна.
  Future<void> start() async {
    final b = _backend;
    if (b == null) {
      debugPrint('push: Firebase тохиргоогүй (--dart-define-from-file=firebase.json) — push унтраалттай');
      return;
    }
    if (_ready) return;
    try {
      await b.init();
    } catch (e) {
      debugPrint('push: Firebase эхлүүлж чадсангүй: $e');
      _setStatus(PushStatus.error);
      return;
    }
    _ready = true;
    _subs
      ..add(b.onTokenRefresh.listen(_onTokenRefresh, onError: _logError))
      ..add(b.onMessage.listen(_onMessage, onError: _logError))
      ..add(b.onMessageOpenedApp.listen(_onOpened, onError: _logError));
    try {
      final initial = await b.getInitialMessage();
      if (initial != null) _onOpened(initial);
    } catch (e) {
      _logError(e);
    }
    if (_uid != null) await sync();
  }

  /// Нэвтэрсэн, апп эхэлсэн, апп сэргэсэн үед: зөвшөөрөл → токен → (шаардлагатай бол) бүртгэл.
  /// Зэрэг дуудвал нэг дор гүйцэтгэнэ.
  Future<void> sync() {
    final r = _running;
    if (r != null) {
      _rerun = true;
      return r;
    }
    final f = _syncLoop();
    _running = f;
    f.whenComplete(() {
      if (identical(_running, f)) _running = null;
    });
    return f;
  }

  Future<void> _syncLoop() async {
    do {
      _rerun = false;
      await _syncOnce();
    } while (_rerun);
  }

  Future<void> _syncOnce() async {
    final b = _backend;
    if (b == null || !_ready) return;
    final uid = _uid;
    if (uid == null) return;
    final del = _deleting;
    if (del != null) await del; // өмнөх гаралтын deleteToken дуусаагүй бол хуучин токен авахгүй
    try {
      var perm = await b.permission();
      if (perm == PushPermission.notDetermined && !_prompted) {
        _prompted = true;
        if (promptDelay > Duration.zero) await Future<void>.delayed(promptDelay);
        if (_uid != uid) return;
        perm = await b.requestPermission();
      }
      if (_uid != uid) return;
      if (perm != PushPermission.granted) {
        _setStatus(perm == PushPermission.notDetermined ? PushStatus.notAsked : PushStatus.denied);
        await _dropRegistration(uid); // мэдэгдэл хаасан — сервер дэмий илгээхгүй
        return;
      }
      final token = _refreshedToken ?? await b.getToken();
      if (_uid != uid) return;
      if (token == null || token.isEmpty) {
        debugPrint('push: FCM токен алга (iOS-д APNs токен ирээгүй байж магадгүй)');
        _setStatus(PushStatus.error);
        return;
      }
      await _register(uid, token, b.platform);
      if (_uid == uid) _setStatus(PushStatus.enabled);
    } catch (e) {
      _logError(e);
      if (_uid == uid) _setStatus(PushStatus.error);
    }
  }

  Future<void> _register(String uid, String token, String platform) async {
    final reg = _registered;
    if (reg != null && reg.uid == uid && reg.token == token) return; // энэ процесст аль хэдийн бүртгэсэн
    await _api.registerPushDevice(token, platform);
    if (_uid != uid) return; // хүсэлтийн хооронд гарсан
    _registered = (uid: uid, token: token);
  }

  /// Энэ процесст бүртгэсэн төхөөрөмжийн мэдэгдлийг хэрэглэгч тохиргооноос хаасан — серверээс хасна.
  Future<void> _dropRegistration(String uid) async {
    final reg = _registered;
    if (reg == null || reg.uid != uid) return;
    try {
      await _api.unregisterPushDevice(reg.token);
      if (_registered == reg) _registered = null;
    } catch (e) {
      _logError(e);
    }
  }

  void _onTokenRefresh(String token) {
    if (token.isEmpty) return;
    _refreshedToken = token;
    if (_uid != null) sync();
  }

  void _onMessage(PushMessage m) {
    // Апп нээлттэй: системийн мэдэгдэл гаргахгүй (WebSocket жагсаалтыг аль хэдийн шинэчилсэн) — зөвхөн тэмдгийг сэргээнэ.
    _onForeground?.call(m);
  }

  void _onOpened(PushMessage m) {
    _pendingTap = m;
    _deliverTap();
  }

  /// Мэдэгдэл дээр дарахад дуудагдана (router бэлэн болсны дараа апп холбоно). Хүлээгдэж буй (cold start)
  /// дарсан мэдэгдлийг тэр даруй дамжуулна.
  set tapHandler(void Function(PushMessage message)? handler) {
    _tapHandler = handler;
    _deliverTap();
  }

  void _deliverTap() {
    final m = _pendingTap;
    final h = _tapHandler;
    if (m == null || h == null) return;
    _pendingTap = null;
    if (!_session.isLoggedIn) return; // гарсан/хугацаа дууссан — нэвтрэх дэлгэц харагдана
    if (m.id.isNotEmpty) {
      _markRead(m.id).catchError(_logError);
    }
    h(m);
  }

  /// Зөвшөөрөл асуугаагүй үед профайлаас «Асаах».
  Future<void> enable() {
    _prompted = false;
    return sync();
  }

  /// Татгалзсан үед системийн мэдэгдлийн тохиргоог нээнэ. Буцаж ирэхэд (апп сэргэхэд) [sync] төлөвийг шинэчилнэ.
  Future<bool> openSettings() async {
    try {
      return await _openSettings();
    } catch (e) {
      _logError(e);
      return false;
    }
  }

  /// Хэрэглэгч өөрөө гарахад, Bearer токен арилахаас ӨМНӨ (Session.logoutHooks): серверээс төхөөрөмжийг
  /// хасаж (best-effort), FCM токеныг устгана. Алдаа гарсан ч гаралтыг зогсоохгүй.
  Future<void> beforeLogout() async {
    final b = _backend;
    if (b == null || !_ready) return;
    _loggingOut = true;
    final running = _running; // бүртгэл явж байвал түүний токеныг хасахын тулд богино хүлээнэ
    if (running != null) await running.timeout(const Duration(seconds: 2), onTimeout: () {});
    // Энэ процесст бүртгээгүй ч (жишээ нь эхлэхэд сүлжээгүй байсан) сервер өмнөх ажиллагааных байж болно.
    var token = _registered?.token ?? _refreshedToken;
    if (token == null || token.isEmpty) {
      try {
        token = await b.getToken().timeout(const Duration(seconds: 2));
      } catch (e) {
        _logError(e);
      }
    }
    if (token != null && token.isNotEmpty) {
      try {
        await _api.unregisterPushDevice(token).timeout(logoutTimeout);
      } catch (e) {
        _logError(e);
      }
    }
    _deleteTokenInBackground(b);
  }

  /// Ямар ч гаралтын дараа (өөрөө гарсан, 401, хугацаа дууссан — Session.signOutHooks): локал төлөв цэвэрлэнэ.
  /// 401/хугацаа дууссан үед серверт хандахгүй (Bearer хүчингүй), харин FCM токеныг локалд устгана — сервер
  /// дараагийн илгээлтэд UNREGISTERED авч мөрийг өөрөө устгах тул гарсан хэрэглэгчийн мэдэгдэл утсанд ирэхээ болино.
  Future<void> onSignedOut() async {
    _refreshedToken = null;
    _registered = null; // дараагийн нэвтрэлт (ижил хэрэглэгч ч) заавал дахин POST хийнэ
    _pendingTap = null;
    final b = _backend;
    if (b != null && _ready) {
      if (!_loggingOut) _deleteTokenInBackground(b);
      _setStatus(PushStatus.checking);
    }
    _loggingOut = false;
  }

  /// FCM токеныг устгана (дараагийн хэрэглэгч шинэ токен авна). Гаралтыг хүлээлгэхгүй — дараагийн sync үүнийг хүлээнэ.
  void _deleteTokenInBackground(PushBackend b) {
    final del = b.deleteToken().timeout(const Duration(seconds: 15)).catchError(_logError);
    _deleting = del;
    del.whenComplete(() {
      if (identical(_deleting, del)) _deleting = null;
    });
  }

  void _logError(Object e) {
    debugPrint('push: $e');
  }

  @override
  void dispose() {
    for (final s in _subs) {
      s.cancel();
    }
    super.dispose();
  }
}

const _systemChannel = MethodChannel('mn.surgalt.app/system');

/// Апп-ын мэдэгдлийн системийн тохиргоо: Android — MainActivity-ийн суваг, iOS — `app-settings:`.
Future<bool> openSystemNotificationSettings() async {
  if (defaultTargetPlatform == TargetPlatform.android) {
    return await _systemChannel.invokeMethod<bool>('openNotificationSettings') ?? false;
  }
  if (defaultTargetPlatform == TargetPlatform.iOS) {
    return launchUrl(Uri.parse('app-settings:'));
  }
  return false;
}
