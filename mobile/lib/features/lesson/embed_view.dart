import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_android/webview_flutter_android.dart';

import '../../core/config.dart';
import '../../core/media.dart';
import '../../nav.dart';
import 'lesson_scope.dart';

/// YouTube / Vimeo-г апп доторх жижиг WebView-д тоглуулна (сайтын origin-оор — Referer surgalt.mn).
class EmbedVideoView extends StatefulWidget {
  const EmbedVideoView({super.key, required this.source, this.caption = ''});
  final MediaSource source;
  final String caption;
  @override
  State<EmbedVideoView> createState() => _EmbedVideoViewState();
}

class _EmbedVideoViewState extends State<EmbedVideoView> {
  WebViewController? _c;
  LessonMediaHub? _hub;

  void _start() {
    final cfg = context.read<AppConfig>();
    final c = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setBackgroundColor(Colors.black)
      ..setNavigationDelegate(NavigationDelegate(onNavigationRequest: (r) {
        final u = Uri.tryParse(r.url);
        // Тоглуулагч доторх «YouTube-д үзэх» г.м гадагш гарах холбоос → хөтчөөр.
        if (r.isMainFrame && u != null && (u.scheme == 'http' || u.scheme == 'https') && !cfg.isOwnHost(u)) {
          openExternal(context, u);
          return NavigationDecision.prevent;
        }
        return NavigationDecision.navigate;
      }));
    final p = c.platform;
    if (p is AndroidWebViewController) {
      p.setMediaPlaybackRequiresUserGesture(false);
    }
    _hub = LessonScope.maybeOf(context)?.media;
    final src = widget.source;
    if (src is YouTubeSource) {
      // IFrame API-аас тоглож буй төлвийг авна (тоглож байхад хөдөлгөөнгүй байсан ч идэвхтэйд тооцогдоно).
      c.addJavaScriptChannel('SgMedia', onMessageReceived: (m) => _hub?.setPlaying(this, m.message == '1'));
      c.loadHtmlString(youtubeApiHtml(src.id, cfg.origin), baseUrl: '${cfg.origin}/');
      _hub?.register(this, () => _c?.runJavaScript('window.sgPause&&window.sgPause()'));
    } else {
      // Vimeo: төлөв мэдэгдэхгүй — идэвхтэйд тооцохгүй (хэрэглэгчийн үйлдлээр л).
      c.loadHtmlString(embedPlayerHtml(src, cfg.origin), baseUrl: '${cfg.origin}/');
    }
    setState(() => _c = c);
  }

  @override
  void dispose() {
    _hub?.unregister(this);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final yt = widget.source is YouTubeSource ? (widget.source as YouTubeSource).id : null;
    final c = _c;
    return Semantics(
      label: 'Видео${widget.caption.isNotEmpty ? ': ${widget.caption}' : ''}',
      container: true,
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        ClipRRect(
          borderRadius: BorderRadius.circular(12),
          child: AspectRatio(
            aspectRatio: 16 / 9,
            child: c != null
                ? WebViewWidget(controller: c)
                : InkWell(
                    onTap: _start,
                    child: Stack(fit: StackFit.expand, children: [
                      const ColoredBox(color: Colors.black),
                      if (yt != null)
                        Image.network('https://i.ytimg.com/vi/$yt/hqdefault.jpg',
                            fit: BoxFit.cover, errorBuilder: (_, _, _) => const SizedBox.shrink()),
                      const Center(
                        child: CircleAvatar(
                          radius: 30,
                          backgroundColor: Colors.black54,
                          child: Icon(Icons.play_arrow, color: Colors.white, size: 40, semanticLabel: 'Видео тоглуулах'),
                        ),
                      ),
                    ]),
                  ),
          ),
        ),
        if (widget.caption.isNotEmpty)
          Padding(
            padding: const EdgeInsets.only(top: 6),
            child: Text(widget.caption, style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant, fontSize: 13)),
          ),
      ]),
    );
  }
}

