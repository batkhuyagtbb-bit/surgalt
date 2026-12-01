/// Апп-ын тохиргоо. Үндсэн хаягийг build үед солих: `--dart-define=API_BASE=https://staging.example`.
class AppConfig {
  AppConfig(String base) : baseUri = normalizeBase(base);

  factory AppConfig.fromEnvironment() =>
      AppConfig(const String.fromEnvironment('API_BASE', defaultValue: 'https://surgalt.mn'));

  /// Сайтын эх (origin), төгсгөлийн «/»-гүй, жишээ нь https://surgalt.mn
  final Uri baseUri;

  String get origin => baseUri.toString();

  String get host => baseUri.host;

  /// WebSocket (чат, мэдэгдэл): `wss://<host>/api/chat/ws?token=...`
  Uri wsUri(String token) => baseUri.replace(
        scheme: baseUri.scheme == 'http' ? 'ws' : 'wss',
        path: '/api/chat/ws',
        queryParameters: {'token': token},
      );

  /// Сайтын зам эсвэл бүтэн холбоосыг бүтэн URI болгоно ("/c/1#l=2" → https://surgalt.mn/c/1#l=2).
  Uri resolve(String pathOrUrl) {
    final s = pathOrUrl.trim();
    if (s.startsWith('http://') || s.startsWith('https://')) return Uri.parse(s);
    if (s.isEmpty) return baseUri.replace(path: '/');
    return baseUri.resolve(s.startsWith('/') ? s : '/$s');
  }

  /// Холбоос энэ сайтынх эсэх.
  bool isOwnHost(Uri u) => (u.scheme == 'https' || u.scheme == 'http') && u.host == baseUri.host;

  static Uri normalizeBase(String raw) {
    var s = raw.trim();
    while (s.endsWith('/')) {
      s = s.substring(0, s.length - 1);
    }
    final u = Uri.parse(s);
    return Uri(scheme: u.scheme, host: u.host, port: u.hasPort ? u.port : null);
  }
}
