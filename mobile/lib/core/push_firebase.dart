import 'dart:async';

import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';

import 'push.dart';

/// Build-д Firebase тохиргоо орсон бол бодит backend, үгүй бол null (push унтраалттай).
PushBackend? createFirebasePushBackend() {
  if (kIsWeb) return null;
  final platform = defaultTargetPlatform;
  final config = PushConfig.resolve(platform);
  if (config == null) return null;
  return FirebasePushBackend(config, PushConfig.platformName(platform));
}

/// Firebase Cloud Messaging. google-services.json / GoogleService-Info.plist-гүй: [FirebaseOptions]-ийг
/// `--dart-define`-аас гараар өгнө (Gradle-ийн google-services plugin хэрэглэхгүй).
///
/// Арын горимын handler (`onBackgroundMessage`) зориуд бүртгээгүй: апп хаалттай/арын горимд систем `notification`-ийг
/// өөрөө харуулдаг, firebase_messaging 17.1 handler-гүй үед Android-д арын Flutter engine асаадаггүй (батарей хэмнэнэ).
/// Жагсаалт, тэмдэг апп нээгдэхэд серверээс шинэчлэгдэнэ.
///
/// Тэмдэглэл: firebase_messaging 17 нь `getToken`/`onTokenRefresh`/`deleteToken`-ийг FID-д суурилсан
/// `register()`-ээр солихоор deprecated болгосон. Серверийн гэрээ (FCM HTTP v1, `message.token`) нь
/// registration token ашигладаг тул эдгээрийг хэрэглэнэ — ажиллагаа хэвээр.
class FirebasePushBackend implements PushBackend {
  FirebasePushBackend(this.config, this.platform);

  final PushConfig config;

  @override
  final String platform;

  FirebaseMessaging get _m => FirebaseMessaging.instance;

  @override
  Future<void> init() async {
    await Firebase.initializeApp(
      options: FirebaseOptions(
        apiKey: config.apiKey,
        appId: config.appId,
        messagingSenderId: config.senderId,
        projectId: config.projectId,
        iosBundleId: config.iosBundleId.isEmpty ? null : config.iosBundleId,
      ),
    );
    // iOS: апп нээлттэй үед системийн мэдэгдэл гаргахгүй (Android-д FCM өөрөө гаргадаггүй).
    if (platform == 'ios') {
      await _m.setForegroundNotificationPresentationOptions(alert: false, badge: false, sound: false);
    }
  }

  static PushPermission _map(AuthorizationStatus s) => switch (s) {
        AuthorizationStatus.authorized || AuthorizationStatus.provisional => PushPermission.granted,
        AuthorizationStatus.notDetermined => PushPermission.notDetermined,
        AuthorizationStatus.denied || AuthorizationStatus.deniedPermanently => PushPermission.denied,
      };

  @override
  Future<PushPermission> permission() async => _map((await _m.getNotificationSettings()).authorizationStatus);

  @override
  Future<PushPermission> requestPermission() async =>
      _map((await _m.requestPermission(alert: true, badge: true, sound: true)).authorizationStatus);

  @override
  Future<String?> getToken() async {
    if (platform == 'ios') {
      // iOS: FCM токен APNs токены дараа л гарна (симулятор, Push capability-гүй build-д хэзээ ч ирэхгүй).
      var apns = await _m.getAPNSToken();
      for (var i = 0; apns == null && i < 10; i++) {
        await Future<void>.delayed(const Duration(milliseconds: 500));
        apns = await _m.getAPNSToken();
      }
      if (apns == null) return null;
    }
    // ignore: deprecated_member_use
    return _m.getToken();
  }

  @override
  Future<void> deleteToken() =>
      // ignore: deprecated_member_use
      _m.deleteToken();

  @override
  Stream<String> get onTokenRefresh =>
      // ignore: deprecated_member_use
      _m.onTokenRefresh;

  static PushMessage _msg(RemoteMessage m) =>
      PushMessage.fromData(m.data, title: m.notification?.title, body: m.notification?.body);

  @override
  Stream<PushMessage> get onMessage => FirebaseMessaging.onMessage.map(_msg);

  @override
  Stream<PushMessage> get onMessageOpenedApp => FirebaseMessaging.onMessageOpenedApp.map(_msg);

  @override
  Future<PushMessage?> getInitialMessage() async {
    final m = await _m.getInitialMessage();
    return m == null ? null : _msg(m);
  }
}