/// Embed хэсгийн холбоосыг (зөвхөн https URL буулгасан) хичээлд шууд ажиллах хэлбэрт хувиргана (app.js embedLink).
/// YouTube/Vimeo бол видео; Google Forms/Docs/Drive, Canva-г embed хаяг руу. Өөрийн сайтын хаягийг зөвшөөрөхгүй.
({bool video, String src})? embedLink(String text, String ownHost) {
  final t = text.trim();
  if (!RegExp(r'''^https://[^\s<>"']+$''', caseSensitive: false).hasMatch(t)) return null;
  final u = Uri.tryParse(t);
  if (u == null) return null;
  if (u.host == ownHost || u.host.endsWith('.$ownHost')) return null;
  final host = u.host.replaceFirst(RegExp(r'^www\.'), '');
  final p = u.path;
  if (RegExp(r'(^|\.)youtube\.com$|^youtu\.be$|(^|\.)vimeo\.com$').hasMatch(host)) return (video: true, src: t);
  RegExpMatch? m;
  if (host == 'docs.google.com' && (m = RegExp(r'^/forms/d/(e/)?([\w-]+)').firstMatch(p)) != null) {
    return (video: false, src: 'https://docs.google.com/forms/d/${m!.group(1) ?? ''}${m.group(2)}/viewform?embedded=true');
  }
  if (host == 'docs.google.com' && (m = RegExp(r'^/(document|spreadsheets|presentation)/d/([\w-]+)').firstMatch(p)) != null) {
    final kind = m!.group(1)!;
    return (video: false, src: 'https://docs.google.com/$kind/d/${m.group(2)}/${kind == 'presentation' ? 'embed' : 'preview'}');
  }
  if (host == 'drive.google.com' && (m = RegExp(r'^/file/d/([\w-]+)').firstMatch(p)) != null) {
    return (video: false, src: 'https://drive.google.com/file/d/${m!.group(1)}/preview');
  }
  if (host == 'canva.com' && RegExp(r'^/design/[\w-]+').hasMatch(p) && !u.queryParameters.containsKey('embed')) {
    return (video: false, src: '$t${u.hasQuery ? '&' : '?'}embed');
  }
  return (video: false, src: t);
}

/// Багшийн HTML embed-ийг (Google Forms, iframe, интерактив) тусгаарласан WebView-д харуулна.
/// Аюулгүй байдал: сайтын origin БИШ (about:blank, opaque) дээр ачаалдаг тул багшийн скрипт апп-ын
/// сесс (sg_token)-д хүрэхгүй; үндсэн цонхны шилжилтийг хааж, гадаад холбоосыг хөтчөөр нээнэ.
class HtmlEmbedView extends StatefulWidget {
  const HtmlEmbedView({super.key, required this.html, this.height = 0});
  final String html;
  final int height;
  @override
  State<HtmlEmbedView> createState() => _HtmlEmbedViewState();
}

class _HtmlEmbedViewState extends State<HtmlEmbedView> {
  late final WebViewController _c;
  bool _loaded = false;

  static String embedDoc(String html) =>
      '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
      '<style>html,body{margin:0;padding:0;height:100%;font-family:system-ui,sans-serif}html{overflow:auto}body{display:flow-root}'
      'iframe,video,img{max-width:100%}iframe[height]{width:100%;border:0;display:block}'
      'body>iframe:only-child:not([height]){width:100%;height:100%;border:0;display:block}</style></head><body>$html</body></html>';

  @override
  void initState() {
    super.initState();
    _c = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setNavigationDelegate(NavigationDelegate(
        onPageFinished: (_) => _loaded = true,
        onNavigationRequest: (r) {
          if (!r.isMainFrame) return NavigationDecision.navigate;
          final u = Uri.tryParse(r.url);
          if (!_loaded || u == null || u.scheme == 'about' || u.scheme == 'data') return NavigationDecision.navigate;
          if (u.scheme == 'http' || u.scheme == 'https') openExternal(context, u);
          return NavigationDecision.prevent;
        },
      ))
      ..loadHtmlString(embedDoc(widget.html));
  }

  @override
  Widget build(BuildContext context) {
    final h = widget.height > 0 ? widget.height.toDouble().clamp(120.0, 1600.0) : 420.0;
    return ClipRRect(
      borderRadius: BorderRadius.circular(12),
      child: SizedBox(height: h, child: WebViewWidget(controller: _c)),
    );
  }
}
