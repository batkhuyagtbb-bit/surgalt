import 'dart:async';
import 'dart:math';

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:video_player/video_player.dart';

import '../../api/surgalt_api.dart';
import '../../core/format.dart';
import '../../models/lesson.dart';
import '../../nav.dart';
import '../../widgets/common.dart';
import 'lesson_scope.dart';
import 'quiz_view.dart';

/// Хичээлийн видео/аудио тоглуулагч (video_player = Android ExoPlayer, iOS AVPlayer).
///  * 6 минутын MP4 (H.264) хэсгүүдийг (`parts`) дараалан тасралтгүй тоглуулна; явц, гүйлгэх хориг нийт хугацаагаар.
///  * Бүрэн үзэхээс өмнө үзээгүй хэсэг рүү урагш гүйлгэхгүй (вэбтэй ижил); бүрэн үзмэгц `watched` илгээнэ.
///  * 10 секундын хэсэг бүрийг хэдэн удаа үзсэнийг 20 сек тутам `progress`-оор илгээнэ.
///  * Тасалбартай (/api/media/...) холбоосыг яг хэвээр нь тоглуулна — татаж хадгалахгүй.
class MediaPlayerView extends StatefulWidget {
  const MediaPlayerView({super.key, required this.playlist, required this.blockId, this.audioOnly = false, this.caption = '', this.cues = const []});

  /// Видеон доторх асуултууд: заасан секундэд зогсож асууна (өмнө нь хариулсан бол алгасна).
  final List<Cue> cues;
  final List<Uri> playlist;
  final String blockId;
  final bool audioOnly;
  final String caption;

  @override
  State<MediaPlayerView> createState() => _MediaPlayerViewState();
}

class _MediaPlayerViewState extends State<MediaPlayerView> {
  static const _seg = 360; // нэг хэсэг 6 минут
  static const _bucket = 10;

