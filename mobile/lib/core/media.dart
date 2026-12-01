import 'dart:convert';

import 'config.dart';

/// Медиа холбоосын хэлбэрүүд (API.md §4):
///  * `yt:<token>` — YouTube, `vm:<token>` — Vimeo: token = урвуулсан ID-ийн base64url (padding-гүй).
///  * `/api/media/<ticket>/...` — хамгаалалттай файл (тасалбар), `/files/...` — гарын үсэгтэй/нээлттэй файл.
///  * `http(s)://...` — гадаад холбоос.
sealed class MediaSource {
  const MediaSource();
}

class YouTubeSource extends MediaSource {
  const YouTubeSource(this.id);
  final String id;
}

class VimeoSource extends MediaSource {
  const VimeoSource(this.id);
  final String id;
}

class NetworkSource extends MediaSource {
  const NetworkSource(this.uri);
  final Uri uri;

  String get ext => extOf(uri.path);
}

/// Кодолсон гадаад видеоны ID-г тайлна: base64url тайлаад тэмдэгтүүдийг урвуулна (app.js `unob`).
String? decodeObfuscatedId(String token) {
  final t = token.trim();
  if (t.isEmpty) return null;
  try {
    final n = t.length % 4;
    final padded = n == 0 ? t : t + '=' * (4 - n);
    final bytes = base64Url.decode(padded);
    final s = latin1.decode(bytes).split('').reversed.join();
    if (s.isEmpty || !RegExp(r'^[\w-]+$').hasMatch(s)) return null;
    return s;
  } catch (_) {
    return null;
  }
}

final _ytRe = RegExp(r'(?:youtube\.com/(?:watch\?v=|embed/|shorts/)|youtu\.be/)([\w-]{11})');
final _vmRe = RegExp(r'vimeo\.com/(?:video/)?(\d+)');

MediaSource? parseMedia(String? raw, AppConfig config) {
  final url = (raw ?? '').trim();
  if (url.isEmpty) return null;
  if (url.startsWith('yt:')) {
    final id = decodeObfuscatedId(url.substring(3));
    return id == null ? null : YouTubeSource(id);
  }
  if (url.startsWith('vm:')) {
    final id = decodeObfuscatedId(url.substring(3));
    return id == null ? null : VimeoSource(id);
  }
  final yt = _ytRe.firstMatch(url);
  if (yt != null) return YouTubeSource(yt.group(1)!);
  final vm = _vmRe.firstMatch(url);
  if (vm != null) return VimeoSource(vm.group(1)!);
  if (url.startsWith('/') || url.startsWith('http://') || url.startsWith('https://')) {
    return NetworkSource(config.resolve(url));
  }
  return null;
}

String extOf(String pathOrUrl) {
  var p = pathOrUrl;
  final q = p.indexOf('?');
  if (q >= 0) p = p.substring(0, q);
  final h = p.indexOf('#');
  if (h >= 0) p = p.substring(0, h);
  final slash = p.lastIndexOf('/');
  final name = slash >= 0 ? p.substring(slash + 1) : p;
  final dot = name.lastIndexOf('.');
  return dot < 0 ? '' : name.substring(dot).toLowerCase();
}

const videoExts = {'.webm', '.mp4', '.mov', '.m4v', '.mkv'};
const audioExts = {'.mp3', '.m4a', '.wav', '.ogg', '.opus', '.aac'};
const imageExts = {'.webp', '.jpg', '.jpeg', '.png', '.gif'};
const docExts = {'.pdf', '.ppt', '.pptx', '.doc', '.docx', '.xls', '.xlsx', '.odt', '.odp', '.ods', '.rtf', '.epub', '.csv', '.txt'};

bool isVideoUrl(String u) => videoExts.contains(extOf(u));
bool isAudioUrl(String u) => audioExts.contains(extOf(u));
bool isImageUrl(String u) => imageExts.contains(extOf(u));
bool isDocUrl(String u) => docExts.contains(extOf(u));

/// Хамгаалалттай медиа (тасалбартай) — татаж хадгалахгүй, зөвхөн тоглуулагчаар.
bool isTicketUrl(String u) => u.contains('/api/media/');

/// YouTube IFrame API-тай тоглуулагч: төлөвийг (1 тоглож байна, 2 зогссон, 0 дууссан) `SgMedia` JS сувгаар
/// апп руу илгээнэ — идэвхтэй суралцсан хугацааг зөв тооцоход. `window.sgPause()` зогсооно.
String youtubeApiHtml(String id, String origin) {
  final safeId = RegExp(r'^[\w-]{6,20}$').hasMatch(id) ? id : '';
  final o = jsonEncode(origin);
  return '<!doctype html><html><head><meta charset="utf-8">'
      '<meta name="viewport" content="width=device-width,initial-scale=1">'
      '<style>html,body{margin:0;padding:0;height:100%;background:#000;overflow:hidden}'
      '#p,iframe{position:absolute;inset:0;width:100%;height:100%;border:0}</style></head><body><div id="p"></div>'
      '<script>var P=null;function send(s){try{SgMedia.postMessage(String(s))}catch(e){}}'
      'window.sgPause=function(){try{P&&P.pauseVideo()}catch(e){}};'
      'function onYouTubeIframeAPIReady(){P=new YT.Player("p",{host:"https://www.youtube-nocookie.com",videoId:"$safeId",'
      'playerVars:{rel:0,modestbranding:1,playsinline:1,iv_load_policy:3,origin:$o},'
      'events:{onStateChange:function(e){send(e.data)}}})}</script>'
      '<script src="https://www.youtube.com/iframe_api"></script></body></html>';
}

/// YouTube/Vimeo-г апп доторх WebView-д тоглуулах HTML (сайтын нэрээр — Referer нь surgalt.mn байна).
String embedPlayerHtml(MediaSource src, String origin) {
  final enc = Uri.encodeComponent(origin);
  final String iframe;
  switch (src) {
    case YouTubeSource(:final id):
      iframe = '<iframe src="https://www.youtube-nocookie.com/embed/$id?rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&origin=$enc" '
          'allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin"></iframe>';
    case VimeoSource(:final id):
      iframe = '<iframe src="https://player.vimeo.com/video/$id?title=0&byline=0&portrait=0&dnt=1" '
          'allow="autoplay; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin"></iframe>';
    case NetworkSource(:final uri):
      iframe = '<video src="${htmlEscape.convert(uri.toString())}" controls playsinline controlslist="nodownload"></video>';
  }
  return '<!doctype html><html><head><meta charset="utf-8">'
      '<meta name="viewport" content="width=device-width,initial-scale=1">'
      '<style>html,body{margin:0;padding:0;height:100%;background:#000;overflow:hidden}'
      'iframe,video{position:absolute;inset:0;width:100%;height:100%;border:0}</style></head>'
      '<body>$iframe</body></html>';
}
