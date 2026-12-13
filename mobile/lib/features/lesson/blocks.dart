import 'package:flutter_widget_from_html_core/flutter_widget_from_html_core.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/config.dart';
import '../../core/format.dart';
import '../../core/media.dart';
import '../../models/lesson.dart';
import '../../nav.dart';
import 'embed_view.dart';
import 'lesson_scope.dart';
import 'math_tex.dart';
import 'media_player.dart';
import 'mini_markdown.dart';
import 'quiz_view.dart';

/// Хичээлийн блокуудыг дарааллаар нь native-аар зурна. Native дэмжээгүй хэсэг (үүлэн үг, самбар, зурган
/// асуулт, баримт үзэгч) вэбийн хичээлийн хуудас руу (WebView) холбоно.
class BlockView extends StatelessWidget {
  const BlockView({super.key, required this.block});
  final Block block;

  @override
  Widget build(BuildContext context) {
    final b = block;
    final cfg = context.read<AppConfig>();
    switch (b.type) {
      case 'heading':
        return Semantics(
          header: true,
          child: Text(b.text, style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w800)),
        );
      case 'text':
        return RichTextView(html: b.html.isNotEmpty ? b.html : miniMarkdownToHtml(b.text));
      case 'image':
        return ImageBlockView(url: b.url, caption: b.text);
      case 'video':
        return _media(context, cfg, audio: false);
      case 'audio':
        return _media(context, cfg, audio: true);
      case 'file':
        return FileBlockView(block: b);
      case 'quiz':
        return b.quiz == null ? const SizedBox.shrink() : QuizView(block: b);
      case 'embed':
        final link = embedLink(b.text, cfg.host);
        if (link != null && link.video) {
          final src = parseMedia(link.src, cfg);
          if (src != null && src is! NetworkSource) return EmbedVideoView(source: src);
        }
        final html = link != null
            ? '<iframe src="${escapeHtml(link.src)}" style="width:100%;height:100%;border:0" allow="autoplay; fullscreen" allowfullscreen></iframe>'
            : b.text;
        return HtmlEmbedView(html: html, height: b.height);
      case 'lab': // виртуал 3D лаборатори апп-д байхгүй — вэб сайтаас (гадаад хөтчөөр) үзнэ
        final labPath = RegExp(r'^[a-z]{2,12}-\d{1,3}$').hasMatch(b.name) ? '/lab#${b.name}' : '/lab';
        return Card(
          child: ListTile(
            leading: const Icon(Icons.science_outlined),
            title: const Text('Виртуал 3D лаборатори'),
            subtitle: Text(
                '${b.text.isNotEmpty ? '${b.text}\n' : ''}Лабораторийг ${cfg.host} вэб сайтаас (компьютер, хөтчөөр) нээнэ.',
                maxLines: 4,
                overflow: TextOverflow.ellipsis),
            trailing: const Icon(Icons.open_in_browser),
            onTap: () => openExternal(context, cfg.resolve(labPath)),
          ),
        );
      case 'cloud':
      case 'board':
        return WebOnlyCard(
          icon: b.type == 'cloud' ? Icons.cloud_outlined : Icons.draw_outlined,
          title: b.type == 'cloud' ? 'Үүлэн үг' : 'Цагаан самбар',
          subtitle: b.text.isNotEmpty ? b.text : (b.type == 'board' ? 'Цагаан самбар — вэбээр нээж хамт ажиллана.' :'Интерактив хэсэг — вэбээр нээж оролцоно.'),
        );
      default:
        return const SizedBox.shrink();
    }
  }

  Widget _media(BuildContext context, AppConfig cfg, {required bool audio}) {
    final list = block.playlist;
    if (list.isEmpty) return const SizedBox.shrink();
    final first = parseMedia(list.first, cfg);
    if (first == null) return const SizedBox.shrink();
    if (first is! NetworkSource) return EmbedVideoView(source: first, caption: block.text);
    final uris = [
      for (final p in list)
        if (parseMedia(p, cfg) case NetworkSource(:final uri)) uri,
    ];
    final isAudio = audio || isAudioUrl(first.uri.path);
    return MediaPlayerView(playlist: uris, blockId: block.id, audioOnly: isAudio, caption: block.text, cues: block.cues);
  }
}

/// Сервер цэвэрлэсэн HTML (эсвэл mini-markdown-аас үүсгэсэн HTML)-ийг native-аар зурна. Холбоос: сайтынх бол
/// апп доторх дэлгэц/WebView, гадаад бол хөтөч. LaTeX томьёо (`span.rt-math`) — [RichHtmlFactory].
class RichTextView extends StatelessWidget {
  const RichTextView({super.key, required this.html});
  final String html;
  @override
  Widget build(BuildContext context) {
    final cfg = context.read<AppConfig>();
    final cs = Theme.of(context).colorScheme;
    return HtmlWidget(
      html,
      factoryBuilder: RichHtmlFactory.new,
      baseUrl: cfg.baseUri,
      textStyle: Theme.of(context).textTheme.bodyLarge?.copyWith(height: 1.5),
      customStylesBuilder: (e) {
        switch (e.localName) {
          case 'mark':
            return {'background-color': '#FFE58A', 'color': '#131B31'};
          case 'blockquote':
            return {'margin': '8px 0', 'padding-left': '12px', 'border-left': '3px solid #EAA02E'};
          case 'table':
            return {'border-collapse': 'collapse'};
          case 'td':
          case 'th':
            return {'border': '1px solid #cbd2e1', 'padding': '4px 6px'};
          case 'a':
            return {'color': '#${cs.primary.toARGB32().toRadixString(16).substring(2)}'};
        }
        return null;
      },
      onTapUrl: (url) {
        final u = Uri.tryParse(url);
        if (u == null) return true;
        if (u.hasScheme && !cfg.isOwnHost(u)) {
          openExternal(context, u);
          return true;
        }
        openLink(context, url);
        return true;
      },
      onErrorBuilder: (context, el, err) => const SizedBox.shrink(),
      onLoadingBuilder: (context, el, p) => const SizedBox(height: 24),
    );
  }
}