  VideoPlayerController? _c;
  int _idx = 0;
  int _unlockedPart = 0;
  double _maxPart = 0;
  double _maxGlobal = 0;
  bool _free = false;
  bool _starting = false;
  bool _endedHandled = false;
  bool _wasPlaying = false;
  Object? _error;
  final Map<int, int> _buckets = {};
  int _lastBucket = -1;
  Timer? _flushTimer;
  LessonScope? _scope;
  BuildContext? _fsCtx; // бүтэн дэлгэцийн route (хэсэг солигдоход эхлээд хаана)
  late final LessonMediaHub _hub;
  late SurgaltApi _api;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final s = LessonScope.maybeOf(context);
    if (_scope == null && s != null) {
      _scope = s;
      _hub = s.media;
      _hub.register(this, _pause);
      _free = s.owner || (s.quizProgress['watch_${widget.blockId}'] ?? false);
    }
    _api = context.read<SurgaltApi>();
  }

  @override
  void dispose() {
    _flushTimer?.cancel();
    _flush();
    if (_scope != null) _hub.unregister(this);
    _c?.removeListener(_onTick);
    _c?.dispose();
    super.dispose();
  }

  void _pause() => _c?.pause();

  // Видеон доторх асуулт: видеог зогсоож (бүтэн дэлгэцээс гаргаж) асуултыг цонхонд харуулна; хариулсны дараа үргэлжилнэ.
  bool _cueOpen = false;
  final Set<String> _cueDone = {};

  Future<void> _askCue(Cue cue) async {
    final s = _scope;
    if (s == null || _cueOpen) return;
    _cueOpen = true;
    _pause();
    final fs = _fsCtx;
    if (fs != null && fs.mounted) Navigator.of(fs).pop();
    _fsCtx = null;
    await Future<void>.delayed(Duration.zero);
    if (!mounted) return;
    var answered = false;
    await showDialog<void>(
      context: context,
      barrierDismissible: false,
      builder: (dctx) => StatefulBuilder(
        builder: (dctx, setD) => AlertDialog(
          title: const Text('⏸ Видеоны асуулт'),
          contentPadding: const EdgeInsets.fromLTRB(12, 12, 12, 0),
          content: SizedBox(
            width: 520,
            child: SingleChildScrollView(
              child: LessonScope(
                courseId: s.courseId,
                lessonId: s.lessonId,
                owner: s.owner,
                quizProgress: const {},
                media: s.media,
                onQuizResult: s.onQuizResult,
                child: QuizView(block: Block.forQuiz(cue.id, cue.quiz), onDone: () => setD(() => answered = true)),
              ),
            ),
          ),
          actions: [
            FilledButton.icon(
              onPressed: answered ? () => Navigator.of(dctx).pop() : null,
              icon: const Icon(Icons.play_arrow),
              label: const Text('Видеог үргэлжлүүлэх'),
            ),
          ],
        ),
      ),
    );
    _cueDone.add(cue.id);
    _cueOpen = false;
    if (mounted) _c?.play();
  }

  Future<void> _load(int i, {bool autoplay = true}) async {
    if (i < 0 || i >= widget.playlist.length) return;
    setState(() {
      _starting = true;
      _error = null;
    });
    final fs = _fsCtx;
    if (fs != null && fs.mounted) Navigator.of(fs).pop();
    _fsCtx = null;
    final old = _c;
    old?.removeListener(_onTick);
    _c = null;
    await old?.dispose();
    final c = VideoPlayerController.networkUrl(widget.playlist[i]);
    try {
      await c.initialize();
    } catch (e) {
      await c.dispose();
      if (mounted) {
        setState(() {
          _starting = false;
          _error = e;
        });
      }
      return;
    }
    if (!mounted) {
      await c.dispose();
      return;
    }
    _idx = i;
    _maxPart = 0;
    _endedHandled = false;
    c.addListener(_onTick);
    setState(() {
      _c = c;
      _starting = false;
    });
    _flushTimer ??= Timer.periodic(const Duration(seconds: 20), (_) => _flush());
    if (autoplay) await c.play();
  }

  void _onTick() {
    final c = _c;
    if (c == null || !mounted) return;
    final v = c.value;
    if (v.hasError) {
      setState(() => _error = v.errorDescription ?? 'error');
      return;
    }
    final pos = v.position.inMilliseconds / 1000;
    if (pos > _maxPart && pos - _maxPart < 3) _maxPart = pos;
    final g = _idx * _seg + pos;
    if (g > _maxGlobal && g - _maxGlobal < 3) _maxGlobal = g;
    final b = g ~/ _bucket;
    if (b != _lastBucket && v.isPlaying && !_ownerMode) {
      _lastBucket = b;
      _buckets[b] = (_buckets[b] ?? 0) + 1;
    }
    if (_scope != null) _hub.setPlaying(this, v.isPlaying);
    if (widget.cues.isNotEmpty && !_cueOpen && v.isPlaying && g > 0) {
      final s = _scope;
      for (final cue in widget.cues) {
        if (_cueDone.contains(cue.id) || (s != null && s.quizProgress[cue.id] != null)) continue;
        if (g >= cue.at) {
          _askCue(cue);
          break;
        }
      }
    }
    if (v.isPlaying != _wasPlaying) _wasPlaying = v.isPlaying;
    final dur = v.duration;
    if (!_endedHandled && dur > Duration.zero && v.position >= dur - const Duration(milliseconds: 300) && !v.isPlaying) {
      _endedHandled = true;
      _onEnded();
    }
    setState(() {});
  }

  bool get _ownerMode => _scope?.owner ?? false;

  Future<void> _onEnded() async {
    if (_idx < widget.playlist.length - 1) {
      _unlockedPart = max(_unlockedPart, _idx + 1);
      await _load(_idx + 1);
      return;
    }
    if (!_free) {
      _free = true;
      final s = _scope;
      if (s != null && !s.owner) {
        try {
          await _api.watched(s.courseId, s.lessonId, widget.blockId);
          if (mounted) showSnack(context, '✓ ${widget.audioOnly ? 'Бичлэгийг' : 'Видеог'} бүрэн үзлээ — одоо гүйлгэж болно');
        } catch (_) {}
      }
    }
    _flush();
    if (mounted) setState(() {});
  }

  void _flush() {
    final s = _scope;
    if (s == null || s.owner || _buckets.isEmpty) return;
    final copy = Map<int, int>.of(_buckets);
    _buckets.clear();
    _api.progress(s.courseId, s.lessonId, widget.blockId, _maxGlobal.round(), copy).catchError((Object _) {});
  }

  void _note() => showSnack(context, 'Үзээгүй хэсэг рүү гүйлгэх боломжгүй — үзсэн хэсэгтээ буцаж болно. Бүрэн үзсэний дараа чөлөөтэй гүйлгэнэ.');

  Future<void> _seek(double sec) async {
    final c = _c;
    if (c == null) return;
    var t = sec;
    if (!_free && _idx >= _unlockedPart && t > _maxPart + 1) {
      _note();
      t = _maxPart;
    }
    await c.seekTo(Duration(milliseconds: (t * 1000).round()));
  }

  Future<void> _goPart(int i) async {
    if (!_free && i > _unlockedPart) {
      _note();
      return;
    }
    await _load(i);
  }

  Future<void> _toggle() async {
    final c = _c;
    if (c == null) {
      await _load(_idx);
      return;
    }
    if (c.value.isPlaying) {
      await c.pause();
    } else {
      if (c.value.position >= c.value.duration && c.value.duration > Duration.zero) await c.seekTo(Duration.zero);
      await c.play();
    }
  }

  Future<void> _fullscreen() async {
    final c = _c;
    if (c == null) return;
    await SystemChrome.setEnabledSystemUIMode(SystemUiMode.immersiveSticky);
    await SystemChrome.setPreferredOrientations([DeviceOrientation.landscapeLeft, DeviceOrientation.landscapeRight]);
    if (!mounted) return;
    await Navigator.of(context, rootNavigator: true).push(MaterialPageRoute<void>(
      fullscreenDialog: true,
      settings: const RouteSettings(name: 'lesson:fullscreen'), // хичээлийн нэг хэсэг — идэвх тоологдсоор
      builder: (ctx) {
        _fsCtx = ctx;
        return _FullscreenVideo(controller: c, controls: (ctx) => _controls(ctx, dark: true, inFullscreen: true));
      },
    ));
    _fsCtx = null;
    await SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);
    await SystemChrome.setPreferredOrientations(DeviceOrientation.values);
  }

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final kind = widget.audioOnly ? 'Аудио' : 'Видео';
    Widget body;
    if (_error != null) {
      body = _ErrorBox(
        audio: widget.audioOnly,
        onRetry: () => _load(_idx, autoplay: false),
        webPath: _scope?.webPath,
      );
    } else if (widget.audioOnly) {
      body = Card(child: Padding(padding: const EdgeInsets.all(8), child: _controls(context)));
    } else {
      final c = _c;
      body = ClipRRect(
        borderRadius: BorderRadius.circular(12),
        child: Container(
          color: Colors.black,
          child: c == null
              ? AspectRatio(
                  aspectRatio: 16 / 9,
                  child: Center(
                    child: _starting
                        ? const CircularProgressIndicator(color: Colors.white)
                        : IconButton.filled(
                            iconSize: 40,
                            tooltip: '$kind тоглуулах',
                            onPressed: () => _load(_idx),
                            icon: const Icon(Icons.play_arrow),
                          ),
                  ),
                )
              : Column(mainAxisSize: MainAxisSize.min, children: [
                  AspectRatio(
                    aspectRatio: c.value.aspectRatio > 0 ? c.value.aspectRatio : 16 / 9,
                    child: GestureDetector(onTap: _toggle, child: VideoPlayer(c)),
                  ),
                  _controls(context, dark: true),
                ]),
        ),
      );
    }
    return Semantics(
      label: widget.caption.isNotEmpty ? '$kind: ${widget.caption}' : kind,
      container: true,
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        body,
        if (widget.caption.isNotEmpty)
          Padding(
            padding: const EdgeInsets.only(top: 6),
            child: Text(widget.caption, style: TextStyle(color: cs.onSurfaceVariant, fontSize: 13)),
          ),
      ]),
    );
  }

  Widget _controls(BuildContext context, {bool dark = false, bool inFullscreen = false}) {
    final c = _c;
    final fg = dark ? Colors.white : Theme.of(context).colorScheme.onSurface;
    final v = c?.value;
    final pos = v?.position ?? Duration.zero;
    final dur = v?.duration ?? Duration.zero;
    final parts = widget.playlist.length;
    final totalSec = parts > 1 ? _seg * (parts - 1) + (_idx == parts - 1 ? dur.inSeconds : _seg) : dur.inSeconds;
    final globalPos = Duration(seconds: _idx * _seg) + pos;
    final playing = v?.isPlaying ?? false;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 4),
      child: Column(mainAxisSize: MainAxisSize.min, children: [
        Row(children: [
          IconButton(
            color: fg,
            tooltip: playing ? 'Зогсоох' : 'Тоглуулах',
            onPressed: _starting ? null : _toggle,
            icon: _starting
                ? SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2, color: fg))
                : Icon(playing ? Icons.pause : Icons.play_arrow),
          ),
          Expanded(
            child: SliderTheme(
              data: SliderTheme.of(context).copyWith(trackHeight: 3),
              child: Slider(
                value: min(pos.inMilliseconds / 1000, max(dur.inMilliseconds / 1000, 0.001)),
                max: max(dur.inMilliseconds / 1000, 0.001),
                onChanged: c == null ? null : (x) => _seek(x),
                semanticFormatterCallback: (x) => fmtClock(Duration(seconds: x.round())),
              ),
            ),
          ),
          Text('${fmtClock(globalPos)} / ${fmtClock(Duration(seconds: totalSec))}', style: TextStyle(color: fg, fontSize: 12)),
          if (!widget.audioOnly)
            IconButton(
              color: fg,
              tooltip: inFullscreen ? 'Бүтэн дэлгэцээс гарах' : 'Бүтэн дэлгэц',
              onPressed: c == null ? null : (inFullscreen ? () => Navigator.of(context).pop() : _fullscreen),
              icon: Icon(inFullscreen ? Icons.fullscreen_exit : Icons.fullscreen),
            ),
        ]),
        if (parts > 1)
          SizedBox(
            height: 40,
            child: ListView.builder(
              scrollDirection: Axis.horizontal,
              itemCount: parts,
              itemBuilder: (context, i) => Padding(
                padding: const EdgeInsets.symmetric(horizontal: 3, vertical: 4),
                child: ChoiceChip(
                  label: Text('${i + 1}-р хэсэг'),
                  selected: i == _idx,
                  onSelected: (!_free && i > _unlockedPart) ? null : (_) => _goPart(i),
                ),
              ),
            ),
          ),
      ]),
    );
  }
}

