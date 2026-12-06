import 'dart:async';

import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../api/surgalt_api.dart';
import '../../core/config.dart';
import '../../core/format.dart';
import '../../core/json.dart';
import '../../core/realtime.dart';
import '../../core/session.dart';
import '../../models/misc.dart';
import '../../widgets/common.dart';

/// Суралцагчийн яриа (home.chats) ба багшийн яриа (/api/me/conversations)-г нэгтгэж, сүүлийн мессежээр эрэмбэлнэ.
List<ChatSummary> mergeChats(List<ChatSummary> student, List<ChatSummary> teacher) {
  final byId = <String, ChatSummary>{};
  for (final c in teacher) {
    byId[c.id] = c;
  }
  for (final c in student) {
    byId.putIfAbsent(c.id, () => c);
  }
  final out = byId.values.toList()
    ..sort((a, b) => (b.lastMessageAt ?? DateTime(2000)).compareTo(a.lastMessageAt ?? DateTime(2000)));
  return out;
}

/// Аватарын буланд ногоон цэг: одоо онлайн.
class OnlineDot extends StatelessWidget {
  const OnlineDot({super.key, required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) => Stack(clipBehavior: Clip.none, children: [
        child,
        Positioned(
          right: -1,
          bottom: -1,
          child: Semantics(
            label: 'Онлайн',
            child: Container(
              width: 13,
              height: 13,
              decoration: BoxDecoration(
                color: const Color(0xFF22C55E),
                shape: BoxShape.circle,
                border: Border.all(color: Theme.of(context).colorScheme.surface, width: 2),
              ),
            ),
          ),
        ),
      ]);
}

String chatKindLabel(String kind) => switch (kind) {
      'group' => 'Сургалтын бүлэг',
      'team' => 'Баг',
      'dm' => 'Хувийн',
      _ => '',
    };

class ChatListScreen extends StatefulWidget {
  const ChatListScreen({super.key});
  @override
  State<ChatListScreen> createState() => _ChatListScreenState();
}

class _ChatListScreenState extends State<ChatListScreen> {
  final _key = GlobalKey<LoadViewState<List<ChatSummary>>>();
  StreamSubscription<Json>? _sub;
  final _presence = ValueNotifier<Presence>(Presence.empty);
  Timer? _presT;
  Timer? _presPush;
  Future<void> Function()? _pollPresence;
  bool _knowStudents = false;

  @override
  void initState() {
    super.initState();
    _sub = context.read<Realtime>().events.listen((e) {
      final t = e['type'];
      if (t == 'message' || t == '_reconnected') _key.currentState?.reload();
      // Сервер: жагсаалтын хэн нэгний төлөв өөрчлөгдлөө — шууд дахин уншина (олон дохиог 1 секундэд нэгтгэнэ).
      if (t == 'presence' && _pollPresence != null) {
        _presPush ??= Timer(const Duration(seconds: 1), () {
          _presPush = null;
          _pollPresence?.call();
        });
      }
    });
  }

  @override
  void dispose() {
    _sub?.cancel();
    _presT?.cancel();
    _presPush?.cancel();
    _presence.dispose();
    super.dispose();
  }

  Future<List<ChatSummary>> _load() async {
    final api = context.read<SurgaltApi>();
    final teacherF = api.myConversations().catchError((Object _) => <Conversation>[]); // багш биш / багц дууссан
    final home = await api.homeLite();
    final student = [
      for (final c in home.chats)
        ChatSummary(
          id: c.id,
          title: c.title.isNotEmpty ? c.title : (c.teacher?.name ?? 'Чат'),
          kind: c.kind,
          courseId: c.courseId,
          avatarUrl: c.teacher?.avatarUrl ?? '',
          lastMessage: c.lastMessage,
          lastMessageAt: c.lastMessageAt,
          asTeacher: false,
        ),
    ];
    final teacher = [
      for (final c in await teacherF)
        ChatSummary(
          id: c.id,
          title: c.visitorName.isNotEmpty ? c.visitorName : 'Чат',
          kind: c.kind,
          courseId: c.courseId,
          avatarUrl: '',
          lastMessage: c.lastMessage,
          lastMessageAt: c.lastMessageAt,
          asTeacher: true,
          peerId: c.kind.isEmpty || c.kind == 'dm' ? c.userId : '',
        ),
    ];
    _watchPresence(teacher.any((c) => c.peerId.isNotEmpty));
    return mergeChats(student, teacher);
  }

