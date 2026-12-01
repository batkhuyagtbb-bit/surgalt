import 'dart:convert';

import 'json.dart';

/// Серверийн токен: base64url(JSON claims) + "." + base64url(HMAC) (internal/auth/token.go).
/// Claims: {uid, gid?, role, name, exp (unix секунд), iat (unix мс)}. Хугацаа нь 7 хоног, сунгах endpoint байхгүй.
class TokenInfo {
  const TokenInfo({required this.uid, required this.role, required this.name, this.expiresAt});

  final String uid;
  final String role;
  final String name;
  final DateTime? expiresAt;

  bool isExpired(DateTime now) => expiresAt != null && !now.isBefore(expiresAt!);

  /// Дуусахад үлдсэн хугацаа (хугацаа тодорхойгүй бол null).
  Duration? remaining(DateTime now) => expiresAt?.difference(now);
}

String _padBase64(String s) {
  final n = s.length % 4;
  return n == 0 ? s : s + '=' * (4 - n);
}

/// Токены claims хэсгийг уншина (гарын үсгийг шалгахгүй — шалгах нь серверийн ажил).
/// Буруу хэлбэртэй бол null.
TokenInfo? decodeToken(String? token) {
  if (token == null || token.isEmpty) return null;
  final parts = token.split('.');
  // Энэ серверийн формат 2 хэсэгтэй; стандарт JWT (3 хэсэг) ирвэл дунд хэсгийг уншина.
  final payload = parts.length == 3 ? parts[1] : parts[0];
  try {
    final raw = utf8.decode(base64Url.decode(_padBase64(payload)));
    final claims = asMap(jsonDecode(raw));
    final exp = asInt(claims['exp']);
    return TokenInfo(
      uid: asString(claims['uid']),
      role: asString(claims['role']),
      name: asString(claims['name']),
      expiresAt: exp > 0 ? DateTime.fromMillisecondsSinceEpoch(exp * 1000, isUtc: true) : null,
    );
  } catch (_) {
    return null;
  }
}
