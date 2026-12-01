import 'dart:convert';

import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:surgalt_app/api/surgalt_api.dart';
import 'package:surgalt_app/core/api_client.dart';
import 'package:surgalt_app/core/config.dart';
import 'package:surgalt_app/core/push.dart';
import 'package:surgalt_app/core/realtime.dart';
import 'package:surgalt_app/core/session.dart';
import 'package:surgalt_app/features/notifications/notifications_controller.dart';
import 'package:surgalt_app/theme.dart';

final testConfig = AppConfig('https://surgalt.mn');

/// Серверийн форматтай токен: base64url(claims) + "." + гарын үсэг.
String makeToken({required DateTime exp, String uid = 'u1', String name = 'bat'}) {
  final claims = {'uid': uid, 'role': 'teacher', 'name': name, 'exp': exp.millisecondsSinceEpoch ~/ 1000, 'iat': 1};
  final p = base64Url.encode(utf8.encode(jsonEncode(claims))).replaceAll('=', '');
  return '$p.c2lnbmF0dXJl';
}

/// Мэдээллийг API.md-ийн хэлбэрээр.
Map<String, dynamic> meJson({String id = 'u1', bool consent = false}) => {
      'id': id,
      'username': 'bat',
      'email': 'bat@example.mn',
      'role': 'teacher',
      'display_name': 'Бат',
      'headline': 'Математикийн багш',
      'bio': '',
      'avatar_url': '',
      'cover_url': '',
      'cover_y': 0,
      'subjects': ['Математик'],
      'location': 'Улаанбаатар',
      'links': {},
      'created_at': '2026-01-02T03:04:05Z',
      'storage_extra_bytes': 0,
      'meet_connected': false,
      'profile_views': 12,
      'phone': '',
      'consent_version': '2026-10-12',
      'consent_needed': consent,
      'phone_verified': false,
      'phone_pending': '',
      'phone_required': false,
      'rank_key': '',
      'rank_hidden': false,
    };

/// Хүсэлтүүдийг бичиж авдаг хуурамч HTTP клиент.
class Recorder {
  final List<http.Request> requests = [];
  late final MockClient client;
  Recorder(Future<http.Response> Function(http.Request r) handler) {
    client = MockClient((r) {
      requests.add(r);
      return handler(r);
    });
  }
}

http.Response jsonResponse(Object body, [int status = 200]) => http.Response.bytes(
      utf8.encode(jsonEncode(body)),
      status,
      headers: {'content-type': 'application/json; charset=utf-8'},
    );

SurgaltApi apiWith(http.Client c, {String? token}) =>
    SurgaltApi(ApiClient(config: testConfig, client: c, tokenProvider: () => token));

/// Виджет тестэд шаардлагатай Provider-ууд.
Widget wrapApp(Widget child, {SurgaltApi? api, Session? session, PushService? push}) {
  final a = api ?? apiWith(MockClient((_) async => jsonResponse({})));
  final rt = Realtime(testConfig);
  final s = session ?? Session(store: MemoryKeyValueStore());
  return MultiProvider(
    providers: [
      Provider<AppConfig>.value(value: testConfig),
      Provider<SurgaltApi>.value(value: a),
      Provider<Realtime>.value(value: rt),
      ChangeNotifierProvider<Session>.value(value: s),
      ChangeNotifierProvider<NotificationsController>(create: (_) => NotificationsController(a, rt)),
      if (push != null)
        ChangeNotifierProvider<PushService>.value(value: push)
      else
        ChangeNotifierProvider<PushService>(
          create: (_) => PushService(backend: null, api: a, session: s),
        ),
    ],
    child: MaterialApp(
      theme: buildTheme(Brightness.light),
      home: Scaffold(body: child),
    ),
  );
}