  /// Багш: суралцагчид онлайн эсэх, яг одоо юу хийж байгааг сервер өөрчлөгдөх бүрт WebSocket-оор мэдэгдэнэ
  /// (`presence` үйл явдал); 2 минут тутмын асуулга нь зөвхөн нөөц (вэбийн чатын самбартай адил).
  void _watchPresence(bool on) {
    _presT?.cancel();
    _presT = null;
    _pollPresence = null;
    if (!on || !mounted) return;
    final api = context.read<SurgaltApi>();
    Future<void> poll() async {
      try {
        if (!_knowStudents) {
          _knowStudents = true;
          await api.touchStudents().catchError((Object _) {}); // багц дууссан г.м — онлайн төлөв л үлдэнэ
        }
        final p = await api.presence();
        if (mounted) _presence.value = p;
      } catch (_) {} // төлөв заавал биш
    }

    _pollPresence = poll;
    poll();
    _presT = Timer.periodic(const Duration(minutes: 2), (_) => poll());
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Чат')),
      body: LoadView<List<ChatSummary>>(
        key: _key,
        load: _load,
        builder: (context, items, reload) => RefreshIndicator(
          onRefresh: reload,
          child: ContentWidth(
            child: items.isEmpty
                ? ListView(physics: const AlwaysScrollableScrollPhysics(), children: const [
                    EmptyView(
                      icon: Icons.chat_bubble_outline,
                      title: 'Чат алга',
                      subtitle: 'Багштайгаа сургалтын хуудаснаас чатлах, эсвэл сургалтын бүлэгт нэгдээрэй.',
                    ),
                  ])
                : ListView.separated(
                    physics: const AlwaysScrollableScrollPhysics(),
                    itemCount: items.length,
                    separatorBuilder: (_, _) => const Divider(height: 1, indent: 72),
                    itemBuilder: (context, i) {
                      final c = items[i];
                      final kind = chatKindLabel(c.kind);
                      final last = [if (kind.isNotEmpty) kind, if (c.lastMessage.isNotEmpty) c.lastMessage].join(' · ');
                      return ValueListenableBuilder<Presence>(
                        valueListenable: _presence,
                        builder: (context, p, _) {
                          final on = c.peerId.isNotEmpty && p.online.contains(c.peerId);
                          final doing = on ? (p.doing[c.peerId] ?? '') : '';
                          final avatar = c.kind == 'group' || c.kind == 'team'
                              ? CircleAvatar(child: Icon(c.kind == 'group' ? Icons.groups_outlined : Icons.group_work_outlined))
                              : Avatar(url: c.avatarUrl, name: c.title);
                          return ListTile(
                            leading: on ? OnlineDot(child: avatar) : avatar,
                            title: Text(c.title, maxLines: 1, overflow: TextOverflow.ellipsis),
                            // Онлайн суралцагч: яг одоо юу хийж байгаа (хичээл / хэсэг) нь сүүлийн мессежийн оронд.
                            subtitle: Text(
                              doing.isNotEmpty ? doing : (on && last.isEmpty ? 'Онлайн' : last),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: doing.isEmpty ? null : const TextStyle(color: Color(0xFF12885A), fontWeight: FontWeight.w600),
                            ),
                            trailing: Text(ago(c.lastMessageAt), style: Theme.of(context).textTheme.bodySmall),
                            onTap: () => context.push(Uri(path: '/chat/${c.id}', queryParameters: {'t': c.title}).toString()),
                          );
                        },
                      );
                    },
                  ),
          ),
        ),
      ),
    );
  }
}

/// Сургалтын бүлэг чат: POST /api/courses/{id}/chat (нээх/үүсгэх) → чат.
class CourseChatScreen extends StatefulWidget {
  const CourseChatScreen({super.key, required this.courseId});
  final String courseId;
  @override
  State<CourseChatScreen> createState() => _CourseChatScreenState();
}

class _CourseChatScreenState extends State<CourseChatScreen> {
  ChatThread? _t;
  Object? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _error = null);
    try {
      final t = await context.read<SurgaltApi>().courseChat(widget.courseId);
      if (mounted) setState(() => _t = t);
    } catch (e) {
      if (mounted) setState(() => _error = e);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = _t;
    if (t != null) {
      return ChatScreen(
        conversationId: t.conversation.id,
        title: t.conversation.visitorName.isNotEmpty ? t.conversation.visitorName : 'Сургалтын бүлэг',
        initial: t,
      );
    }
    return Scaffold(
      appBar: AppBar(title: const Text('Сургалтын бүлэг')),
      body: _error != null ? ErrorView(error: _error!, onRetry: _load) : const Center(child: CircularProgressIndicator()),
    );
  }
}

class ChatScreen extends StatefulWidget {
  const ChatScreen({super.key, required this.conversationId, this.title, this.initial});
  final String conversationId;
  final String? title;
  final ChatThread? initial;

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final _input = TextEditingController();
  final _scroll = ScrollController();
  List<ChatMessage> _msgs = [];
  Conversation? _conv;
  String _me = 'visitor';
  bool _loading = true;
  bool _older = false;
  bool _noMore = false;
  bool _sending = false;
  Object? _error;
  ChatMessage? _replyTo;
  StreamSubscription<Json>? _sub;
  String _lastRead = '';

