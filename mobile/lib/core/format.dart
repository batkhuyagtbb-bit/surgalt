import 'package:intl/intl.dart';

// Вэбийн app.js-тэй ижил бичлэг: money(), fmtDay(), fmtDate(), ago().

final _num = NumberFormat('#,##0', 'en_US');

/// 12000 → "12,000₮", 0 → "Үнэгүй".
String money(num? n) => (n == null || n == 0) ? 'Үнэгүй' : '${_num.format(n)}₮';

String fmtNumber(num n) => _num.format(n);

String two(int n) => n.toString().padLeft(2, '0');

String fmtTime(DateTime d) => '${two(d.hour)}:${two(d.minute)}';

/// "11-р сарын 30" (өөр он бол "2025 оны 11-р сарын 30").
String fmtDay(DateTime d, {DateTime? now}) {
  final n = now ?? DateTime.now();
  final year = d.year != n.year ? '${d.year} оны ' : '';
  return '$year${d.month}-р сарын ${d.day}';
}

/// "Өнөөдөр 14:05", "Маргааш 09:00", "Өчигдөр 18:30", эсвэл "11-р сарын 30 14:05".
String fmtDate(DateTime? d, {DateTime? now}) {
  if (d == null) return '';
  final n = now ?? DateTime.now();
  final a = DateTime(d.year, d.month, d.day), b = DateTime(n.year, n.month, n.day);
  final days = (a.difference(b).inHours / 24).round();
  final day = switch (days) {
    0 => 'Өнөөдөр',
    1 => 'Маргааш',
    -1 => 'Өчигдөр',
    _ => fmtDay(d, now: n),
  };
  return '$day ${fmtTime(d)}';
}

/// Мэдэгдэл, чатын хугацаа: "Саяхан", "5 мин", "3 цаг", "2 өдөр", "1 7 хоног", эсвэл огноо.
String ago(DateTime? t, {DateTime? now}) {
  if (t == null) return '';
  final n = now ?? DateTime.now();
  final m = n.difference(t).inSeconds / 60;
  if (m < 1) return 'Саяхан';
  if (m < 60) return '${m.floor()} мин';
  if (m < 1440) return '${(m / 60).floor()} цаг';
  if (m < 10080) return '${(m / 1440).floor()} өдөр';
  if (m < 50400) return '${(m / 10080).floor()} 7 хоног';
  return fmtDay(t, now: n);
}

/// Секундийг "12 мин", "1 ц 05 мин" болгоно.
String fmtDuration(int sec) {
  if (sec < 60) return '$sec сек';
  if (sec < 3600) return '${sec ~/ 60} мин';
  return '${sec ~/ 3600} ц ${two(sec % 3600 ~/ 60)} мин';
}

/// Видеоны байрлал "3:07".
String fmtClock(Duration d) {
  final s = d.inSeconds;
  if (s >= 3600) return '${s ~/ 3600}:${two(s % 3600 ~/ 60)}:${two(s % 60)}';
  return '${s ~/ 60}:${two(s % 60)}';
}

String fmtBytes(int b) {
  if (b <= 0) return '';
  if (b >= 1 << 20) return '${(b / (1 << 20)).toStringAsFixed(1)} MB';
  final kb = (b / 1024).round();
  return '${kb < 1 ? 1 : kb} KB';
}

/// Серверийн алдааны мессеж жижиг үсгээр эхэлдэг — эхний үсгийг томруулна.
String capitalize(String s) {
  if (s.isEmpty) return s;
  final runes = s.runes.toList();
  return String.fromCharCode(runes.first).toUpperCase() + String.fromCharCodes(runes.skip(1));
}
