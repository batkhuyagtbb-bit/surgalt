import 'dart:async';

import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../api/surgalt_api.dart';
import '../../core/format.dart';
import '../../models/misc.dart';
import '../../theme.dart';
import '../../widgets/common.dart';

/// Сургалт хайх: /api/search?q=&tag=free|paid|cert|exam&page= (30-аар).
class SearchScreen extends StatefulWidget {
  const SearchScreen({super.key});
  @override
  State<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends State<SearchScreen> {
  final _q = TextEditingController();
  final _scroll = ScrollController();
  Timer? _debounce;
  String _tag = '';
  List<SearchHit> _items = [];
  int _page = 1, _pages = 1, _total = 0;
  bool _loading = false;
  Object? _error;
  int _gen = 0;

  static const _tags = [('', 'Бүгд'), ('free', 'Үнэгүй'), ('paid', 'Төлбөртэй'), ('cert', 'Сертификаттай'), ('exam', 'Шалгалттай')];

  @override
  void initState() {
    super.initState();
    _scroll.addListener(() {
      if (_scroll.position.pixels > _scroll.position.maxScrollExtent - 400) _more();
    });
    _search();
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _q.dispose();
    _scroll.dispose();
    super.dispose();
  }

  Future<void> _search() async {
    final gen = ++_gen;
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final r = await context.read<SurgaltApi>().search(q: _q.text, tag: _tag);
      if (!mounted || gen != _gen) return;
      setState(() {
        _items = r.items;
        _page = r.page;
        _pages = r.pages;
        _total = r.total;
      });
    } catch (e) {
      if (mounted && gen == _gen) setState(() => _error = e);
    } finally {
      if (mounted && gen == _gen) setState(() => _loading = false);
    }
  }

  Future<void> _more() async {
    if (_loading || _page >= _pages) return;
    final gen = _gen;
    setState(() => _loading = true);
    try {
      final r = await context.read<SurgaltApi>().search(q: _q.text, tag: _tag, page: _page + 1);
      if (!mounted || gen != _gen) return;
      setState(() {
        _items = [..._items, ...r.items];
        _page = r.page;
        _pages = r.pages;
      });
    } catch (e) {
      if (mounted) showSnack(context, errorText(e), error: true);
    } finally {
      if (mounted && gen == _gen) setState(() => _loading = false);
    }
  }

  void _onChanged(String _) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 400), _search);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Хайх')),
      body: ContentWidth(
        child: Column(children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
            child: TextField(
              controller: _q,
              onChanged: _onChanged,
              onSubmitted: (_) => _search(),
              textInputAction: TextInputAction.search,
              decoration: InputDecoration(
                hintText: 'Сургалт, багш, сэдэв…',
                prefixIcon: const Icon(Icons.search),
                suffixIcon: _q.text.isEmpty
                    ? null
                    : IconButton(
                        tooltip: 'Цэвэрлэх',
                        icon: const Icon(Icons.clear),
                        onPressed: () {
                          _q.clear();
                          _search();
                        },
                      ),
              ),
            ),
          ),
          SizedBox(
            height: 48,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 12),
              children: [
                for (final (k, label) in _tags)
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 4),
                    child: ChoiceChip(
                      label: Text(label),
                      selected: _tag == k,
                      onSelected: (_) {
                        setState(() => _tag = k);
                        _search();
                      },
                    ),
                  ),
              ],
            ),
          ),
          Expanded(child: _body()),
        ]),
      ),
    );
  }

  Widget _body() {
    if (_error != null && _items.isEmpty) return ErrorView(error: _error!, onRetry: _search);
    if (_loading && _items.isEmpty) return const Center(child: CircularProgressIndicator());
    if (_items.isEmpty) {
      return const EmptyView(icon: Icons.search_off, title: 'Илэрц олдсонгүй', subtitle: 'Өөр үгээр хайж үзээрэй.');
    }
    return RefreshIndicator(
      onRefresh: _search,
      child: ListView.builder(
        controller: _scroll,
        physics: const AlwaysScrollableScrollPhysics(),
        itemCount: _items.length + 1,
        itemBuilder: (context, i) {
          if (i == 0) {
            return Padding(
              padding: const EdgeInsets.fromLTRB(16, 4, 16, 4),
              child: Text('$_total сургалт', style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant)),
            );
          }
          final h = _items[i - 1];
          return _HitTile(h: h, last: i == _items.length && _loading);
        },
      ),
    );
  }
}

class _HitTile extends StatelessWidget {
  const _HitTile({required this.h, required this.last});
  final SearchHit h;
  final bool last;
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Column(children: [
      ListTile(
        leading: Avatar(url: h.teacher.avatarUrl, name: h.teacher.name),
        title: Text(h.title, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w600)),
        subtitle: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('${h.teacher.name} · ${h.lessons} хичээл${h.freeLessons > 0 ? ' · ${h.freeLessons} үнэгүй' : ''}',
              maxLines: 1, overflow: TextOverflow.ellipsis),
          if (h.match.isNotEmpty)
            Text('«${h.match}»', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(color: cs.primary)),
        ]),
        trailing: Tag(money(h.price), color: h.price == 0 ? Brand.success : cs.primary),
        onTap: () => context.push('/course/${h.courseId}'),
      ),
      if (last) const Padding(padding: EdgeInsets.all(12), child: CircularProgressIndicator()),
    ]);
  }
}