  @override
  void initState() {
    super.initState();
    final init = widget.initial;
    if (init != null) {
      _apply(init);
      _loading = false;
      WidgetsBinding.instance.addPostFrameCallback((_) => _markRead());
    } else {
      _load();
    }
    _sub = context.read<Realtime>().events.listen(_onEvent);
    _scroll.addListener(() {
      // reverse:true — дээш гүйлгэхэд maxScrollExtent руу ойртоно.
      if (_scroll.position.pixels > _scroll.position.maxScrollExtent - 200) _loadOlder();
    });
  }

  @override
  void dispose() {
    _sub?.cancel();
    _input.dispose();
    _scroll.dispose();
    super.dispose();
  }

  void _apply(ChatThread t) {
    _conv = t.conversation;
    _me = t.me.isEmpty ? 'visitor' : t.me;
    _msgs = t.messages;
    _noMore = t.messages.length < 50;
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final t = await context.read<SurgaltApi>().messages(widget.conversationId);
      if (!mounted) return;
      setState(() => _apply(t));
      _markRead();
    } catch (e) {
      if (mounted) setState(() => _error = e);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _loadOlder() async {
    if (_older || _noMore || _msgs.isEmpty) return;
    setState(() => _older = true);
    try {
      final t = await context.read<SurgaltApi>().messages(widget.conversationId, before: _msgs.first.id);
      if (!mounted) return;
      final have = {for (final m in _msgs) m.id};
      setState(() {
        _msgs = [...t.messages.where((m) => !have.contains(m.id)), ..._msgs];
        _noMore = t.messages.length < 50;
      });
    } catch (_) {
      // дараа дахин оролдоно
    } finally {
      if (mounted) setState(() => _older = false);
    }
  }

  void _onEvent(Json e) {
    final type = asString(e['type']);
    if (type == 'message') {
      final m = ChatMessage.fromJson(asMap(e['message']));
      if (m.conversationId != widget.conversationId || _msgs.any((x) => x.id == m.id)) return;
      setState(() => _msgs = [..._msgs, m]);
      _markRead();
    } else if (type == '_reconnected') {
      _load();
    }
  }

  Future<void> _markRead() async {
    if (_msgs.isEmpty) return;
    final last = _msgs.last.id;
    if (last == _lastRead) return;
    _lastRead = last;
    try {
      await context.read<SurgaltApi>().markChatRead(widget.conversationId, last);
    } catch (_) {}
  }

  Future<void> _send() async {
    final text = _input.text.trim();
    if (text.isEmpty || _sending) return;
    if (text.runes.length > 2000) {
      showSnack(context, 'Мессеж 2000 тэмдэгтээс ихгүй байна', error: true);
      return;
    }
    setState(() => _sending = true);
    try {
      final m = await context.read<SurgaltApi>().sendMessage(widget.conversationId, text, replyTo: _replyTo?.id);
      if (!mounted) return;
      _input.clear();
      setState(() {
        _replyTo = null;
        if (!_msgs.any((x) => x.id == m.id)) _msgs = [..._msgs, m];
      });
      _lastRead = m.id;
    } catch (e) {
      if (mounted) showSnack(context, errorText(e), error: true);
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final session = context.watch<Session>();
    final uid = session.user?.id ?? session.tokenInfo?.uid ?? '';
    final kind = _conv?.kind ?? '';
    // visitor_name нь бүлэгт бүлгийн нэр, багшид харилцагчийн нэр; суралцагчийн хувийн ярианд өөрийнх нь нэр тул «Чат».
    final conv = _conv;
    final title = widget.title ??
        (conv != null && conv.visitorName.isNotEmpty && (conv.kind.isNotEmpty || _me == 'teacher') ? conv.visitorName : 'Чат');
    return Scaffold(
      appBar: AppBar(title: Text(title, maxLines: 1, overflow: TextOverflow.ellipsis)),
      body: SafeArea(
        top: false,
        child: ContentWidth(
          child: Column(children: [
            Expanded(child: _list(uid, kind)),
            if (_replyTo != null)
              Container(
                color: Theme.of(context).colorScheme.surfaceContainerHighest,
                padding: const EdgeInsets.fromLTRB(16, 6, 4, 6),
                child: Row(children: [
                  const Icon(Icons.reply, size: 18),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text('${_replyTo!.senderName}: ${_replyTo!.body}', maxLines: 1, overflow: TextOverflow.ellipsis),
                  ),
                  IconButton(tooltip: 'Болих', icon: const Icon(Icons.close), onPressed: () => setState(() => _replyTo = null)),
                ]),
              ),
            _composer(),
          ]),
        ),
      ),
    );
  }

  Widget _list(String uid, String kind) {
    if (_loading && _msgs.isEmpty) return const Center(child: CircularProgressIndicator());
    if (_error != null && _msgs.isEmpty) return ErrorView(error: _error!, onRetry: _load);
    if (_msgs.isEmpty) {
      return const EmptyView(icon: Icons.forum_outlined, title: 'Мессеж алга', subtitle: 'Эхний мессежээ бичээрэй.');
    }
    final cfg = context.read<AppConfig>();
    return ListView.builder(
      controller: _scroll,
      reverse: true,
      padding: const EdgeInsets.symmetric(vertical: 8),
      itemCount: _msgs.length + (_older ? 1 : 0),
      itemBuilder: (context, i) {
        if (i == _msgs.length) {
          return const Padding(padding: EdgeInsets.all(12), child: Center(child: CircularProgressIndicator()));
        }
        final m = _msgs[_msgs.length - 1 - i];
        final mine = m.isMine(myUid: uid, myRole: _me, convKind: kind);
        final showName = !mine && (kind == 'group' || kind == 'team');
        return _Bubble(
          m: m,
          mine: mine,
          showName: showName,
          imageUrl: m.attachmentUrl.isEmpty ? null : cfg.resolve(m.attachmentUrl).toString(),
          onReply: () => setState(() => _replyTo = m),
        );
      },
    );
  }

  Widget _composer() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(8, 6, 8, 8),
      child: Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
        Expanded(
          child: TextField(
            controller: _input,
            minLines: 1,
            maxLines: 5,
            textInputAction: TextInputAction.newline,
            decoration: const InputDecoration(hintText: 'Мессеж бичих…'),
          ),
        ),
        const SizedBox(width: 6),
        IconButton.filled(
          tooltip: 'Илгээх',
          onPressed: _sending ? null : _send,
          icon: _sending
              ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
              : const Icon(Icons.send),
        ),
      ]),
    );
  }
}

