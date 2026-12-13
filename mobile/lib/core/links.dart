import 'config.dart';

/// Сайтын холбоосыг (мэдэгдлийн `link`, хичээл доторх холбоос, давтах `url`) апп-ын дэлгэц рүү хөрвүүлсэн үр дүн.
sealed class AppLink {
  const AppLink();
}

/// Апп доторх native дэлгэц (go_router-ийн зам).
class RouteLink extends AppLink {
  const RouteLink(this.location);
  final String location;
  @override
  String toString() => 'RouteLink($location)';
}

/// Native дэлгэцгүй — сайтын хуудсыг апп доторх WebView-д нээнэ.
class WebLink extends AppLink {
  const WebLink(this.path);
  final String path;
  @override
  String toString() => 'WebLink($path)';
}

/// Гадаад сайт — системийн хөтчөөр.
class ExternalLink extends AppLink {
  const ExternalLink(this.uri);
  final Uri uri;
  @override
  String toString() => 'ExternalLink($uri)';
}

/// Хуудас биш, мэдэгдэл дээрх товчны үйлдэл: `unblock:<uid>:<lid>`, `grant:<uid>:<course>:<lesson>`.
class ActionLink extends AppLink {
  const ActionLink(this.kind, this.args);
  final String kind;
  final List<String> args;
  @override
  String toString() => 'ActionLink($kind, $args)';
}

class NoLink extends AppLink {
  const NoLink();
}

/// "#l=abc&chat=group" → {l: abc, chat: group}; "#unlock" → {unlock: ""}.
Map<String, String> parseHashParams(String fragment) {
  final out = <String, String>{};
  var f = fragment;
  if (f.startsWith('#')) f = f.substring(1);
  for (final part in f.split('&')) {
    if (part.isEmpty) continue;
    final i = part.indexOf('=');
    final k = i < 0 ? part : part.substring(0, i);
    final v = i < 0 ? '' : part.substring(i + 1);
    out[Uri.decodeComponent(k)] = Uri.decodeComponent(v);
  }
  return out;
}

final _idRe = RegExp(r'^[A-Za-z0-9_-]{1,64}$');

AppLink mapLink(String? raw, AppConfig config) {
  final link = (raw ?? '').trim();
  if (link.isEmpty) return const NoLink();
  final act = RegExp(r'^(unblock|grant):(.*)$').firstMatch(link);
  if (act != null) return ActionLink(act.group(1)!, act.group(2)!.split(':'));

  Uri u;
  try {
    u = Uri.parse(link);
  } catch (_) {
    return const NoLink();
  }
  if (u.hasScheme) {
    if (u.scheme != 'http' && u.scheme != 'https') return ExternalLink(u);
    if (!config.isOwnHost(u)) return ExternalLink(u);
  }
  final path = u.path.isEmpty ? '/' : u.path;
  final hash = parseHashParams(u.fragment);
  final segs = path.split('/').where((s) => s.isNotEmpty).toList();
  final rel = u.hasQuery ? '$path?${u.query}${u.hasFragment ? '#${u.fragment}' : ''}' : '$path${u.hasFragment ? '#${u.fragment}' : ''}';

  // #chat=<яриа> (/me, /studio, /t/<нэр> эсвэл хуудасгүй) → тухайн чат.
  final chat = hash['chat'];
  if (chat != null && chat.isNotEmpty && chat != 'group' && _idRe.hasMatch(chat)) {
    if (segs.isEmpty || segs.first == 'me' || segs.first == 'studio' || segs.first == 't') {
      return RouteLink('/chat/${Uri.encodeComponent(chat)}');
    }
  }

  // Виртуал лаборатори апп-д байхгүй — вэб сайтаас (гадаад хөтчөөр) нээнэ.
  if (segs.isNotEmpty && segs.first == 'lab') return ExternalLink(config.resolve(rel));

  if (segs.length == 2 && segs[0] == 'c' && _idRe.hasMatch(segs[1])) {
    final cid = Uri.encodeComponent(segs[1]);
    final lid = hash['l'];
    if (lid != null && _idRe.hasMatch(lid)) return RouteLink('/course/$cid/lesson/${Uri.encodeComponent(lid)}');
    if (chat == 'group') return RouteLink('/course/$cid/chat');
    if (chat != null && chat.isNotEmpty && _idRe.hasMatch(chat)) return RouteLink('/chat/${Uri.encodeComponent(chat)}');
    if (hash.isEmpty || hash.containsKey('unlock') || hash.containsKey('join')) return RouteLink('/course/$cid');
    return WebLink(rel); // #meet=, #share г.м — вэбийн цонх
  }

  if (segs.isEmpty) {
    if (hash.containsKey('cards')) return const RouteLink('/cards');
    if (hash.isEmpty || hash.containsKey('my-live')) return const RouteLink('/home');
    return WebLink(rel);
  }
  return WebLink(rel);
}
