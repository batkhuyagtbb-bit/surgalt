import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:http/http.dart' as http;
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:surgalt_app/api/surgalt_api.dart';
import 'package:surgalt_app/core/api_client.dart';
import 'package:surgalt_app/core/config.dart';
import 'package:surgalt_app/core/push.dart';
import 'package:surgalt_app/core/push_firebase.dart';
import 'package:surgalt_app/core/realtime.dart';
import 'package:surgalt_app/core/session.dart';
import 'package:surgalt_app/features/notifications/notifications_controller.dart';
import 'package:surgalt_app/features/profile/profile_screen.dart';
import 'package:surgalt_app/nav.dart';

import 'helpers.dart';

/// Firebase-гүй хуурамч backend: дуудлагуудыг [log]-д бичнэ.
class FakePushBackend implements PushBackend {
  @override
  String platform = 'android';

  PushPermission perm = PushPermission.notDetermined;

  /// Зөвшөөрлийн цонхонд хэрэглэгчийн хариулт.
  PushPermission answer = PushPermission.granted;
  String? token = 'tokA';
  PushMessage? initial;
  bool initFails = false;
  int requests = 0;
  int deletes = 0;
  final List<String> log = [];
  final refresh = StreamController<String>.broadcast();
  final messages = StreamController<PushMessage>.broadcast();
  final opened = StreamController<PushMessage>.broadcast();

  @override
  Future<void> init() async {
    log.add('init');
    if (initFails) throw StateError('bad options');
  }

  @override
  Future<PushPermission> permission() async => perm;

  @override
  Future<PushPermission> requestPermission() async {
    requests++;
    log.add('request');
    perm = answer;
    return perm;
  }

  @override
  Future<String?> getToken() async => token;

  @override
  Future<void> deleteToken() async {
    deletes++;
    log.add('deleteToken');
    token = 'tok-new-${deletes + 1}';
  }

  @override
  Stream<String> get onTokenRefresh => refresh.stream;

  @override
  Stream<PushMessage> get onMessage => messages.stream;

  @override
  Stream<PushMessage> get onMessageOpenedApp => opened.stream;

  @override
  Future<PushMessage?> getInitialMessage() async {
    final m = initial;
    initial = null;
    return m;
  }
}

/// Session + API клиент + PushService-ийг main.dart-тай ижлээр холбоно.
class Harness {
  Harness({
    PushBackend? backend,
    this.deleteHandler,
    Duration logoutTimeout = const Duration(seconds: 5),
    MemoryKeyValueStore? store,
  }) : store = store ?? MemoryKeyValueStore() {
    rec = Recorder(_handle);
    session = Session(store: this.store);
    final client = ApiClient(config: testConfig, client: rec.client, tokenProvider: () => session.token);
    client.onUnauthorized = () => session.expire();
    api = SurgaltApi(client);
    push = PushService(
      backend: backend,
      api: api,
      session: session,
      onForeground: (m) => foreground.add(m),
      promptDelay: Duration.zero,
      logoutTimeout: logoutTimeout,
    );
    session.logoutHooks.add(push.beforeLogout);
    session.signOutHooks.add(push.onSignedOut);
  }

  /// Session-ий сан (= апп-ын secure storage). Push «бүртгэсэн» төлөвийг энд хадгалах ёсгүй.
  final MemoryKeyValueStore store;
  late final Recorder rec;
  late final Session session;
  late final SurgaltApi api;
  late final PushService push;
  final List<PushMessage> foreground = [];
  final Future<http.Response> Function(http.Request r)? deleteHandler;

  /// DELETE хүсэлт ирэх мөчид сесс (Bearer) байсан эсэх.
  final List<bool> sessionAliveAtDelete = [];

  Future<http.Response> _handle(http.Request r) async {
    if (r.url.path == '/api/me/push-devices' && r.method == 'DELETE') {
      sessionAliveAtDelete.add(session.token != null && r.headers['Authorization'] == 'Bearer ${session.token}');
      final h = deleteHandler;
      if (h != null) return h(r);
    }
    return http.Response('', 204);
  }