class ImageBlockView extends StatelessWidget {
  const ImageBlockView({super.key, required this.url, this.caption = ''});
  final String url;
  final String caption;
  @override
  Widget build(BuildContext context) {
    if (url.isEmpty) return const SizedBox.shrink();
    final src = context.read<AppConfig>().resolve(url).toString();
    final img = Image.network(
      src,
      fit: BoxFit.contain,
      semanticLabel: caption.isNotEmpty ? caption : 'Зураг',
      loadingBuilder: (c, child, p) => p == null ? child : const SizedBox(height: 160, child: Center(child: CircularProgressIndicator())),
      errorBuilder: (_, _, _) => Container(
        height: 120,
        alignment: Alignment.center,
        color: Theme.of(context).colorScheme.surfaceContainerHighest,
        child: const Icon(Icons.broken_image_outlined),
      ),
    );
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      GestureDetector(
        onTap: () => showDialog<void>(
          context: context,
          builder: (c) => Dialog.fullscreen(
            backgroundColor: Colors.black,
            child: Stack(children: [
              Positioned.fill(child: InteractiveViewer(maxScale: 5, child: Image.network(src, fit: BoxFit.contain))),
              Positioned(
                top: 8,
                right: 8,
                child: SafeArea(
                  child: IconButton.filledTonal(tooltip: 'Хаах', onPressed: () => Navigator.pop(c), icon: const Icon(Icons.close)),
                ),
              ),
            ]),
          ),
        ),
        child: ClipRRect(borderRadius: BorderRadius.circular(12), child: img),
      ),
      if (caption.isNotEmpty)
        Padding(
          padding: const EdgeInsets.only(top: 6),
          child: Text(caption, style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant, fontSize: 13)),
        ),
    ]);
  }
}

/// Файл/баримт: зураг бол шууд, татахыг зөвшөөрсөн бол хөтчөөр татна; хамгаалалттай баримтыг (PDF, PPT,
/// Word — тасалбартай) вэбийн хичээлийн хуудсанд үзнэ.
class FileBlockView extends StatelessWidget {
  const FileBlockView({super.key, required this.block});
  final Block block;
  @override
  Widget build(BuildContext context) {
    final b = block;
    if (b.url.isEmpty) return const SizedBox.shrink();
    if (isImageUrl(b.url)) return ImageBlockView(url: b.url, caption: b.text);
    final cfg = context.read<AppConfig>();
    final scope = LessonScope.maybeOf(context);
    final name = b.name.isNotEmpty ? b.name : (b.text.isNotEmpty ? b.text : 'Файл');
    final ext = extOf(b.name.isNotEmpty ? b.name : b.url).replaceFirst('.', '').toUpperCase();
    final canDownload = b.download && !isTicketUrl(b.url);
    final cs = Theme.of(context).colorScheme;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            CircleAvatar(backgroundColor: cs.primaryContainer, child: Icon(_icon(b.url), color: cs.onPrimaryContainer)),
            const SizedBox(width: 12),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(name, style: const TextStyle(fontWeight: FontWeight.w600), maxLines: 2, overflow: TextOverflow.ellipsis),
                Text([if (ext.isNotEmpty) ext, if (b.size > 0) fmtBytes(b.size)].join(' · '),
                    style: TextStyle(color: cs.onSurfaceVariant, fontSize: 12)),
              ]),
            ),
          ]),
          if (b.text.isNotEmpty && b.text != name) ...[const SizedBox(height: 6), Text(b.text)],
          const SizedBox(height: 10),
          Wrap(spacing: 8, runSpacing: 8, children: [
            if (scope != null && (isDocUrl(b.url) || isTicketUrl(b.url)))
              FilledButton.tonalIcon(
                onPressed: () => openWeb(context, scope.webPath, title: name),
                icon: const Icon(Icons.visibility_outlined),
                label: const Text('Үзэх'),
              ),
            if (canDownload)
              OutlinedButton.icon(
                onPressed: () => openExternal(context, cfg.resolve(b.url)),
                icon: const Icon(Icons.download_outlined),
                label: const Text('Файл татах'),
              ),
          ]),
        ]),
      ),
    );
  }

  IconData _icon(String url) {
    final e = extOf(url);
    if (e == '.pdf') return Icons.picture_as_pdf_outlined;
    if (e == '.ppt' || e == '.pptx' || e == '.odp') return Icons.slideshow_outlined;
    if (e == '.xls' || e == '.xlsx' || e == '.ods' || e == '.csv') return Icons.table_chart_outlined;
    if (e == '.zip') return Icons.folder_zip_outlined;
    return Icons.description_outlined;
  }
}

/// Native дэмжээгүй интерактив хэсэг → вэбийн хичээлийн хуудас.
class WebOnlyCard extends StatelessWidget {
  const WebOnlyCard({super.key, required this.icon, required this.title, required this.subtitle});
  final IconData icon;
  final String title;
  final String subtitle;
  @override
  Widget build(BuildContext context) {
    final scope = LessonScope.maybeOf(context);
    return Card(
      child: ListTile(
        leading: Icon(icon),
        title: Text(title),
        subtitle: Text(subtitle, maxLines: 3, overflow: TextOverflow.ellipsis),
        trailing: const Icon(Icons.open_in_new),
        onTap: scope == null ? null : () => openWeb(context, scope.webPath, title: title),
      ),
    );
  }
}
