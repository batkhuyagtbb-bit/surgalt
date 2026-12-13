import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:http/http.dart' as http;

import 'config.dart';
import 'format.dart';
import 'json.dart';

/// Серверийн алдаа: `{"error":"..."}` (+ нэмэлт талбар: code, state, blocked, need_code, lesson_price г.м).
class ApiException implements Exception {
  ApiException(this.status, this.message, [Json? body]) : body = body ?? const {};

  /// HTTP код; 0 — сүлжээний алдаа (интернэтгүй, хугацаа хэтэрсэн).
  final int status;

  /// Хэрэглэгчид харуулах монгол мессеж.
  final String message;
  final Json body;

  String? get code => asStringOrNull(body['code']);
  bool get isNetwork => status == 0;
  bool get isUnauthorized => status == 401;
  bool get needCode => asBool(body['need_code']);
  bool get planExpired => status == 402 && code == 'plan_expired';

  @override
  String toString() => 'ApiException($status, $message)';
}

class ApiResponse {
  ApiResponse(this.status, this.data, this.headers);
  final int status;
  final dynamic data;
  final Map<String, String> headers;

  int? get totalCount => int.tryParse(headers['x-total-count'] ?? '');
}

const msgOffline = 'Интернэт холболтоо шалгаад дахин оролдоно уу.';
const msgTimeout = 'Сервер хариу өгсөнгүй — түр хүлээгээд дахин оролдоно уу.';

/// Статус кодоос анхдагч мессеж (сервер мессеж ирүүлээгүй үед).
String defaultMessage(int status) => switch (status) {
      0 => msgOffline,
      400 => 'Хүсэлт буруу байна.',
      401 => 'Нэвтэрнэ үү.',
      402 => 'Төлбөр шаардлагатай.',
      403 => 'Энэ үйлдлийг хийх эрхгүй байна.',
      404 => 'Мэдээлэл олдсонгүй — устгагдсан байж магадгүй.',
      409 => 'Зөрчил үүслээ — сэргээгээд дахин оролдоно уу.',
      423 => 'Түгжээтэй байна.',
      429 => 'Хэт олон хүсэлт ирлээ — түр хүлээгээд дахин оролдоно уу.',
      >= 500 => 'Системд алдаа гарлаа — түр хүлээгээд дахин оролдоно уу.',
      _ => 'Алдаа гарлаа (код $status).',
    };

/// Хариуны биеэс ApiException үүсгэнэ.
ApiException errorFromResponse(int status, String body) {
  Json map = const {};
  try {
    final d = jsonDecode(body);
    if (d is Map) map = asMap(d);
  } catch (_) {}
  final raw = asString(map['error']).trim();
  // Connect-JSON алдаа: {"code":"not_found","message":"..."}
  final alt = asString(map['message']).trim();
  final msg = raw.isNotEmpty ? raw : (alt.isNotEmpty ? alt : defaultMessage(status));
  return ApiException(status, capitalize(msg), map);
}

typedef TokenProvider = String? Function();

/// JSON REST клиент: `Authorization: Bearer`, алдааг [ApiException] болгоно, 401 дээр [onUnauthorized].
class ApiClient {
  ApiClient({
    required this.config,
    http.Client? client,
    this.tokenProvider,
    this.onUnauthorized,
    this.timeout = const Duration(seconds: 30),
  }) : _http = client ?? http.Client();

  final AppConfig config;
  final http.Client _http;
  TokenProvider? tokenProvider;

  /// Токентой хүсэлт 401 авбал (токен хүчингүй/хугацаа дууссан) дуудагдана.
  void Function()? onUnauthorized;
  final Duration timeout;

  /// [query]-ийн утга: String эсвэл давтагдах параметрт `Iterable<String>` (ж: `f=fail&f=ungraded`). Хоосныг алгасна.
  Uri uri(String path, [Map<String, Object?>? query]) {
    final q = <String, dynamic>{};
    query?.forEach((k, v) {
      if (v is String) {
        if (v.isNotEmpty) q[k] = v;
      } else if (v is Iterable) {
        final list = [for (final x in v) if (x is String && x.isNotEmpty) x];
        if (list.isNotEmpty) q[k] = list;
      }
    });
    final u = config.baseUri.replace(path: path);
    return q.isEmpty ? u : u.replace(queryParameters: q);
  }

  Future<dynamic> get(String path, {Map<String, Object?>? query}) async =>
      (await send('GET', path, query: query)).data;

  Future<dynamic> post(String path, {Object? body, Map<String, Object?>? query}) async =>
      (await send('POST', path, body: body, query: query)).data;

  Future<dynamic> put(String path, {Object? body}) async => (await send('PUT', path, body: body)).data;

  Future<dynamic> delete(String path) async => (await send('DELETE', path)).data;

  /// [body] null бол бие илгээхгүй (хоосон POST); Map/List бол JSON.
  Future<ApiResponse> send(
    String method,
    String path, {
    Map<String, Object?>? query,
    Object? body,
    bool auth = true,
  }) async {
    final token = auth ? tokenProvider?.call() : null;
    final req = http.Request(method, uri(path, query));
    req.headers['Accept'] = 'application/json';
    // Суралцах горим: апп сургалт, хичээлийг үргэлж суралцагчийн эрхээр нээнэ — багш өөрийн сургалтад ч давуу эрхгүй
    // (төлбөр, нууц үг, дараалал, хяналт бүгд үйлчилнэ; явц хадгалагдана). Сервер зөвхөн суралцах замын API-д тооцно.
    req.headers['X-Learn'] = '1';
    if (token != null && token.isNotEmpty) req.headers['Authorization'] = 'Bearer $token';
    if (body != null) {
      req.headers['Content-Type'] = 'application/json; charset=utf-8';
      req.body = jsonEncode(body);
    }
    http.Response res;
    try {
      res = await http.Response.fromStream(await _http.send(req).timeout(timeout)).timeout(timeout);
    } on TimeoutException {
      throw ApiException(0, msgTimeout);
    } on SocketException {
      throw ApiException(0, msgOffline);
    } on HandshakeException {
      throw ApiException(0, msgOffline);
    } on http.ClientException {
      throw ApiException(0, msgOffline);
    }
    final text = utf8.decode(res.bodyBytes, allowMalformed: true);
    if (res.statusCode >= 200 && res.statusCode < 300) {
      dynamic data;
      if (text.trim().isNotEmpty) {
        try {
          data = jsonDecode(text);
        } catch (_) {
          data = null;
        }
      }
      return ApiResponse(res.statusCode, data, res.headers);
    }
    final err = errorFromResponse(res.statusCode, text);
    if (res.statusCode == 401 && token != null && token.isNotEmpty) {
      onUnauthorized?.call();
    }
    throw err;
  }

  void close() => _http.close();
}