class _Bubble extends StatelessWidget {
  const _Bubble({required this.m, required this.mine, required this.showName, required this.onReply, this.imageUrl});
  final ChatMessage m;
  final bool mine;
  final bool showName;
  final String? imageUrl;
  final VoidCallback onReply;

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final bg = mine ? cs.primary : cs.surfaceContainerHighest;
    final fg = mine ? cs.onPrimary : cs.onSurface;
    final time = m.createdAt == null ? '' : fmtTime(m.createdAt!);
    return Semantics(
      label: '${mine ? 'Би' : (m.senderName.isEmpty ? 'Харилцагч' : m.senderName)}: ${m.deleted ? 'устгагдсан мессеж' : m.body}, $time',
      excludeSemantics: true,
      child: GestureDetector(
        onLongPress: m.deleted ? null : onReply,
        child: Align(
          alignment: mine ? Alignment.centerRight : Alignment.centerLeft,
          child: ConstrainedBox(
            constraints: BoxConstraints(maxWidth: MediaQuery.sizeOf(context).width * .78),
            child: Container(
              margin: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              decoration: BoxDecoration(
                color: bg,
                borderRadius: BorderRadius.only(
                  topLeft: const Radius.circular(16),
                  topRight: const Radius.circular(16),
                  bottomLeft: Radius.circular(mine ? 16 : 4),
                  bottomRight: Radius.circular(mine ? 4 : 16),
                ),
              ),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
                if (showName && m.senderName.isNotEmpty)
                  Text(m.senderName, style: TextStyle(color: fg.withValues(alpha: .8), fontSize: 12, fontWeight: FontWeight.w700)),
                if (m.replyBody.isNotEmpty)
                  Container(
                    margin: const EdgeInsets.only(bottom: 4, top: 2),
                    padding: const EdgeInsets.only(left: 8),
                    decoration: BoxDecoration(border: Border(left: BorderSide(color: fg.withValues(alpha: .5), width: 3))),
                    child: Text('${m.replyName}: ${m.replyBody}',
                        maxLines: 2, overflow: TextOverflow.ellipsis, style: TextStyle(color: fg.withValues(alpha: .8), fontSize: 13)),
                  ),
                if (imageUrl != null && !m.deleted)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 4),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(10),
                      child: Image.network(imageUrl!, fit: BoxFit.cover, errorBuilder: (_, _, _) => const Icon(Icons.broken_image_outlined)),
                    ),
                  ),
                Text(m.deleted ? 'Мессеж устгагдсан' : m.body,
                    style: TextStyle(color: fg, fontStyle: m.deleted ? FontStyle.italic : null)),
                const SizedBox(height: 2),
                Text('$time${m.edited ? ' · засварласан' : ''}', style: TextStyle(color: fg.withValues(alpha: .7), fontSize: 11)),
              ]),
            ),
          ),
        ),
      ),
    );
  }
}
