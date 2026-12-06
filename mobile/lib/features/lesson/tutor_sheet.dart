import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../api/surgalt_api.dart';
import '../../widgets/common.dart';

/// AI туслах багш: хичээлийн агуулга дээр тулгуурлан суралцагчийн асуултад хариулна (вэбийн хичээлийн хуудастай адил).
/// Сервер тохируулаагүй (GET /api/tutor → enabled:false) бол товч гарахгүй. Яриа зөвхөн нээлттэй цонхонд хадгалагдана.
class TutorButton extends StatefulWidget {
  const TutorButton({super.key, required this.courseId, required this.lessonId});
  final String courseId;
  final String lessonId;

  @override
  State<TutorButton> createState() => _TutorButtonState();
}

class _TutorButtonState extends State<TutorButton> {
  static Future<bool>? _enabled; // апп ажиллах хугацаанд нэг л удаа асууна
  bool _on = false;

  @override
  void initState() {
    super.initState();
    final api = context.read<SurgaltApi>();
    _enabled ??= api.tutorEnabled().catchError((Object _) => false);
    _enabled!.then((v) {
      if (mounted && v) setState(() => _on = true);
    });
  }

  @override
  Widget build(BuildContext context) {
    if (!_on) return const SizedBox.shrink();
    return Align(
      alignment: Alignment.centerLeft,
      child: OutlinedButton.icon(
        icon: const Icon(Icons.smart_toy_outlined),
        label: const Text('AI туслах багшаас асуух'),
        onPressed: () => showModalBottomSheet<void>(
          context: context,
          isScrollControlled: true,
          useSafeArea: true,
          builder: (_) => _TutorChat(api: context.read<SurgaltApi>(), courseId: widget.courseId, lessonId: widget.lessonId),
        ),
      ),
    );
  }
}

class _TutorChat extends StatefulWidget {
  const _TutorChat({required this.api, required this.courseId, required this.lessonId});
  final SurgaltApi api;
  final String courseId;
  final String lessonId;

  @override
  State<_TutorChat> createState() => _TutorChatState();
}

class _TutorChatState extends State<_TutorChat> {
  final _input = TextEditingController();
  final _scroll = ScrollController();
  final List<Map<String, String>> _msgs = [];
  bool _busy = false;

  @override
  void dispose() {
    _input.dispose();
    _scroll.dispose();
    super.dispose();
  }

  void _toEnd() => WidgetsBinding.instance.addPostFrameCallback((_) {
        if (_scroll.hasClients) _scroll.jumpTo(_scroll.position.maxScrollExtent);
      });

  Future<void> _send() async {
    final q = _input.text.trim();
    if (q.isEmpty || _busy) return;
    setState(() {
      _msgs.add({'role': 'user', 'content': q});
      _busy = true;
      _input.clear();
    });
    _toEnd();
    try {
      // Сервер 12 хүртэл мессеж авна; сүүлийн 11-ийг (хэрэглэгчийн мессежээр эхэлж, төгсөхөөр) илгээнэ.
      final from = _msgs.length > 11 ? _msgs.length - 11 : 0;
      final reply = await widget.api.tutorAsk(widget.courseId, widget.lessonId, _msgs.sublist(from));
      if (!mounted) return;
      setState(() => _msgs.add({'role': 'assistant', 'content': reply}));
    } catch (e) {
      if (!mounted) return;
      setState(() => _msgs.removeLast());
      _input.text = q;
      showSnack(context, errorText(e), error: true);
    } finally {
      if (mounted) setState(() => _busy = false);
      _toEnd();
    }
  }

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    Widget bubble(String text, bool mine) => Align(
          alignment: mine ? Alignment.centerRight : Alignment.centerLeft,
          child: Container(
            margin: const EdgeInsets.symmetric(vertical: 4),
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
            constraints: BoxConstraints(maxWidth: MediaQuery.sizeOf(context).width * .82),
            decoration: BoxDecoration(
              color: mine ? cs.primary : cs.primary.withValues(alpha: .08),
              borderRadius: BorderRadius.circular(14),
            ),
            child: SelectableText(text, style: TextStyle(color: mine ? cs.onPrimary : null, height: 1.4)),
          ),
        );
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
      child: SizedBox(
        height: MediaQuery.sizeOf(context).height * .78,
        child: Column(children: [
          ListTile(
            leading: const Icon(Icons.smart_toy_outlined),
            title: const Text('AI туслах багш'),
            subtitle: const Text('AI алдаж болно — чухал зүйлийг багшаасаа лавлаарай.'),
            trailing: IconButton(tooltip: 'Хаах', icon: const Icon(Icons.close), onPressed: () => Navigator.of(context).pop()),
          ),
          const Divider(height: 1),
          Expanded(
            child: ListView(
              controller: _scroll,
              padding: const EdgeInsets.all(12),
              children: [
                bubble('Сайн уу! Энэ хичээлээс ойлгоогүй зүйлээ асуугаарай — тайлбарлаж, жишээ гаргаж, өөрийгөө шалгах асуулт асууж өгнө.', false),
                for (final m in _msgs) bubble(m['content'] ?? '', m['role'] == 'user'),
                if (_busy) bubble('Бодож байна…', false),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 4, 12, 12),
            child: Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
              Expanded(
                child: TextField(
                  controller: _input,
                  minLines: 1,
                  maxLines: 4,
                  maxLength: 2000,
                  decoration: const InputDecoration(hintText: 'Асуултаа бичнэ үү…', counterText: '', isDense: true),
                ),
              ),
              const SizedBox(width: 8),
              IconButton.filled(tooltip: 'Илгээх', icon: const Icon(Icons.send), onPressed: _busy ? null : _send),
            ]),
          ),
        ]),
      ),
    );
  }
}