  Future<void> signIn(String uid) =>
      session.signIn(makeToken(exp: DateTime.now().add(const Duration(days: 7)), uid: uid), meJson(id: uid));

  List<http.Request> calls(String method, String path) =>
      rec.requests.where((r) => r.method == method && r.url.path == path).toList();

  List<http.Request> get posts => calls('POST', '/api/me/push-devices');

  List<http.Request> get deletes => calls('DELETE', '/api/me/push-devices');
}

/// Stream-ийн үйл явдал, микро-даалгавруудыг дуусгана.
Future<void> settle() async {
  for (var i = 0; i < 10; i++) {
    await Future<void>.delayed(Duration.zero);
  }
}

void main() {
  group('push config', () {
    const full = {
      'FIREBASE_PROJECT_ID': 'p',
      'FIREBASE_SENDER_ID': '1',
      'FIREBASE_ANDROID_API_KEY': 'ka',
      'FIREBASE_ANDROID_APP_ID': '1:1:android:a',
      'FIREBASE_IOS_API_KEY': 'ki',
      'FIREBASE_IOS_APP_ID': '1:1:ios:i',
      'FIREBASE_IOS_BUNDLE_ID': 'mn.surgalt.app',
    };

    test('missing values → null (push disabled), per platform', () {
      expect(PushConfig.resolve(TargetPlatform.android, const {}), isNull);
      expect(PushConfig.resolve(TargetPlatform.android, {...full, 'FIREBASE_ANDROID_APP_ID': ' '}), isNull);
      expect(PushConfig.resolve(TargetPlatform.iOS, {...full, 'FIREBASE_IOS_API_KEY': ''}), isNull);
      expect(PushConfig.resolve(TargetPlatform.windows, full), isNull);
      final a = PushConfig.resolve(TargetPlatform.android, full)!;
      expect([a.apiKey, a.appId, a.senderId, a.projectId, a.iosBundleId], ['ka', '1:1:android:a', '1', 'p', '']);
      final i = PushConfig.resolve(TargetPlatform.iOS, full)!;
      expect([i.apiKey, i.appId, i.iosBundleId], ['ki', '1:1:ios:i', 'mn.surgalt.app']);
      expect(PushConfig.platformName(TargetPlatform.iOS), 'ios');
      expect(PushConfig.platformName(TargetPlatform.android), 'android');
    });

    test('test build has no firebase defines → no backend', () {
      expect(createFirebasePushBackend(), isNull);
    });

    test('payload data → PushMessage', () {
      final m = PushMessage.fromData({'id': 'n1', 'type': 'message', 'link': '/me#chat=c1'}, title: 'Шинэ мессеж');
      expect([m.id, m.type, m.link, m.title, m.body], ['n1', 'message', '/me#chat=c1', 'Шинэ мессеж', '']);
    });
  });

  group('push service', () {
    test('unconfigured: no prompt, no network, logout still works', () async {
      final h = Harness(backend: null);
      expect(h.push.status, PushStatus.notConfigured);
      expect(h.push.isConfigured, isFalse);
      await h.signIn('u1');
      await h.push.start();
      await h.push.sync();
      await h.session.logout();
      expect(h.rec.requests, isEmpty);
      expect(h.session.isLoggedIn, isFalse);
      expect(h.push.status, PushStatus.notConfigured);
    });

    test('Firebase init failure → error status, nothing else happens', () async {
      final b = FakePushBackend()..initFails = true;
      final h = Harness(backend: b);
      await h.signIn('u1');
      await h.push.start();
      await h.push.sync();
      expect(h.push.status, PushStatus.error);
      expect(b.requests, 0);
      expect(h.rec.requests, isEmpty);
    });

    test('registers on start with exact body; dedupes only in memory', () async {
      final b = FakePushBackend();
      final h = Harness(backend: b);
      await h.signIn('u1');
      await h.push.start(); // нэвтэрсэн → sync
      expect(b.requests, 1);
      expect(h.push.status, PushStatus.enabled);
      expect(h.posts, hasLength(1));
      expect(jsonDecode(h.posts.single.body), {'token': 'tokA', 'platform': 'android'});
      expect(h.posts.single.headers['Authorization'], 'Bearer ${h.session.token}');

      await h.push.sync();
      await h.push.sync();
      expect(h.posts, hasLength(1), reason: 'same token+user is not re-posted within this process (resume)');
      expect(b.requests, 1, reason: 'permission is asked once');
      expect(h.store.data.keys.where((k) => k.startsWith('push')), isEmpty, reason: 'nothing persisted');
    });

    test('every app start with a valid session POSTs again (no persisted cache)', () async {
      final store = MemoryKeyValueStore();
      final b1 = FakePushBackend()..perm = PushPermission.granted;
      final first = Harness(backend: b1, store: store);
      await first.signIn('u1');
      await first.push.start();
      expect(first.posts, hasLength(1));

      // Шинэ процесс: сесс secure storage-оос сэргэнэ, токен ижил — сервер мөрийг (нууц үг сэргээх г.м) устгасан байж болно.
      final b2 = FakePushBackend()..perm = PushPermission.granted;
      final second = Harness(backend: b2, store: store);
      await second.session.restore();
      expect(second.session.isLoggedIn, isTrue);
      await second.push.start();
      expect(second.posts, hasLength(1));
      expect(jsonDecode(second.posts.single.body), {'token': 'tokA', 'platform': 'android'});
    });

    test('re-login of the same user in the same process POSTs again', () async {
      final b = FakePushBackend()..perm = PushPermission.granted;
      final h = Harness(backend: b);
      await h.signIn('u1');
      await h.push.start();
      await h.session.expire(); // нууц үг сэргээсэн → сервер сессүүдийг хүчингүй болгосон (401)
      await settle();
      b.token = 'tokA'; // ижил токен гэж үзье — санах ойн кэш ч POST-ийг алгасах ёсгүй
      await h.signIn('u1');
      await h.push.sync();
      expect(h.posts, hasLength(2));
      expect(jsonDecode(h.posts.last.body), {'token': 'tokA', 'platform': 'android'});
    });

    test('concurrent syncs collapse into one registration', () async {
      final b = FakePushBackend()..perm = PushPermission.granted;
      final h = Harness(backend: b);
      await h.signIn('u1');
      await h.push.start();
      await Future.wait([h.push.sync(), h.push.sync(), h.push.sync()]);
      expect(h.posts, hasLength(1));
    });

    test('iOS platform name and token refresh → re-register', () async {
      final b = FakePushBackend()
        ..platform = 'ios'
        ..perm = PushPermission.granted;
      final h = Harness(backend: b);
      await h.signIn('u1');
      await h.push.start();
      expect(jsonDecode(h.posts.single.body), {'token': 'tokA', 'platform': 'ios'});

      b.token = 'tokB';
      b.refresh.add('tokB');
      await settle();
      await h.push.sync();
      expect(h.posts, hasLength(2));
      expect(jsonDecode(h.posts.last.body), {'token': 'tokB', 'platform': 'ios'});
    });

    test('expiry (401): no server call, FCM token deleted locally, next user gets a fresh token', () async {
      final b = FakePushBackend()..perm = PushPermission.granted;
      final h = Harness(backend: b);
      await h.signIn('u1');
      await h.push.start();
      expect(h.posts, hasLength(1));
      final before = h.rec.requests.length;

      await h.session.expire(); // 401
      await settle();
      expect(h.rec.requests.length, before, reason: 'no request with the revoked bearer');
      expect(h.deletes, isEmpty);
      expect(b.deletes, 1, reason: 'deleteToken() locally → server gets UNREGISTERED and drops the row');
      expect(h.push.status, PushStatus.checking);

      await h.signIn('u2');
      await h.push.sync();
      expect(h.posts, hasLength(2));
      expect(jsonDecode(h.posts.last.body), {'token': 'tok-new-2', 'platform': 'android'});
    });

    test('time-based expiry (checkExpiry) also deletes the token locally', () async {
      var now = DateTime.now();
      final b = FakePushBackend()..perm = PushPermission.granted;
      final rec = Recorder((_) async => http.Response('', 204));
      final session = Session(store: MemoryKeyValueStore(), clock: () => now);
      final push = PushService(
        backend: b,
        api: SurgaltApi(ApiClient(config: testConfig, client: rec.client, tokenProvider: () => session.token)),
        session: session,
        promptDelay: Duration.zero,
      );
      session.signOutHooks.add(push.onSignedOut);
      await session.signIn(makeToken(exp: now.add(const Duration(hours: 1))), meJson());
      await push.start();
      now = now.add(const Duration(hours: 2));
      expect(await session.checkExpiry(), isFalse);
      await settle();
      expect(b.deletes, 1);
      expect(rec.requests.where((r) => r.method == 'DELETE'), isEmpty);
      session.dispose();
    });

    test('logout: DELETE with bearer before session clear, then deleteToken', () async {
      final b = FakePushBackend()..perm = PushPermission.granted;
      final h = Harness(backend: b);
      await h.signIn('u1');
      await h.push.start();

      await h.session.logout();
      await settle();
      expect(h.deletes, hasLength(1));
      expect(jsonDecode(h.deletes.single.body), {'token': 'tokA'});
      expect(h.sessionAliveAtDelete, [true], reason: 'DELETE is sent while the bearer token still exists');
      expect(h.session.isLoggedIn, isFalse);
      expect(b.deletes, 1, reason: 'deleteToken once (not again from the sign-out hook)');

      // Дараагийн нэвтрэлт шинэ токен бүртгэнэ.
      await h.signIn('u2');
      await h.push.sync();
      expect(jsonDecode(h.posts.last.body), {'token': 'tok-new-2', 'platform': 'android'});
    });

    test('logout tolerates DELETE failure (offline, 500, hang)', () async {
      for (final handler in <Future<http.Response> Function(http.Request)>[
        (_) async => throw const SocketException('down'),
        (_) async => jsonResponse({'error': 'алдаа'}, 500),
        (_) => Completer<http.Response>().future, // хэзээ ч хариу ирэхгүй
      ]) {
        final b = FakePushBackend()..perm = PushPermission.granted;
        final h = Harness(backend: b, deleteHandler: handler, logoutTimeout: const Duration(milliseconds: 50));
        await h.signIn('u1');
        await h.push.start();
        await h.session.logout();
        await settle();
        expect(h.session.isLoggedIn, isFalse);
        expect(h.deletes, hasLength(1));
        expect(b.deletes, 1, reason: 'deleteToken still runs');
      }
    });

    test('denied: no token, no POST, never asks again', () async {
      final b = FakePushBackend()..answer = PushPermission.denied;
      final h = Harness(backend: b);
      await h.signIn('u1');
      await h.push.start();
      expect(b.requests, 1);
      expect(h.push.status, PushStatus.denied);
      await h.push.sync();
      await h.push.sync();
      expect(b.requests, 1, reason: 'no nagging');
      expect(h.posts, isEmpty);

      // Тохиргооноос асаагаад буцаж ирсэн (resume → sync).
      b.perm = PushPermission.granted;
      await h.push.sync();
      expect(h.push.status, PushStatus.enabled);
      expect(h.posts, hasLength(1));

      // Дахин хаасан → серверээс хасна.
      b.perm = PushPermission.denied;
      await h.push.sync();
      expect(h.push.status, PushStatus.denied);
      expect(h.deletes, hasLength(1));
      expect(jsonDecode(h.deletes.single.body), {'token': 'tokA'});
    });

    test('profile «Асаах» asks again when never answered', () async {
      final b = FakePushBackend()..answer = PushPermission.notDetermined;
      final h = Harness(backend: b);
      await h.signIn('u1');
      await h.push.start();
      expect(h.push.status, PushStatus.notAsked);
      b.answer = PushPermission.granted;
      await h.push.enable();
      expect(b.requests, 2);
      expect(h.push.status, PushStatus.enabled);
    });

    test('logged out: start does not prompt or register', () async {
      final b = FakePushBackend();
      final h = Harness(backend: b);
      await h.push.start();
      await h.push.sync();
      expect(b.requests, 0);
      expect(h.rec.requests, isEmpty);
    });

    test('cold-start tap waits for the handler, marks read with exact body', () async {
      final b = FakePushBackend()
        ..perm = PushPermission.granted
        ..initial = const PushMessage(id: 'n1', type: 'message', link: '/me#chat=c1', title: 'Мессеж');
      final h = Harness(backend: b);
      await h.signIn('u1');
      await h.push.start();
      expect(h.calls('POST', '/api/me/notifications/read'), isEmpty, reason: 'router not ready yet');

      final taps = <PushMessage>[];
      h.push.tapHandler = taps.add;
      await settle();
      expect(taps.map((m) => m.link), ['/me#chat=c1']);
      final read = h.calls('POST', '/api/me/notifications/read');
      expect(read, hasLength(1));
      expect(jsonDecode(read.single.body), {'id': 'n1'});

      // Арын горимоос дарсан (onMessageOpenedApp).
      b.opened.add(const PushMessage(id: 'n2', link: 'grant:u9:c1:l1'));
      await settle();
      expect(taps.map((m) => m.link), ['/me#chat=c1', 'grant:u9:c1:l1']);
      expect(jsonDecode(h.calls('POST', '/api/me/notifications/read').last.body), {'id': 'n2'});
    });

    test('tap while logged out is dropped', () async {
      final b = FakePushBackend()..initial = const PushMessage(id: 'n1', link: '/c/abc');
      final h = Harness(backend: b);
      await h.push.start();
      final taps = <PushMessage>[];
      h.push.tapHandler = taps.add;
      await settle();
      expect(taps, isEmpty);
      expect(h.rec.requests, isEmpty);
    });

    test('foreground message only refreshes (no tap, no read)', () async {
      final b = FakePushBackend()..perm = PushPermission.granted;
      final h = Harness(backend: b);
      await h.signIn('u1');
      await h.push.start();
      final taps = <PushMessage>[];
      h.push.tapHandler = taps.add;
      b.messages.add(const PushMessage(id: 'n3', link: '/c/abc'));
      await settle();
      expect(h.foreground.map((m) => m.id), ['n3']);
      expect(taps, isEmpty);
      expect(h.calls('POST', '/api/me/notifications/read'), isEmpty);
    });
  });

  group('notifications controller', () {
    test('markReadById: POST {id}, badge stays correct after a stale refresh', () async {
      Map<String, dynamic> n(String id) =>
          {'id': id, 'type': 'message', 'title': 'Мессеж', 'body': '', 'link': '/me#chat=c1', 'count': 1, 'read': false, 'created_at': '2026-11-30T10:00:00Z'};
      final rec = Recorder((r) async => r.url.path == '/api/me/notifications'
          ? jsonResponse({'items': [n('n1'), n('n2')], 'unread': 2, 'more': false}) // сервер хараахан уншсаныг бичээгүй
          : http.Response('', 204));
      final ctl = NotificationsController(apiWith(rec.client, token: 't'), Realtime(testConfig));
      addTearDown(ctl.dispose);

      await ctl.markReadById('n1'); // жагсаалт ачаалагдаагүй үед (cold start)
      expect(jsonDecode(rec.requests.single.body), {'id': 'n1'});
      expect(rec.requests.single.url.path, '/api/me/notifications/read');

      await ctl.refresh();
      expect(ctl.unread, 1);
      expect(ctl.items.firstWhere((x) => x.id == 'n1').read, isTrue);
      expect(ctl.items.firstWhere((x) => x.id == 'n2').read, isFalse);

      await ctl.markReadById('n2'); // жагсаалтад байгаа — тэмдэг шууд буурна
      expect(ctl.unread, 0);
    });
  });

  group('push tap navigation', () {
    Future<GoRouter> pumpRouter(WidgetTester tester) async {
      Widget page(String name) => Scaffold(body: Text(name));
      final router = GoRouter(
        initialLocation: '/home',
        routes: [
          GoRoute(path: '/home', builder: (_, _) => page('home')),
          GoRoute(path: '/notifications', builder: (_, _) => page('notifications')),
          GoRoute(path: '/chat/:conv', builder: (_, s) => page('chat ${s.pathParameters['conv']}')),
          GoRoute(path: '/course/:id', builder: (_, s) => page('course ${s.pathParameters['id']}')),
          GoRoute(
            path: '/course/:id/lesson/:lid',
            builder: (_, s) => page('lesson ${s.pathParameters['lid']}'),
          ),
          GoRoute(path: '/web', builder: (_, s) => page('web ${s.uri.queryParameters['u']}')),
        ],
      );
      addTearDown(router.dispose);
      await tester.pumpWidget(Provider<AppConfig>.value(
        value: testConfig,
        child: MaterialApp.router(routerConfig: router),
      ));
      await tester.pumpAndSettle();
      return router;
    }

    for (final (link, location, text) in [
      ('/me#chat=c1', '/chat/c1', 'chat c1'),
      ('/c/abc', '/course/abc', 'course abc'),
      ('/c/abc#l=l7', '/course/abc/lesson/l7', 'lesson l7'),
      ('grant:u9:c1:l1', '/notifications', 'notifications'),
      ('unblock:u9:l1', '/notifications', 'notifications'),
      ('', '/notifications', 'notifications'),
      ('/me#students', '/web?u=%2Fme%23students&t=T', 'web /me#students'),
    ]) {
      testWidgets('tap "$link" → $location (marks read)', (tester) async {
        final router = await pumpRouter(tester);
        final b = FakePushBackend()
          ..perm = PushPermission.granted
          ..initial = PushMessage(id: 'n1', link: link, title: 'T');
        final h = Harness(backend: b);
        await tester.runAsync(() async {
          await h.signIn('u1');
          await h.push.start();
        });
        h.push.tapHandler = (m) => expect(openPushTarget(router, m.link, title: m.title), isTrue);
        await tester.pumpAndSettle();
        expect(router.state.uri.toString(), location);
        expect(find.text(text), findsOneWidget);
        await tester.runAsync(settle);
        expect(jsonDecode(h.calls('POST', '/api/me/notifications/read').single.body), {'id': 'n1'});
      });
    }

    testWidgets('navigator not built yet → false (caller retries next frame)', (tester) async {
      final router = GoRouter(routes: [GoRoute(path: '/', builder: (_, _) => const SizedBox())]);
      addTearDown(router.dispose);
      expect(openPushTarget(router, '/c/abc'), isFalse);
    });
  });

  group('profile push row', () {
    Future<void> phone(WidgetTester tester) async {
      tester.view.physicalSize = const Size(360 * 3, 640 * 3);
      tester.view.devicePixelRatio = 3;
      tester.platformDispatcher.textScaleFactorTestValue = 1.6;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
        tester.platformDispatcher.clearTextScaleFactorTestValue();
      });
    }

    testWidgets('states on a 360dp phone with large text; denied opens settings', (tester) async {
      await phone(tester);
      var opened = 0;
      final b = FakePushBackend()..answer = PushPermission.denied;
      final s = Session(store: MemoryKeyValueStore());
      final api = apiWith(Recorder((_) async => http.Response('', 204)).client);
      final push = PushService(
        backend: b,
        api: api,
        session: s,
        promptDelay: Duration.zero,
        openSettings: () async {
          opened++;
          return true;
        },
      );
      await tester.runAsync(() async {
        await s.signIn(makeToken(exp: DateTime.now().add(const Duration(days: 7))), meJson());
        await push.start();
      });
      await tester.pumpWidget(wrapApp(const PushStatusTile(), session: s, push: push));
      await tester.pump();
      expect(find.text('Мэдэгдэл'), findsOneWidget);
      expect(find.textContaining('Хаалттай'), findsOneWidget);
      await tester.tap(find.text('Тохиргоо нээх'));
      await tester.pump();
      expect(opened, 1);

      b.perm = PushPermission.granted;
      await tester.runAsync(push.sync);
      await tester.pump();
      expect(find.textContaining('Асаалттай'), findsOneWidget);
      expect(find.text('Тохиргоо нээх'), findsNothing);
      expect(tester.takeException(), isNull);
    });

    testWidgets('not configured row', (tester) async {
      await phone(tester);
      await tester.pumpWidget(wrapApp(const PushStatusTile()));
      expect(find.textContaining('push тохируулаагүй'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });
  });
}
