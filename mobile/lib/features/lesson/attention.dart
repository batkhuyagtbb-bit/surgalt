import 'dart:async';

import '../../api/surgalt_api.dart';
import '../../core/api_client.dart';
import '../../models/lesson.dart';

/// Идэвхийн сессийн backend (тестэд хуурамч).
abstract class ActivityBackend {
  Future<ActivityStart> start(String courseId, String lessonId);
  Future<int> beat({
    required String sessionId,
    required int active,
    required int idle,
    required int away,
    List<Map<String, String>> events,
    String end,
  });
}

class ApiActivityBackend implements ActivityBackend {
  ApiActivityBackend(this.api);
  final SurgaltApi api;
  @override
  Future<ActivityStart> start(String courseId, String lessonId) => api.activityStart(courseId, lessonId);
  @override
  Future<int> beat({
    required String sessionId,
    required int active,
    required int idle,
    required int away,
    List<Map<String, String>> events = const [],
    String end = '',
  }) =>
      api.activityBeat(sessionId: sessionId, active: active, idle: idle, away: away, events: events, end: end);
}

/// Хичээл үзэх үеийн идэвхийн сесс (вэбийн watchLesson-ийн native хувилбар):
///  * POST /api/activity/start, дараа нь `beat_sec` (15 сек) тутам beat — идэвхтэй / идэвхгүй (2 мин+
///    хөдөлгөөнгүй, медиа тоглоогүй) / өөр апп-д байсан секунд.
///  * Апп арын горимд 3 секундээс удаан байвал «таб сольсон» сануулга (tab_switch); `max_warn` хүрвэл хичээл
///    зогсож (auto_block) багшид мэдэгдэнэ. Багш өөрийн хичээлийг үзэхэд (owner) хяналтгүй.
///  * `ping_sec` (5 мин) тутам «Та хичээлээ үзэж байна уу?» — `ping_answer_sec` (30 сек)-д хариулахгүй бол зогсоно.
///  * Дэлгэцээс гарахад end:"closed".
class AttentionTracker {
  AttentionTracker({
    required this.backend,
    required this.courseId,
    required this.lessonId,
    required this.isMediaPlaying,
    this.onActiveDone,
    this.onWarn,
    this.onSoftWarn,
    this.onPing,
    this.onStop,
    DateTime Function()? clock,
    this.enableTimers = true,
  }) : _clock = clock ?? DateTime.now;

  final ActivityBackend backend;
  final String courseId;
  final String lessonId;
  final bool Function() isMediaPlaying;
  final void Function(int activeDoneSec)? onActiveDone;

  /// Сануулга: (дугаар, дээд тоо, өөр апп-д байсан секунд).
  final void Function(int warns, int max, int sec)? onWarn;
  final void Function()? onSoftWarn;

  /// Идэвх шалгах асуулт: [answerSec] секундэд хариулбал true.
  final Future<bool> Function(int answerSec)? onPing;
  final void Function(String message)? onStop;
  final DateTime Function() _clock;
  final bool enableTimers;

  ActivityStart? policy;
  String? _sid;
  int _active = 0, _idle = 0, _away = 0;
  final List<Map<String, String>> _events = [];
  late DateTime _last = _clock();
  late DateTime _lastInput = _clock();
  late DateTime _pingAt;
  DateTime? _awayAt;
  bool _isAway = false;
  bool _idleLogged = false;
  bool _stopped = false;
  bool _ended = false;
  bool _pinging = false;
  bool _suspended = false;
  int warns = 0;
  Timer? _beatTimer;
  Timer? _pingTimer;

  bool get owner => policy?.owner ?? false;
  bool get stopped => _stopped;
  bool get started => _sid != null;
  int get maxWarn => policy?.maxWarn ?? 3;

  /// Тестэд: илгээгээгүй хуримтлагдсан секундүүд.
  ({int active, int idle, int away}) get pending => (active: _active, idle: _idle, away: _away);
  List<Map<String, String>> get pendingEvents => List.unmodifiable(_events);

  Future<void> start() async {
    final p = await backend.start(courseId, lessonId); // 402/423/404 — дуудагч барина
    policy = p;
    _sid = p.sessionId;
    _last = _clock();
    _lastInput = _clock();
    _pingAt = _clock().add(Duration(seconds: p.pingSec));
    onActiveDone?.call(p.activeDoneSec);
    if (enableTimers) {
      _beatTimer = Timer.periodic(Duration(seconds: p.beatSec), (_) => beat());
      _pingTimer = Timer.periodic(const Duration(seconds: 1), (_) => checkPing());
    }
  }

  /// Хэрэглэгчийн үйлдэл (хүрэх, гүйлгэх, бичих).
  void input() {
    _lastInput = _clock();
    _idleLogged = false;
  }

  void _tick() {
    if (_suspended) return;
    final now = _clock();
    final dt = now.difference(_last).inMilliseconds / 1000;
    final sec = dt.round();
    if (sec <= 0) return;
    _last = now;
    if (_isAway) {
      _away += sec;
    } else if (now.difference(_lastInput).inSeconds > (policy?.idleSec ?? 120) && !isMediaPlaying()) {
      _idle += sec;
      if (!_idleLogged) {
        _idleLogged = true;
        _events.add({'type': 'idle', 'detail': '2 минутаас дээш хөдөлгөөнгүй'});
      }
    } else {
      _active += sec;
    }
  }

