import 'package:file_selector/file_selector.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_android/webview_flutter_android.dart';

import '../../core/api_client.dart';
import '../../core/config.dart';
import '../../core/session.dart';
import '../../nav.dart';
import '../../widgets/common.dart';
import 'web_session.dart';

/// Сайтын хуудсыг апп дотор, нэвтэрсэн сесстэй нээнэ (студи, шалгалт, самбар, төлбөр г.м native дэлгэцгүй хэсэг).
/// Гадаад холбоос системийн хөтчөөр, `/files/...` татах холбоос хөтчөөр нээгдэнэ; «буцах» нь эхлээд WebView-ийн
/// түүхээр явна.
class WebScreen extends StatefulWidget {
  const WebScreen({super.key, required this.path, this.title});
  final String path;
  final String? title;

  @override
  State<WebScreen> createState() => _WebScreenState();
}

class _WebScreenState extends State<WebScreen> {
  late final WebViewController _c;
  late final AppConfig _cfg;
  late final Session _session;
  late final String _target;
  int _progress = 0;
  String? _pageTitle;
  WebResourceError? _error;
  int _relogins = 0;

  @override
  void initState() {
    super.initState();
    _cfg = context.read<AppConfig>();
    _session = context.read<Session>();
    _target = _cfg.resolve(widget.path).toString();
    _c = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setNavigationDelegate(NavigationDelegate(
        onProgress: (p) {
          if (mounted) setState(() => _progress = p);
        },
        onPageStarted: (_) {
          if (mounted && _error != null) setState(() => _error = null);
        },
        onPageFinished: (_) async {
          final t = await _c.getTitle();
          if (mounted && t != null && t.isNotEmpty && !t.startsWith('http')) setState(() => _pageTitle = t);
        },
        onWebResourceError: (e) {
          if ((e.isForMainFrame ?? false) && mounted) setState(() => _error = e);
        },
        onNavigationRequest: _onNavigation,
      ))
      ..setOnJavaScriptAlertDialog((r) => _alert(r.message))
      ..setOnJavaScriptConfirmDialog((r) => _confirm(r.message))
      ..setOnJavaScriptTextInputDialog((r) => _prompt(r.message, r.defaultText));
    final p = _c.platform;
    if (p is AndroidWebViewController) {
      p.setOnShowFileSelector(_pickFiles);
      p.setMediaPlaybackRequiresUserGesture(false);
    }
    _load(_target);
  }

  void _load(String target) {
    final token = _session.token, user = _session.userJson;
    if (token != null && user != null) {
      _c.loadHtmlString(bootstrapHtml(token: token, user: user, target: target), baseUrl: '${_cfg.origin}/');
    } else {
      _c.loadRequest(Uri.parse(target));
    }
  }

  NavigationDecision _onNavigation(NavigationRequest r) {
    final u = Uri.tryParse(r.url);
    if (u == null || !r.isMainFrame) return NavigationDecision.navigate;
    if (u.scheme == 'about' || u.scheme == 'data' || u.scheme == 'blob') return NavigationDecision.navigate;
    if (u.scheme == 'http' || u.scheme == 'https') {
      if (_cfg.isOwnHost(u)) {
        // Татах файл (Content-Disposition: attachment) — WebView татдаггүй тул хөтчөөр.
        if (u.path.startsWith('/files/')) {
          openExternal(context, u);
          return NavigationDecision.prevent;
        }
        // Вэб сессээ алдсан (токен localStorage-аас арилсан): нэг удаа дахин суулгана, дахиад бол апп-аас гарна.
        if (u.path == '/login' && !u.fragment.contains('token=') && _session.isLoggedIn) {
          if (_relogins++ < 1) {
            final next = u.queryParameters['next'];
            _load(next != null && next.startsWith('/') && !next.startsWith('//') ? _cfg.resolve(next).toString() : _target);
          } else {
            _session.expire();
          }
          return NavigationDecision.prevent;
        }
        return NavigationDecision.navigate;
      }
      openExternal(context, u); // гадаад сайт — хөтчөөр
      return NavigationDecision.prevent;
    }
    // tel:, mailto:, банкны апп (QPay deeplink) г.м
    openExternal(context, u);
    return NavigationDecision.prevent;
  }

