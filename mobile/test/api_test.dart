import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:surgalt_app/api/surgalt_api.dart';
import 'package:surgalt_app/core/api_client.dart';
import 'package:surgalt_app/core/session.dart';

import 'helpers.dart';

void main() {
  group('ApiClient errors', () {
    test('parses {"error"} into capitalized message with extra fields', () async {
      final c = ApiClient(
        config: testConfig,
        client: MockClient((_) async => jsonResponse({'error': 'энэ хичээл төлбөртэй', 'lesson_price': 3000, 'course_price': 15000}, 402)),
      );
      try {
        await c.get('/api/courses/c1/lessons/l1');
        fail('should throw');
      } on ApiException catch (e) {
        expect(e.status, 402);
        expect(e.message, 'Энэ хичээл төлбөртэй');
        expect(e.body['lesson_price'], 3000);
      }
    });

    test('non-JSON error body falls back to default message', () async {
      final c = ApiClient(config: testConfig, client: MockClient((_) async => http.Response('oops', 502)));
      expect(() => c.get('/x'), throwsA(isA<ApiException>().having((e) => e.message, 'message', contains('Системд алдаа'))));
    });

    test('plan_expired and need_code helpers', () async {
      final c = ApiClient(
        config: testConfig,
        client: MockClient((r) async => r.url.path == '/a'
            ? jsonResponse({'error': 'багц дууссан', 'code': 'plan_expired'}, 402)
            : jsonResponse({'error': 'нууц үг', 'need_code': true}, 403)),
      );
      await expectLater(c.get('/a'), throwsA(isA<ApiException>().having((e) => e.planExpired, 'planExpired', isTrue)));
      await expectLater(c.get('/b'), throwsA(isA<ApiException>().having((e) => e.needCode, 'needCode', isTrue)));
    });

    test('network failure → status 0 offline message', () async {
      final c = ApiClient(config: testConfig, client: MockClient((_) async => throw const SocketException('down')));
      await expectLater(c.get('/x'), throwsA(isA<ApiException>().having((e) => e.isNetwork, 'isNetwork', isTrue)));
    });

    test('401 with token calls onUnauthorized; without token does not', () async {
      var calls = 0;
      String? token = 'tok';
      final c = ApiClient(
        config: testConfig,
        client: MockClient((_) async => jsonResponse({'error': 'нэвтэрнэ үү'}, 401)),
        tokenProvider: () => token,
        onUnauthorized: () => calls++,
      );
      await expectLater(c.get('/api/me'), throwsA(isA<ApiException>()));
      expect(calls, 1);
      token = null;
      await expectLater(c.get('/api/me'), throwsA(isA<ApiException>()));
      expect(calls, 1);
    });

    test('204 empty body returns null and sends bearer + JSON', () async {
      final rec = Recorder((_) async => http.Response('', 204));
      final c = ApiClient(config: testConfig, client: rec.client, tokenProvider: () => 'tok');
      final d = await c.post('/api/me/notifications/read', body: {'id': 'n1'});
      expect(d, isNull);
      final r = rec.requests.single;
      expect(r.headers['Authorization'], 'Bearer tok');
      expect(r.headers['Content-Type'], startsWith('application/json'));
      expect(jsonDecode(r.body), {'id': 'n1'});
    });

    test('POST without body sends no body', () async {
      final rec = Recorder((_) async => jsonResponse({'enrolled': true}, 201));
      final api = apiWith(rec.client, token: 't');
      final r = await api.enroll('c1');
      expect(r.enrolled, isTrue);
      expect(rec.requests.single.body, isEmpty);
      expect(rec.requests.single.url.path, '/api/courses/c1/enroll');
    });
  });

  group('SurgaltApi sends only documented fields (DisallowUnknownFields)', () {
    late Recorder rec;
    late SurgaltApi api;
    setUp(() {
      rec = Recorder((r) async {
        switch (r.url.path) {
          case '/api/auth/login':
          case '/api/auth/register':
            return jsonResponse({'token': makeToken(exp: DateTime.now().add(const Duration(days: 7))), 'user': meJson()}, 200);
          case '/api/activity/beat':
            return jsonResponse({'ok': true, 'active_done_sec': 120});
          case '/api/courses/c1/lessons/l1/quiz/qz01':
            return jsonResponse({'explain': '', 'correct': true, 'answer': [0], 'quiz_total': 1, 'quiz_correct': 1, 'mastered': true});
          default:
            return http.Response('', 204);
        }
      });
      api = apiWith(rec.client, token: 'tok');
    });

    Map<String, dynamic> body() => jsonDecode(rec.requests.last.body) as Map<String, dynamic>;

    test('login lowercases email, sends {email,password}', () async {
      final r = await api.login('  Bat@Example.MN ', 'secret1');
      expect(body(), {'email': 'bat@example.mn', 'password': 'secret1'});
      expect(rec.requests.last.headers['Authorization'], isNull); // нэвтрэхэд токен илгээхгүй
      expect(r.user['username'], 'bat');
    });

    test('register requires accept_terms, omits empty display_name', () async {
      await api.register(email: 'a@b.mn', password: '123456', acceptTerms: true);
      expect(body(), {'email': 'a@b.mn', 'password': '123456', 'accept_terms': true});
      await api.register(email: 'a@b.mn', password: '123456', displayName: ' Бат ', acceptTerms: true);
      expect(body()['display_name'], 'Бат');
      expect(body().keys.toSet(), {'email', 'password', 'accept_terms', 'display_name'});
    });

    test('quiz answer per kind', () async {
      await api.answerQuiz('c1', 'l1', 'qz01', answer: [0], ms: 1500);
      expect(body(), {'answer': [0], 'ms': 1500});
      await api.answerQuiz('c1', 'l1', 'qz01', match: [1, 0]);
      expect(body(), {'match': [1, 0]});
      await api.answerQuiz('c1', 'l1', 'qz01', text: 'хариу');
      expect(body(), {'text': 'хариу'});
    });

    test('push devices: POST {token,platform}, DELETE {token} — exactly', () async {
      await api.registerPushDevice('fcm-1', 'android');
      expect(rec.requests.last.method, 'POST');
      expect(rec.requests.last.url.path, '/api/me/push-devices');
      expect(rec.requests.last.headers['Authorization'], 'Bearer tok');
      expect(body(), {'token': 'fcm-1', 'platform': 'android'});
      await api.registerPushDevice('fcm-2', 'ios');
      expect(body(), {'token': 'fcm-2', 'platform': 'ios'});
      await api.unregisterPushDevice('fcm-1');
      expect(rec.requests.last.method, 'DELETE');
      expect(rec.requests.last.url.path, '/api/me/push-devices');
      expect(rec.requests.last.headers['Authorization'], 'Bearer tok');
      expect(rec.requests.last.headers['Content-Type'], startsWith('application/json'));
      expect(body(), {'token': 'fcm-1'});
    });

    test('push device 400 surfaces the server error', () async {
      final bad = apiWith(MockClient((_) async => jsonResponse({'error': 'token буруу'}, 400)), token: 'tok');
      await expectLater(
        bad.registerPushDevice('', 'android'),
        throwsA(isA<ApiException>().having((e) => e.status, 'status', 400).having((e) => e.message, 'message', 'Token буруу')),
      );
    });

    test('activity beat body', () async {
      final done = await api.activityBeat(sessionId: 's1', active: 15, idle: 0, away: 0);
      expect(done, 120);
      expect(body(), {'session_id': 's1', 'active': 15, 'idle': 0, 'away': 0});
      await api.activityBeat(sessionId: 's1', active: 1, idle: 2, away: 3, events: [
        {'type': 'tab_switch', 'detail': 'x'},
      ], end: 'closed');
      expect(body(), {
        'session_id': 's1',
        'active': 1,
        'idle': 2,
        'away': 3,
        'events': [
          {'type': 'tab_switch', 'detail': 'x'},
        ],
        'end': 'closed',
      });
    });

    test('story-view, notifications read, chat send, unlock, consent', () async {
      await api.storyView(lessons: ['a' * 24], slides: 0, total: 900, review: true, cards: {'a' * 24: (seen: 3, known: 2)});
      expect(body(), {
        'lessons': ['a' * 24],
        'slides': 1,
        'total': 500,
        'review': true,
        'cards': {
          'a' * 24: {'seen': 3, 'known': 2},
        },
      });
      await api.markRead();
      expect(body(), <String, dynamic>{});
      await api.markRead('n1');
      expect(body(), {'id': 'n1'});
      await api.sendMessage('cv1', 'сайн уу');
      expect(rec.requests.last.url.path, '/api/chat/cv1/messages');
      expect(body(), {'body': 'сайн уу'});
      await api.unlock('c1', ' code1 ');
      expect(body(), {'code': 'code1'});
      await api.consent();
      expect(body(), {'version': '2026-10-12'});
    });

    test('lesson request includes highlights', () async {
      rec = Recorder((_) async => jsonResponse({'id': 'l1', 'title': 'x', 'blocks': []}));
      api = apiWith(rec.client, token: 't');
      await api.lesson('c1', 'l1');
      expect(rec.requests.single.url.toString(), 'https://surgalt.mn/api/courses/c1/lessons/l1?include=highlights');
    });
  });

  group('Session', () {
    test('signIn persists, restore keeps valid token', () async {
      final store = MemoryKeyValueStore();
      final s = Session(store: store);
      final tok = makeToken(exp: DateTime.now().add(const Duration(days: 7)));
      await s.signIn(tok, meJson());
      expect(s.isLoggedIn, isTrue);
      expect(store.data['sg_token'], tok);
      final s2 = Session(store: store);
      await s2.restore();
      expect(s2.isLoggedIn, isTrue);
      expect(s2.user!.username, 'bat');
      s.dispose();
      s2.dispose();
    });

    test('restore with expired token clears and sets notice', () async {
      final store = MemoryKeyValueStore();
      store.data['sg_token'] = makeToken(exp: DateTime.now().subtract(const Duration(minutes: 1)));
      store.data['sg_user'] = jsonEncode(meJson());
      final s = Session(store: store);
      await s.restore();
      expect(s.isLoggedIn, isFalse);
      expect(store.data, isEmpty);
      expect(s.takeNotice(), msgExpired);
      expect(s.takeNotice(), isNull);
    });

    test('expire (401) runs sign-out hooks once', () async {
      final s = Session(store: MemoryKeyValueStore());
      var hooks = 0;
      s.signOutHooks.add(() async => hooks++);
      await s.signIn(makeToken(exp: DateTime.now().add(const Duration(days: 1))), meJson());
      await s.expire();
      await s.expire();
      expect(hooks, 1);
      expect(s.notice, msgUnauthorized);
      s.dispose();
    });

    test('logout runs logout hooks while the token still exists, then sign-out hooks; expire skips them', () async {
      final s = Session(store: MemoryKeyValueStore());
      final log = <String>[];
      s.logoutHooks.add(() async => log.add('logout token=${s.token != null}'));
      s.logoutHooks.add(() async => throw StateError('server down')); // алдаа гаралтыг зогсоохгүй
      s.signOutHooks.add(() async => log.add('signOut token=${s.token != null}'));
      await s.signIn(makeToken(exp: DateTime.now().add(const Duration(days: 1))), meJson());
      await s.logout();
      expect(log, ['logout token=true', 'signOut token=false']);
      expect(s.isLoggedIn, isFalse);
      expect(s.notice, isNull);

      log.clear();
      await s.signIn(makeToken(exp: DateTime.now().add(const Duration(days: 1))), meJson());
      await s.expire();
      expect(log, ['signOut token=false']);
      s.dispose();
    });

    test('checkExpiry signs out after exp', () async {
      var now = DateTime.now();
      final s = Session(store: MemoryKeyValueStore(), clock: () => now);
      await s.signIn(makeToken(exp: now.add(const Duration(hours: 1))), meJson());
      expect(await s.checkExpiry(), isTrue);
      now = now.add(const Duration(hours: 2));
      expect(await s.checkExpiry(), isFalse);
      expect(s.isLoggedIn, isFalse);
      s.dispose();
    });
  });
}
