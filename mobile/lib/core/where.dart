/// Апп-ын дэлгэцийг вэбийн зам руу буулгана: сервер (POST /api/me/where) замаас «яг аль хэсэгт байгаа»
/// бичвэрийг өөрөө зохиож, зөвхөн тухайн суралцагчийн багшид харуулдаг (вэбийн app.js tellWhere-тэй адил).
class WhereReport {
  const WhereReport(this.path, {this.hash = '', this.act = ''});
  final String path;
  final String hash;
  final String act;

  @override
  bool operator ==(Object other) =>
      other is WhereReport && other.path == path && other.hash == hash && other.act == act;

  @override
  int get hashCode => Object.hash(path, hash, act);

  @override
  String toString() => 'WhereReport($path, $hash, $act)';
}

/// [loc] — GoRouter-ийн одоогийн байршил (ж: `/course/abc/lesson/x`, `/web?u=%2Flab`).
WhereReport whereOf(Uri loc) {
  final seg = loc.pathSegments;
  if (seg.isEmpty) return const WhereReport('/');
  switch (seg[0]) {
    case 'home':
      return const WhereReport('/');
    case 'search':
      return const WhereReport('/search');
    case 'notifications':
      return const WhereReport('/me', hash: '#notifications');
    case 'chats':
    case 'chat':
      return const WhereReport('/me', hash: '#chat');
    case 'scan':
      return const WhereReport('/search');
    case 'cards':
      return const WhereReport('/', act: 'cards');
    case 'course':
      if (seg.length < 2) return const WhereReport('/');
      // Хичээл үзэж буйг идэвхийн сесс тусад нь мэдэгддэг (хичээлийн нэртэй) — энд сургалтын хуудас гэж үлдээнэ.
      return WhereReport('/c/${seg[1]}', hash: seg.length > 2 && seg[2] == 'chat' ? '#chat=group' : '');
    case 'web':
      final u = Uri.tryParse(loc.queryParameters['u'] ?? '');
      if (u == null || !u.path.startsWith('/')) return const WhereReport('/');
      return WhereReport(u.path, hash: u.fragment.isEmpty ? '' : '#${u.fragment}');
    default: // /profile, /teacher/…
      return const WhereReport('/me');
  }
}