  Future<List<String>> _pickFiles(FileSelectorParams p) async {
    final accept = p.acceptTypes.map((t) => t.trim()).where((t) => t.isNotEmpty && t != '*/*').toList();
    final exts = [for (final t in accept) if (t.startsWith('.')) t.substring(1)];
    final mimes = [for (final t in accept) if (t.contains('/')) t];
    final groups = <XTypeGroup>[
      if (exts.isNotEmpty || mimes.isNotEmpty)
        XTypeGroup(label: 'Файл', extensions: exts.isEmpty ? null : exts, mimeTypes: mimes.isEmpty ? null : mimes),
    ];
    try {
      if (p.mode == FileSelectorMode.openMultiple) {
        final fs = await openFiles(acceptedTypeGroups: groups);
        return [for (final f in fs) Uri.file(f.path).toString()];
      }
      final f = await openFile(acceptedTypeGroups: groups);
      return f == null ? <String>[] : [Uri.file(f.path).toString()];
    } catch (_) {
      return <String>[];
    }
  }

  Future<void> _alert(String msg) async {
    if (!mounted) return;
    await showDialog<void>(
      context: context,
      builder: (c) => AlertDialog(
        content: Text(msg),
        actions: [TextButton(onPressed: () => Navigator.pop(c), child: const Text('Ойлголоо'))],
      ),
    );
  }

  Future<bool> _confirm(String msg) async {
    if (!mounted) return false;
    final ok = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        content: Text(msg),
        actions: [
          TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Болих')),
          FilledButton(onPressed: () => Navigator.pop(c, true), child: const Text('Тийм')),
        ],
      ),
    );
    return ok ?? false;
  }

  Future<String> _prompt(String msg, String? def) async {
    if (!mounted) return '';
    final ctl = TextEditingController(text: def ?? '');
    final v = await showDialog<String>(
      context: context,
      builder: (c) => AlertDialog(
        content: Column(mainAxisSize: MainAxisSize.min, children: [Text(msg), TextField(controller: ctl, autofocus: true)]),
        actions: [
          TextButton(onPressed: () => Navigator.pop(c), child: const Text('Болих')),
          FilledButton(onPressed: () => Navigator.pop(c, ctl.text), child: const Text('OK')),
        ],
      ),
    );
    ctl.dispose();
    return v ?? '';
  }

  Future<void> _back() async {
    if (await _c.canGoBack()) {
      await _c.goBack();
    } else if (mounted) {
      Navigator.of(context).pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    final title = widget.title ?? _pageTitle ?? 'surgalt.mn';
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _back();
      },
      child: Scaffold(
        appBar: AppBar(
          title: Text(title, maxLines: 1, overflow: TextOverflow.ellipsis),
          leading: IconButton(
            icon: const Icon(Icons.close),
            tooltip: 'Хаах',
            onPressed: () => Navigator.of(context).pop(),
          ),
          actions: [
            IconButton(tooltip: 'Буцах', icon: const Icon(Icons.arrow_back), onPressed: _back),
            IconButton(tooltip: 'Сэргээх', icon: const Icon(Icons.refresh), onPressed: () => _c.reload()),
          ],
          bottom: _progress < 100
              ? PreferredSize(
                  preferredSize: const Size.fromHeight(3),
                  child: LinearProgressIndicator(value: _progress / 100, minHeight: 3),
                )
              : null,
        ),
        body: _error != null
            ? ErrorView(
                error: ApiException(0, 'Хуудсыг ачаалж чадсангүй — интернэт холболтоо шалгаад дахин оролдоно уу.'),
                onRetry: () {
                  setState(() => _error = null);
                  _c.reload();
                },
              )
            : WebViewWidget(controller: _c),
      ),
    );
  }
}

