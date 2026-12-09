import 'dart:async';
import 'dart:math';

import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../api/surgalt_api.dart';
import '../../core/api_client.dart';
import '../../core/format.dart';
import '../../core/json.dart';
import '../../core/media.dart';
import '../../core/page_observer.dart';
import '../../core/session.dart';
import '../../models/course.dart';
import '../../models/lesson.dart';
import '../../nav.dart';
import '../../theme.dart';
import '../../widgets/common.dart';
import '../course/lesson_state_text.dart';
import 'attention.dart';
import 'blocks.dart';
import 'embed_view.dart';
import 'lesson_scope.dart';
import 'media_player.dart';
import 'tutor_sheet.dart';

class _LessonData {
  _LessonData(this.lesson, this.course, this.access);
  final Lesson lesson;
  final PublicCourse? course;
  final CourseAccess access;
}

/// Хичээл үзэх дэлгэц: блокуудыг native-аар, идэвхийн сесс (beat 15 сек, анхаарлын сануулга), «Дуусгах»
/// (идэвхтэй минутын 409), асуулт, тэмдэглэлийн жагсаалт, өмнөх/дараагийн хичээл. 402/423/404-ийг тайлбарлана.
class LessonScreen extends StatefulWidget {
  const LessonScreen({super.key, required this.courseId, required this.lessonId, this.review = false});
  final String courseId;
  final String lessonId;

  /// Давтах сануулгаас нээсэн: 30 сек үзвэл «давтлаа» гэж тэмдэглэнэ.
  final bool review;

  @override
  State<LessonScreen> createState() => _LessonScreenState();
}

class _LessonScreenState extends State<LessonScreen> with WidgetsBindingObserver {
  late final SurgaltApi _api;
  _LessonData? _data;
  Object? _error;
  bool _loading = true;
  AttentionTracker? _tracker;
  final LessonMediaHub _media = LessonMediaHub();
  Map<String, bool> _quiz = {};
  int _activeDone = 0;
  bool _completed = false;
  bool _timeNoted = false;
  bool _stopped = false;
  Timer? _reviewTimer;
  Timer? _wmTimer;
  Offset _wm = const Offset(.1, .3);
  final _rnd = Random();
  Route<dynamic>? _myRoute;
  bool _covered = false;

  @override
  void initState() {
    super.initState();
    _api = context.read<SurgaltApi>();
    WidgetsBinding.instance.addObserver(this);
    pageObserver.top.addListener(_onTopChanged);
    _load();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _myRoute ??= ModalRoute.of(context);
  }