class _FullscreenVideo extends StatefulWidget {
  const _FullscreenVideo({required this.controller, required this.controls});
  final VideoPlayerController controller;
  final WidgetBuilder controls;
  @override
  State<_FullscreenVideo> createState() => _FullscreenVideoState();
}

class _FullscreenVideoState extends State<_FullscreenVideo> {
  @override
  void initState() {
    super.initState();
    widget.controller.addListener(_tick);
  }

  void _tick() {
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    widget.controller.removeListener(_tick);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    return Scaffold(
      backgroundColor: Colors.black,
      body: SafeArea(
        child: Stack(children: [
          Center(
            child: AspectRatio(
              aspectRatio: c.value.aspectRatio > 0 ? c.value.aspectRatio : 16 / 9,
              child: VideoPlayer(c),
            ),
          ),
          Positioned(left: 0, right: 0, bottom: 0, child: Container(color: Colors.black54, child: widget.controls(context))),
        ]),
      ),
    );
  }
}

class _ErrorBox extends StatelessWidget {
  const _ErrorBox({required this.audio, required this.onRetry, this.webPath});
  final bool audio;
  final VoidCallback onRetry;
  final String? webPath;
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(children: [
          Icon(Icons.error_outline, color: cs.error),
          const SizedBox(height: 8),
          Text(audio ? 'Аудиог тоглуулж чадсангүй.' : 'Видеог тоглуулж чадсангүй.', textAlign: TextAlign.center),
          const SizedBox(height: 4),
          Text('Холбоосын хугацаа дууссан эсвэл төхөөрөмж энэ форматыг дэмжихгүй байж магадгүй.',
              textAlign: TextAlign.center, style: TextStyle(color: cs.onSurfaceVariant, fontSize: 13)),
          const SizedBox(height: 12),
          Wrap(spacing: 8, runSpacing: 8, alignment: WrapAlignment.center, children: [
            OutlinedButton.icon(onPressed: onRetry, icon: const Icon(Icons.refresh), label: const Text('Дахин оролдох')),
            if (webPath != null)
              FilledButton.icon(
                onPressed: () => openWeb(context, webPath!),
                icon: const Icon(Icons.public),
                label: const Text('Вэбээр үзэх'),
              ),
          ]),
        ]),
      ),
    );
  }
}