  Future<void> beat({String end = ''}) async {
    _tick();
    final sid = _sid;
    if (sid == null || _ended) return;
    final body = (active: _active, idle: _idle, away: _away, events: List<Map<String, String>>.of(_events));
    _active = _idle = _away = 0;
    _events.clear();
    if (end.isNotEmpty) _ended = true;
    try {
      final done = await backend.beat(
        sessionId: sid,
        active: body.active,
        idle: body.idle,
        away: body.away,
        events: body.events,
        end: end,
      );
      if (end.isEmpty) onActiveDone?.call(done);
    } on ApiException catch (e) {
      if (e.status == 404 && end.isEmpty && !_stopped) {
        await _restart(); // сесс серверт алга (багш явцыг шинэчилсэн г.м) — шинээр эхэлнэ
      } else if (e.status == 409) {
        _ended = true; // сесс дууссан
        _cancelTimers();
      }
    } catch (_) {
      // сүлжээ — дараагийн beat дээр (сервер өнгөрсөн хугацаагаар хязгаарладаг)
    }
  }

  Future<void> _restart() async {
    try {
      final p = await backend.start(courseId, lessonId);
      _sid = p.sessionId;
      policy = p;
      onActiveDone?.call(p.activeDoneSec);
    } catch (_) {}
  }

  /// Апп арын горимд орлоо (өөр апп, гэрийн дэлгэц).
  void appPaused() {
    if (_stopped || _ended || _isAway || _suspended) return;
    _tick();
    _isAway = true;
    _awayAt = _clock();
    beat(); // одоог хүртэлх идэвхийг илгээнэ
    _beatTimer?.cancel();
    _beatTimer = null;
  }

  /// Апп руу буцлаа.
  void appResumed() {
    if (!_isAway || _stopped || _ended || _suspended) return;
    _tick();
    _isAway = false;
    final now = _clock();
    final sec = (now.difference(_awayAt ?? now).inMilliseconds / 1000).round().clamp(1, 1 << 30);
    _lastInput = now;
    if (enableTimers && policy != null) {
      _beatTimer = Timer.periodic(Duration(seconds: policy!.beatSec), (_) => beat());
    }
    if (owner || policy == null) return;
    if (now.difference(_awayAt ?? now).inMilliseconds < 3000) {
      onSoftWarn?.call(); // санамсаргүй богино шилжилт — тоолохгүй
      return;
    }
    warns++;
    _events.add({'type': 'tab_switch', 'detail': '$sec сек өөр апп-д байсан (сануулга $warns/$maxWarn)'});
    if (warns >= maxWarn) {
      stop('$maxWarn удаа хичээлээс гарсан', 'Та $maxWarn удаа хичээлээс гарсан тул хичээл зогслоо.');
      return;
    }
    beat();
    onWarn?.call(warns, maxWarn, sec);
  }

  /// Идэвх шалгах цаг болсон эсэх (секунд тутам).
  Future<void> checkPing() async {
    if (_pinging || _stopped || _ended || _isAway || _suspended || owner || policy == null || onPing == null) return;
    if (_clock().isBefore(_pingAt)) return;
    _pinging = true;
    _pingAt = _clock().add(Duration(seconds: policy!.pingSec));
    final ok = await onPing!(policy!.pingAnswerSec);
    _pinging = false;
    if (ok) {
      input();
    } else if (!_stopped) {
      _events.add({'type': 'ping_missed', 'detail': '${policy!.pingAnswerSec} секундэд хариулаагүй'});
      stop('Идэвх шалгах асуултад хариулаагүй',
          'Та идэвх шалгах асуултад ${policy!.pingAnswerSec} секундэд хариулаагүй тул хичээл зогслоо.');
    }
  }

  /// Хичээлийн дэлгэц дээр өөр хуудас (жишээ нь энэ хичээлийн вэб хувилбар) нээгдсэн: тоолохгүй, сануулахгүй.
  /// Вэб хуудас өөрөө сессээ нээдэг тул давхар тоологдохгүй.
  void suspend() {
    if (_suspended || _stopped || _ended || _sid == null) return;
    _tick();
    _suspended = true;
    _isAway = false;
    _cancelTimers();
    final sid = _sid;
    if (sid != null && (_active + _idle + _away) > 0) {
      final body = (active: _active, idle: _idle, away: _away, events: List<Map<String, String>>.of(_events));
      _active = _idle = _away = 0;
      _events.clear();
      backend
          .beat(sessionId: sid, active: body.active, idle: body.idle, away: body.away, events: body.events)
          .then((d) => onActiveDone?.call(d), onError: (Object _) {});
    }
  }

  /// Хичээлийн дэлгэц рүү буцлаа.
  void resume() {
    if (!_suspended) return;
    _suspended = false;
    _last = _clock();
    _lastInput = _clock();
    if (policy != null) _pingAt = _clock().add(Duration(seconds: policy!.pingSec));
    if (enableTimers && policy != null && !_stopped && !_ended) {
      _beatTimer = Timer.periodic(Duration(seconds: policy!.beatSec), (_) => beat());
      _pingTimer = Timer.periodic(const Duration(seconds: 1), (_) => checkPing());
    }
  }

  bool get suspended => _suspended;

  void stop(String detail, String message) {
    if (_stopped) return;
    _stopped = true;
    _events.add({'type': 'auto_block', 'detail': detail});
    beat(end: 'auto_block');
    _cancelTimers();
    onStop?.call(message);
  }

  /// Дэлгэцээс гарах үед.
  Future<void> end() async {
    _cancelTimers();
    if (_stopped || _ended) return;
    await beat(end: 'closed');
  }

  void _cancelTimers() {
    _beatTimer?.cancel();
    _pingTimer?.cancel();
    _beatTimer = null;
    _pingTimer = null;
  }
}