  /// Энэ дэлгэц дээр өөр хуудас (WebView г.м) нээгдвэл идэвхийн бүртгэлийг түр зогсооно.
  void _onTopChanged() {
    final top = pageObserver.top.value;
    final covered = _myRoute != null && top != null && top != _myRoute;
    if (covered == _covered) return;
    _covered = covered;
    if (covered) {
      _media.pauseAll();
      _tracker?.suspend();
    } else {
      _tracker?.resume();
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    pageObserver.top.removeListener(_onTopChanged);
    _reviewTimer?.cancel();
    _wmTimer?.cancel();
    _tracker?.end();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    final t = _tracker;
    if (state == AppLifecycleState.paused || state == AppLifecycleState.hidden) {
      _media.pauseAll();
      t?.appPaused();
    } else if (state == AppLifecycleState.resumed) {
      t?.appResumed();
    }
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    final courseF = _api.course(widget.courseId).then<PublicCourse?>((c) => c).catchError((Object _) => null);
    final accessF = _api.access(widget.courseId).catchError((Object _) => CourseAccess.empty());
    try {
      final lesson = await _api.lesson(widget.courseId, widget.lessonId);
      final data = _LessonData(lesson, await courseF, await accessF);
      if (!mounted) return;
      final prog = data.access.progress[lesson.id];
      setState(() {
        _data = data;
        _quiz = Map.of(prog?.quiz ?? const {});
        _completed = prog?.completed ?? false;
        _loading = false;
      });
      _startTracking(data);
      if (widget.review) {
        _reviewTimer = Timer(const Duration(seconds: 30), () => _api.reviewDone(widget.lessonId).catchError((Object _) {}));
      }
    } catch (e) {
      if (!mounted) return;
      final access = await accessF;
      setState(() {
        _error = e;
        _loading = false;
        _data = null;
        _blockAccess = access;
      });
    }
  }

  CourseAccess? _blockAccess;

  void _startTracking(_LessonData d) {
    if (d.lesson.exam != null) return; // шалгалтад сесс нээгдэхгүй (вэбтэй ижил)
    final t = AttentionTracker(
      backend: ApiActivityBackend(_api),
      courseId: widget.courseId,
      lessonId: widget.lessonId,
      isMediaPlaying: () => _media.anyPlaying,
      onActiveDone: (sec) {
        if (!mounted) return;
        setState(() => _activeDone = sec);
        final need = d.lesson.activeMin * 60;
        if (need > 0 && sec >= need && !_completed && !_timeNoted && !(_tracker?.owner ?? false)) {
          _timeNoted = true;
          showSnack(context, '✓ ${d.lesson.activeMin} мин гүйцлээ — одоо «Энэ хичээлийг дуусгалаа» дарж болно');
        }
      },
      onWarn: _onWarn,
      onSoftWarn: () {
        if (mounted) showSnack(context, '👀 Хичээлдээ анхаараарай — дахин гарвал сануулга тоологдоно');
      },
      onPing: _onPing,
      onStop: _onStop,
    );
    _tracker = t;
    t.start().then((_) {
      if (!mounted) return;
      if (_covered) t.suspend();
      setState(() {});
      if (!t.owner) {
        _wmTimer = Timer.periodic(const Duration(seconds: 6), (_) {
          if (mounted) setState(() => _wm = Offset(.05 + _rnd.nextDouble() * .5, .12 + _rnd.nextDouble() * .7));
        });
      }
    }).catchError((Object e) {
      // Сесс эхэлсэнгүй (сүлжээ г.м) — хичээлийг үзэж болно, идэвхтэй минут тоологдохгүй.
      if (mounted) showSnack(context, 'Идэвхийн бүртгэл эхэлсэнгүй: ${errorText(e)}', error: true);
    });
  }

  Future<void> _onWarn(int warns, int max, int sec) async {
    if (!mounted) return;
    final left = max - warns;
    await showDialog<void>(
      context: context,
      builder: (c) => AlertDialog(
        icon: const Icon(Icons.warning_amber_rounded, color: Brand.danger, size: 40),
        title: Text('Анхааруулга $warns/$max\nТа хичээлээс гарлаа!', textAlign: TextAlign.center),
        content: Column(mainAxisSize: MainAxisSize.min, children: [
          const Text('Хичээл үзэж байхдаа өөр апп руу шилжихгүй байна уу. Видео түр зогслоо.', textAlign: TextAlign.center),
          const SizedBox(height: 10),
          Text(left == 1 ? 'Дахиад гарвал хичээл хаагдаж, багшид мэдэгдэнэ!' : 'Дахиад $left удаа гарвал хичээл хаагдана',
              textAlign: TextAlign.center, style: const TextStyle(fontWeight: FontWeight.w700, color: Brand.danger)),
          const SizedBox(height: 6),
          Text('⏱ $sec секунд өөр апп-д байсан · багшид тэмдэглэгдлээ',
              textAlign: TextAlign.center, style: TextStyle(color: Theme.of(c).colorScheme.onSurfaceVariant, fontSize: 13)),
        ]),
        actions: [FilledButton(onPressed: () => Navigator.pop(c), child: const Text('Ойлголоо, хичээл рүүгээ буцах'))],
      ),
    );
    _tracker?.input();
  }

  Future<bool> _onPing(int answerSec) async {
    if (!mounted) return true;
    _media.pauseAll();
    final res = await showDialog<bool>(
      context: context,
      barrierDismissible: false,
      builder: (c) => _PingDialog(seconds: answerSec),
    );
    return res ?? false;
  }

  void _onStop(String msg) {
    if (!mounted || _stopped) return;
    _stopped = true;
    _media.pauseAll();
    showDialog<void>(
      context: context,
      barrierDismissible: false,
      builder: (c) => AlertDialog(
        icon: const Icon(Icons.block, color: Brand.danger, size: 40),
        title: const Text('Хичээл хаагдлаа'),
        content: Text('$msg Энэ тухай багшид мэдэгдсэн. Идэвхгүй байсан хугацаа суралцсан цагт тооцогдохгүй.\n\n'
            'Дахин үзэхдээ бусад апп-аа хаагаад, анхааралтай үзээрэй.'),
        actions: [FilledButton(onPressed: () => Navigator.pop(c), child: const Text('Ойлголоо'))],
      ),
    ).then((_) {
      if (mounted) Navigator.of(context).maybePop();
    });
  }

  void _onQuizResult(String blockId, bool correct, bool mastered) {
    setState(() => _quiz = {..._quiz, blockId: correct});
    if (mastered) showSnack(context, '🎉 Бүх асуултад зөв хариуллаа — дараагийн хичээл нээгдлээ');
  }

  Future<void> _complete() async {
    try {
      await _api.complete(widget.courseId, widget.lessonId);
      if (!mounted) return;
      setState(() => _completed = true);
      showSnack(context, 'Сайн ажиллалаа! Дараагийн хичээл рүү 🎉');
      final a = await _api.access(widget.courseId);
      if (mounted && _data != null) setState(() => _data = _LessonData(_data!.lesson, _data!.course, a));
    } on ApiException catch (e) {
      if (!mounted) return;
      if (e.status == 409 && e.body['active_done_sec'] != null) {
        setState(() => _activeDone = asInt(e.body['active_done_sec']));
      }
      showSnack(context, e.message, error: true);
    } catch (e) {
      if (mounted) showSnack(context, errorText(e), error: true);
    }
  }

  void _go(String lid) => context.pushReplacement('/course/${widget.courseId}/lesson/$lid');

  @override
  Widget build(BuildContext context) {
    final d = _data;
    if (_loading && d == null) {
      return Scaffold(appBar: AppBar(), body: const Center(child: CircularProgressIndicator()));
    }
    if (d == null) {
      return Scaffold(appBar: AppBar(title: const Text('Хичээл')), body: _errorBody(_error ?? 'error'));
    }
    final l = d.lesson;
    final t = _tracker;
    final owner = d.access.owner || (t?.owner ?? false);
    final webPath = '/c/${widget.courseId}#l=${widget.lessonId}';
    return LessonScope(
      courseId: widget.courseId,
      lessonId: widget.lessonId,
      owner: owner,
      quizProgress: _quiz,
      media: _media,
      onQuizResult: _onQuizResult,
      child: Scaffold(
        appBar: AppBar(
          title: Text(l.title, maxLines: 1, overflow: TextOverflow.ellipsis),
          actions: [
            IconButton(tooltip: 'Вэбээр нээх', icon: const Icon(Icons.public), onPressed: () => openWeb(context, webPath, title: l.title)),
          ],
        ),
        body: Stack(children: [
          Listener(
            onPointerDown: (_) => _tracker?.input(),
            child: NotificationListener<ScrollNotification>(
              onNotification: (_) {
                _tracker?.input();
                return false;
              },
              child: RefreshIndicator(
                onRefresh: () async {
                  final a = await _api.access(widget.courseId);
                  if (mounted) setState(() => _data = _LessonData(d.lesson, d.course, a));
                },
                child: ContentWidth(child: _content(d, owner, webPath)),
              ),
            ),
          ),
          if (t != null && t.started && !t.owner && t.policy != null) _watermark(t.policy!),
        ]),
      ),
    );
  }

  Widget _watermark(ActivityStart p) {
    final text = '${p.watermarkName} · #${p.watermarkId}${p.watermarkIp.isNotEmpty ? ' · ${p.watermarkIp}' : ''}';
    return Positioned.fill(
      child: IgnorePointer(
        child: ExcludeSemantics(
          child: LayoutBuilder(
            builder: (context, box) => Stack(children: [
              AnimatedPositioned(
                duration: const Duration(milliseconds: 900),
                left: box.maxWidth * _wm.dx,
                top: box.maxHeight * _wm.dy,
                child: Transform.rotate(
                  angle: -.2,
                  child: Text(text,
                      style: TextStyle(
                          color: Theme.of(context).colorScheme.onSurface.withValues(alpha: .12),
                          fontWeight: FontWeight.w700,
                          fontSize: 14)),
                ),
              ),
            ]),
          ),
        ),
      ),
    );
  }

  Widget _content(_LessonData d, bool owner, String webPath) {
    final l = d.lesson;
    final cs = Theme.of(context).colorScheme;
    final t = _tracker;
    final children = <Widget>[
      if (l.section.isNotEmpty) Text(l.section, style: TextStyle(color: cs.primary, fontWeight: FontWeight.w600)),
      Semantics(
        header: true,
        child: Text(l.title, style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
      ),
      const SizedBox(height: 8),
      if (owner) _ownerBanner(),
      if (!owner && t != null && t.started) _attentionBadge(t),
      if (t?.policy?.camera == 'required' && !owner)
        _InfoCard(
          icon: Icons.videocam_outlined,
          text: 'Энэ сургалт камертай анхаарлын хяналттай. Апп-д камерын хяналт байхгүй тул шаардлагатай бол вэбээр үзнэ үү.',
          action: TextButton(onPressed: () => openWeb(context, webPath, title: l.title), child: const Text('Вэбээр нээх')),
        ),
    ];
    final cfg = context.read<SurgaltApi>().client.config;
    if (l.videoUrl.isNotEmpty) {
      final src = parseMedia(l.videoUrl, cfg);
      if (src is NetworkSource) {
        children.add(MediaPlayerView(playlist: [src.uri], blockId: 'main', audioOnly: isAudioUrl(src.uri.path)));
      } else if (src != null) {
        children.add(EmbedVideoView(source: src));
      }
    }
    if (l.blocks.isNotEmpty) {
      for (final b in l.blocks) {
        // Салаалсан хэсэг: заасан асуултад зөв/буруу хариулсан үед л харагдана (вэбтэй адил).
        if (b.showIfBlock.isNotEmpty) {
          final p = _quiz[b.showIfBlock];
          if (p == null || p != (b.showIfWhen == 'right')) continue;
        }
        children.add(BlockView(key: ValueKey('b-${b.id}'), block: b));
      }
    } else if (l.content.isNotEmpty) {
      children.add(Text(l.content, style: Theme.of(context).textTheme.bodyLarge?.copyWith(height: 1.5)));
    }
    if (l.exam == null) children.add(TutorButton(courseId: widget.courseId, lessonId: widget.lessonId));
    if (l.exam != null) children.add(_examCard(l.exam!, webPath));
    if (l.isAssignment) {
      children.add(_InfoCard(
        icon: Icons.attach_file,
        text: '📎 Энэ хичээл даалгавартай. Хариугаа илгээснээр хичээл дуусна.',
        action: FilledButton(onPressed: () => openWeb(context, webPath, title: l.title), child: const Text('Даалгавар илгээх')),
      ));
    }
    if (l.discussion && l.exam == null) {
      children.add(Card(
        child: ListTile(
          leading: const Icon(Icons.forum_outlined),
          title: const Text('Хэлэлцүүлэг'),
          subtitle: const Text('Сэтгэгдэл бичих, асуулт асуух'),
          trailing: const Icon(Icons.open_in_new),
          onTap: () => openWeb(context, webPath, title: l.title),
        ),
      ));
    }
    if (l.exam == null && !l.isAssignment && !owner) children.add(_completeSection(l));
    children.add(_nav(d));
    if (l.highlights.isNotEmpty) children.add(_notes(l, webPath));
    return ListView.separated(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 40),
      itemCount: children.length,
      separatorBuilder: (_, _) => const SizedBox(height: 14),
      itemBuilder: (_, i) => children[i],
    );
  }

  Widget _ownerBanner() {
    final username = context.read<Session>().user?.username ?? '';
    return _InfoCard(
      icon: Icons.visibility_outlined,
      text: 'Та энэ сургалтын багш — суралцагчийн хяналт, явц бүртгэгдэхгүй.',
      action: username.isEmpty
          ? null
          : TextButton(
              onPressed: () => openWeb(context, '/t/$username#course=${widget.courseId}', title: 'Студи'),
              child: const Text('Студид засах'),
            ),
    );
  }

  Widget _attentionBadge(AttentionTracker t) {
    final cs = Theme.of(context).colorScheme;
    return Align(
      alignment: Alignment.centerLeft,
      child: InkWell(
        borderRadius: BorderRadius.circular(999),
        onTap: () => showDialog<void>(
          context: context,
          builder: (c) => AlertDialog(
            title: const Text('Юуг тэмдэглэдэг вэ?'),
            content: const Text(
                'Хичээлийн дэлгэц нээлттэй үед л апп-аас гарсан (өөр апп руу шилжсэн), 2 минутаас удаан хөдөлгөөнгүй '
                'байсныг тэмдэглэнэ. Камер, микрофон ашиглахгүй, дэлгэц бичихгүй. Тэмдэглэлийг тухайн сургалтын багш '
                'харах бөгөөд 180 хоногийн дараа устгагдана.'),
            actions: [TextButton(onPressed: () => Navigator.pop(c), child: const Text('Ойлголоо'))],
          ),
        ),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
          decoration: BoxDecoration(
            color: (t.warns > 0 ? Brand.danger : cs.primary).withValues(alpha: .1),
            borderRadius: BorderRadius.circular(999),
          ),
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            Icon(Icons.visibility_outlined, size: 16, color: t.warns > 0 ? Brand.danger : cs.primary),
            const SizedBox(width: 6),
            Flexible(
              child: Text('Анхаарлын горим · сануулга ${t.warns}/${t.maxWarn}',
                  style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: t.warns > 0 ? Brand.danger : cs.primary)),
            ),
            const SizedBox(width: 4),
            Icon(Icons.info_outline, size: 14, color: cs.onSurfaceVariant),
          ]),
        ),
      ),
    );
  }

  Widget _examCard(ExamInfo e, String webPath) => _InfoCard(
        icon: Icons.assignment_turned_in_outlined,
        text: [
          '📝 Энэ хичээл шалгалт. Шалгалтыг хамгаалалттай горимд вэбээр өгнө.',
          [
            if (e.timeMin > 0) '${e.timeMin} мин',
            if (e.attempts > 0) '${e.attempts} оролдлого',
            if (e.passPct > 0) 'тэнцэх ${e.passPct}%',
          ].join(' · '),
          [
            if (e.shuffle && e.shuffleOptions)
              '🔀 Асуулт, хариултууд холилдоно'
            else if (e.shuffle)
              '🔀 Асуултууд холилдоно'
            else if (e.shuffleOptions)
              '🔀 Хариултууд холилдоно',
            if (e.pick > 0) '🎲 Асуултууд сангаас санамсаргүй сонгогдоно',
            if (e.levels.isNotEmpty) '📶 Түвшин: ${e.levels.map((k) => ExamInfo.levelNames[k] ?? k).join(', ')}',
          ].join('\n'),
        ].where((s) => s.isNotEmpty).join('\n'),
        action: FilledButton(onPressed: () => openWeb(context, webPath, title: 'Шалгалт'), child: const Text('Шалгалт өгөх')),
      );

  Widget _completeSection(Lesson l) {
    final need = l.activeMin * 60;
    final enough = need == 0 || _activeDone >= need;
    final cs = Theme.of(context).colorScheme;
    final label = _completed
        ? '✓ Дууссан'
        : enough
            ? '✓ Энэ хичээлийг дуусгалаа'
            : '🕒 ${l.activeMin} мин идэвхтэй үзсний дараа дуусгах боломжтой';
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          if (need > 0 && !_completed) ...[
            Semantics(
              label: 'Идэвхтэй суралцсан ${min(_activeDone, need) ~/ 60} минут, шаардлагатай ${l.activeMin} минут',
              excludeSemantics: true,
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('🕒 Идэвхтэй суралцсан: ${min(_activeDone, need) ~/ 60}/${l.activeMin} мин',
                    style: TextStyle(fontWeight: FontWeight.w600, color: enough ? Brand.success : null)),
                const SizedBox(height: 6),
                ClipRRect(
                  borderRadius: BorderRadius.circular(6),
                  child: LinearProgressIndicator(value: need == 0 ? 1 : min(1.0, _activeDone / need), minHeight: 6),
                ),
              ]),
            ),
            const SizedBox(height: 12),
          ],
          if (_completed)
            FilledButton.icon(
              onPressed: null,
              icon: Icon(Icons.check_circle, color: cs.onSurface.withValues(alpha: .5)),
              label: Text(label),
            )
          else
            BusyButton(onPressed: enough ? _complete : null, child: Text(label, textAlign: TextAlign.center)),
        ]),
      ),
    );
  }

  Widget _nav(_LessonData d) {
    final lessons = d.course?.lessons ?? const <PublicLesson>[];
    final i = lessons.indexWhere((x) => x.id == widget.lessonId);
    if (i < 0 || lessons.length < 2) return const SizedBox.shrink();
    final prev = i > 0 ? lessons[i - 1] : null;
    final next = i < lessons.length - 1 ? lessons[i + 1] : null;
    Widget tile(PublicLesson? x, bool isNext) {
      if (x == null) return const Expanded(child: SizedBox.shrink());
      final kind = lessonAccessKind(x, d.access);
      final locked = kind == LessonAccessKind.paid || kind == LessonAccessKind.drip || kind == LessonAccessKind.needCode;
      return Expanded(
        child: Card(
          child: InkWell(
            borderRadius: BorderRadius.circular(16),
            onTap: () => _go(x.id),
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Column(crossAxisAlignment: isNext ? CrossAxisAlignment.end : CrossAxisAlignment.start, children: [
                Text(isNext ? 'Дараагийн хичээл' : 'Өмнөх хичээл', style: Theme.of(context).textTheme.labelSmall),
                const SizedBox(height: 4),
                Text(x.title, maxLines: 2, overflow: TextOverflow.ellipsis, textAlign: isNext ? TextAlign.end : TextAlign.start,
                    style: const TextStyle(fontWeight: FontWeight.w700)),
                const SizedBox(height: 4),
                Text(locked ? '🔒 Түгжээтэй' : (isNext ? 'Үзэх →' : '← Үзэх'),
                    style: TextStyle(color: Theme.of(context).colorScheme.primary, fontSize: 12)),
              ]),
            ),
          ),
        ),
      );
    }

    return Row(crossAxisAlignment: CrossAxisAlignment.start, children: [tile(prev, false), const SizedBox(width: 10), tile(next, true)]);
  }

  Widget _notes(Lesson l, String webPath) {
    final cs = Theme.of(context).colorScheme;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Expanded(
              child: Semantics(
                header: true,
                child: Text('Миний тэмдэглэл (${l.highlights.length})',
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
              ),
            ),
            TextButton(onPressed: () => openWeb(context, webPath, title: l.title), child: const Text('Засах')),
          ]),
          for (final h in l.highlights)
            Container(
              margin: const EdgeInsets.only(top: 8),
              padding: const EdgeInsets.fromLTRB(10, 8, 10, 8),
              decoration: BoxDecoration(
                color: Brand.highlight(h.color).withValues(alpha: .25),
                border: Border(left: BorderSide(color: Brand.highlight(h.color).withValues(alpha: 1), width: 4)),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                if (h.kind == 'time')
                  Text('▶ ${fmtClock(Duration(seconds: h.sec.round()))}${h.text.isNotEmpty ? ' · ${h.text}' : ''}',
                      style: const TextStyle(fontWeight: FontWeight.w600))
                else if (h.kind == 'page')
                  Text('📄 ${h.page}-р хуудас${h.text.isNotEmpty ? ' · ${h.text}' : ''}', style: const TextStyle(fontWeight: FontWeight.w600))
                else if (h.text.isNotEmpty)
                  Text('«${h.text}»'),
                if (h.note.isNotEmpty)
                  Padding(
                    padding: const EdgeInsets.only(top: 4),
                    child: Text('✍️ ${h.note}', style: TextStyle(color: cs.onSurfaceVariant)),
                  ),
                if (h.isCard)
                  Padding(
                    padding: const EdgeInsets.only(top: 4),
                    child: Text('🃏 ${h.question}', style: const TextStyle(fontWeight: FontWeight.w600)),
                  ),
              ]),
            ),
        ]),
      ),
    );
  }

  Widget _errorBody(Object e) {
    final cid = widget.courseId;
    if (e is ApiException) {
      final body = e.body;
      if (e.status == 402) {
        final lp = asInt(body['lesson_price']), cp = asInt(body['course_price']);
        return _StateView(
          icon: Icons.lock_outline,
          title: 'Энэ хичээл төлбөртэй',
          text: '${e.message}\nТөлбөрийг surgalt.mn-ийн аюулгүй төлбөрийн хуудсаар (QPay) төлнө.',
          actions: [
            if (cp > 0) FilledButton(onPressed: () => openWeb(context, '/c/$cid'), child: Text('Сургалтыг авах · ${money(cp)}')),
            if (lp > 0)
              OutlinedButton(
                onPressed: () => openWeb(context, '/c/$cid#l=${widget.lessonId}'),
                child: Text('Энэ хичээлийг авах · ${money(lp)}'),
              ),
            if (cp == 0 && lp == 0) FilledButton(onPressed: () => openWeb(context, '/c/$cid'), child: const Text('Вэбээр нээх')),
          ],
        );
      }
      if (e.status == 423 && body['blocked'] is Map) {
        final b = LessonBlock.fromJson(asMap(body['blocked']));
        return _StateView(
          icon: Icons.block,
          title: b.reason.startsWith('Шалгалт') ? 'Шалгалт хаагдсан байна' : 'Энэ хичээл хаагдсан байна',
          text: blockedText(b, _blockAccess?.maxWarnings ?? 3),
          actions: [OutlinedButton(onPressed: () => context.pushReplacement('/course/$cid'), child: const Text('Сургалт руу'))],
        );
      }
      if (e.status == 423) {
        final st = body['state'] is Map ? LessonState.fromJson(asMap(body['state'])) : null;
        return _StateView(
          icon: Icons.hourglass_top,
          title: st?.reason == 'manual' ? 'Багш нээж өгөх хичээл' : 'Эхлээд өмнөх хичээлээ судлаарай',
          text: st != null ? dripReasonText(st) : e.message,
          actions: [FilledButton(onPressed: () => context.pushReplacement('/course/$cid'), child: const Text('Сургалт руу'))],
        );
      }
      if (e.status == 403 && e.needCode) {
        return _StateView(
          icon: Icons.key_outlined,
          title: 'Нууц үгтэй сургалт',
          text: 'Багшаас авсан нууц үгээ сургалтын хуудсанд оруулбал хичээлүүд нээгдэнэ.',
          actions: [FilledButton(onPressed: () => context.pushReplacement('/course/$cid'), child: const Text('Нууц үгээр нээх'))],
        );
      }
      if (e.status == 404) {
        return _StateView(
          icon: Icons.search_off,
          title: 'Хичээл олдсонгүй',
          text: e.message,
          actions: [OutlinedButton(onPressed: () => context.pushReplacement('/course/$cid'), child: const Text('Сургалт руу'))],
        );
      }
    }
    return ErrorView(error: e, onRetry: _load);
  }
}

