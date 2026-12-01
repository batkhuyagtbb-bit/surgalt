// Текстийн хэсгийн энгийн тэмдэглэгээг (text block, html-гүй) HTML болгоно — вэбийн richHTML()-тэй ижил дүрэм:
// **тод**, *налуу*, __доогуур__, ==тодруулга==, [холбоос](https://…), "- " / "1. " жагсаалт, "> " ишлэл.
// Эхлээд escape хийдэг тул ямар ч HTML/скрипт орохгүй.

String escapeHtml(String s) => s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

final _linkRe = RegExp(r'\[([^\]\n]{1,300})\]\((https?://[^\s)]{1,800})\)');
final _boldRe = RegExp(r'\*\*(.+?)\*\*');
final _underRe = RegExp(r'__(.+?)__');
final _markRe = RegExp(r'==(.+?)==');
final _italRe = RegExp(r'(^|[^*])\*([^*\n]+?)\*');
final _phRe = RegExp('\u0000(\\d+)\u0000');

String _inline(String t) {
  final links = <(String, String)>[];
  var h = escapeHtml(t).replaceAllMapped(_linkRe, (m) {
    links.add((m[1]!, m[2]!));
    return '\u0000${links.length - 1}\u0000';
  });
  h = h
      .replaceAllMapped(_boldRe, (m) => '<b>${m[1]}</b>')
      .replaceAllMapped(_underRe, (m) => '<u>${m[1]}</u>')
      .replaceAllMapped(_markRe, (m) => '<mark>${m[1]}</mark>')
      .replaceAllMapped(_italRe, (m) => '${m[1]}<i>${m[2]}</i>');
  return h.replaceAllMapped(_phRe, (m) {
    final l = links[int.parse(m[1]!)];
    return '<a href="${l.$2}">${l.$1}</a>';
  });
}

final _ulRe = RegExp(r'^\s*[-•]\s+(.*)$');
final _olRe = RegExp(r'^\s*\d+[.)]\s+(.*)$');
final _quoteRe = RegExp(r'^>\s?(.*)$');

String miniMarkdownToHtml(String src) {
  final out = <String>[];
  var para = <String>[];
  var quote = <String>[];
  String? listTag;
  var listItems = <String>[];

  void flushPara() {
    if (para.isNotEmpty) out.add('<p>${para.map(_inline).join('<br>')}</p>');
    para = [];
  }

  void flushList() {
    if (listTag != null) out.add('<$listTag>${listItems.map((x) => '<li>${_inline(x)}</li>').join()}</$listTag>');
    listTag = null;
    listItems = [];
  }

  void flushQuote() {
    if (quote.isNotEmpty) out.add('<blockquote>${quote.map(_inline).join('<br>')}</blockquote>');
    quote = [];
  }

  for (final line in src.replaceAll('\r\n', '\n').split('\n')) {
    final ul = _ulRe.firstMatch(line);
    final ol = ul == null ? _olRe.firstMatch(line) : null;
    final m = ul ?? ol;
    if (m != null) {
      final tag = ol != null ? 'ol' : 'ul';
      flushPara();
      flushQuote();
      if (listTag != null && listTag != tag) flushList();
      listTag ??= tag;
      listItems.add(m[1]!);
      continue;
    }
    final q = _quoteRe.firstMatch(line);
    if (q != null) {
      flushPara();
      flushList();
      quote.add(q[1]!);
    } else if (line.trim().isEmpty) {
      flushPara();
      flushList();
      flushQuote();
    } else {
      flushList();
      flushQuote();
      para.add(line);
    }
  }
  flushPara();
  flushList();
  flushQuote();
  return out.join();
}
