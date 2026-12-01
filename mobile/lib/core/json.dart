// Тэсвэртэй JSON уншигч: серверийн талбар байхгүй, null, эсвэл өөр төрлөөр ирсэн ч апп унахгүй.
// Go-ийн тэг хугацаа ("0001-01-01T00:00:00Z") null гэж тооцогдоно.

typedef Json = Map<String, dynamic>;

String asString(Object? v, [String fallback = '']) {
  if (v == null) return fallback;
  if (v is String) return v;
  if (v is num || v is bool) return v.toString();
  return fallback;
}

String? asStringOrNull(Object? v) {
  final s = asString(v);
  return s.isEmpty ? null : s;
}

int asInt(Object? v, [int fallback = 0]) {
  if (v is int) return v;
  if (v is num) return v.isFinite ? v.toInt() : fallback;
  if (v is String) return int.tryParse(v.trim()) ?? double.tryParse(v.trim())?.toInt() ?? fallback;
  if (v is bool) return v ? 1 : 0;
  return fallback;
}

int? asIntOrNull(Object? v) => v == null ? null : asInt(v);

double asDouble(Object? v, [double fallback = 0]) {
  if (v is num) return v.toDouble();
  if (v is String) return double.tryParse(v.trim()) ?? fallback;
  return fallback;
}

bool asBool(Object? v, [bool fallback = false]) {
  if (v is bool) return v;
  if (v is num) return v != 0;
  if (v is String) {
    final s = v.trim().toLowerCase();
    if (s == 'true' || s == '1') return true;
    if (s == 'false' || s == '0' || s.isEmpty) return false;
  }
  return fallback;
}

DateTime? asDate(Object? v) {
  if (v is! String || v.isEmpty) return null;
  final d = DateTime.tryParse(v);
  if (d == null || d.year <= 1) return null; // Go-ийн тэг хугацаа
  return d.toLocal();
}

Json asMap(Object? v) {
  if (v is Map<String, dynamic>) return v;
  if (v is Map) return v.map((k, val) => MapEntry(k.toString(), val));
  return <String, dynamic>{};
}

Json? asMapOrNull(Object? v) => v is Map ? asMap(v) : null;

/// Жагсаалтын мөр бүрийг хувиргана; буруу хэлбэртэй мөрийг алгасна (бүх жагсаалт унахгүй).
List<T> asList<T>(Object? v, T Function(Json) parse) {
  if (v is! List) return <T>[];
  final out = <T>[];
  for (final item in v) {
    if (item is! Map) continue;
    try {
      out.add(parse(asMap(item)));
    } catch (_) {
      // алгасна
    }
  }
  return out;
}

List<String> asStringList(Object? v) {
  if (v is! List) return const <String>[];
  return [
    for (final x in v)
      if (x != null) asString(x),
  ];
}

List<int> asIntList(Object? v) {
  if (v is! List) return const <int>[];
  return [for (final x in v) asInt(x)];
}