class _StateView extends StatelessWidget {
  const _StateView({required this.icon, required this.title, required this.text, this.actions = const []});
  final IconData icon;
  final String title;
  final String text;
  final List<Widget> actions;
  @override
  Widget build(BuildContext context) => Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 480),
            child: Column(mainAxisSize: MainAxisSize.min, children: [
              Icon(icon, size: 52, color: Theme.of(context).colorScheme.primary),
              const SizedBox(height: 12),
              Text(title, style: Theme.of(context).textTheme.titleLarge, textAlign: TextAlign.center),
              const SizedBox(height: 8),
              Text(text, textAlign: TextAlign.center),
              const SizedBox(height: 16),
              Wrap(spacing: 8, runSpacing: 8, alignment: WrapAlignment.center, children: actions),
            ]),
          ),
        ),
      );
}

class _InfoCard extends StatelessWidget {
  const _InfoCard({required this.icon, required this.text, this.action});
  final IconData icon;
  final String text;
  final Widget? action;
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Card(
      color: cs.primary.withValues(alpha: .06),
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Icon(icon, color: cs.primary),
            const SizedBox(width: 10),
            Expanded(child: Text(text)),
          ]),
          if (action != null) Align(alignment: Alignment.centerRight, child: action),
        ]),
      ),
    );
  }
}

class _PingDialog extends StatefulWidget {
  const _PingDialog({required this.seconds});
  final int seconds;
  @override
  State<_PingDialog> createState() => _PingDialogState();
}

class _PingDialogState extends State<_PingDialog> {
  late int _left = widget.seconds;
  Timer? _t;

  @override
  void initState() {
    super.initState();
    _t = Timer.periodic(const Duration(seconds: 1), (_) {
      if (!mounted) return;
      setState(() => _left--);
      if (_left <= 0) {
        _t?.cancel();
        Navigator.of(context).pop(false);
      }
    });
  }

  @override
  void dispose() {
    _t?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
        icon: const Text('🙋', style: TextStyle(fontSize: 36)),
        title: const Text('Та хичээлээ үргэлжлүүлэн үзэж байна уу?', textAlign: TextAlign.center),
        content: Semantics(
          liveRegion: true,
          child: Text('Идэвх шалгах асуулт. $_left секундэд хариулахгүй бол хичээл зогсоно.', textAlign: TextAlign.center),
        ),
        actions: [FilledButton(onPressed: () => Navigator.of(context).pop(true), child: const Text('Тийм, үзэж байна'))],
      );
}
