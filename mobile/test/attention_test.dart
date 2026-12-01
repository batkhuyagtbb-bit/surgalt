import 'package:flutter_test/flutter_test.dart';
import 'package:surgalt_app/core/api_client.dart';
import 'package:surgalt_app/features/lesson/attention.dart';
import 'package:surgalt_app/models/lesson.dart';

class FakeBackend implements ActivityBackend {
  final beats = <Map<String, Object>>[];
  int starts = 0;
  bool owner = false;
  int maxWarn = 3;
  ApiException? nextBeatError;

  @override
  Future<ActivityStart> start(String courseId, String lessonId) async {
    starts++;
    return ActivityStart.fromJson({
      'session_id': 's$starts',
      'watermark': {'name': 'Бат', 'id': 'abc', 'ip': '1.1.1.1'},
      'policy': {'ping_sec': 300, 'ping_answer_sec': 30, 'idle_sec': 120, 'beat_sec': 15, 'active_min': 1, 'active_done_sec': 10, 'owner': owner, 'max_warn': maxWarn},
    });
  }

  @override
  Future<int> beat({
    required String sessionId,
    required int active,
    required int idle,
    required int away,
    List<Map<String, String>> events = const [],
    String end = '',
  }) async {
    final e = nextBeatError;
    nextBeatError = null;
    beats.add({'sid': sessionId, 'active': active, 'idle': idle, 'away': away, 'events': events, 'end': end});
    if (e != null) throw e;
    return 10 + active;
  }
}

void main() {
  late FakeBackend be;
  late DateTime now;
  late AttentionTracker t;
  var playing = false;
  final warns = <int>[];
  String? stopMsg;
  var pingAnswer = true;

  AttentionTracker make() => AttentionTracker(
        backend: be,
        courseId: 'c1',
        lessonId: 'l1',
        isMediaPlaying: () => playing,
        clock: () => now,
        enableTimers: false,
        onWarn: (w, max, sec) => warns.add(w),
        onStop: (m) => stopMsg = m,
        onPing: (_) async => pingAnswer,
      );

  setUp(() {
    be = FakeBackend();
    now = DateTime(2026, 11, 30, 10);
    playing = false;
    warns.clear();
    stopMsg = null;
    pingAnswer = true;
    t = make();
  });

  test('active vs idle seconds; media playing counts as active', () async {
    await t.start();
    now = now.add(const Duration(seconds: 15));
    await t.beat();
    expect(be.beats.last['active'], 15);
    // 2 минутаас удаан хөдөлгөөнгүй → idle (+ idle үйл явдал нэг удаа)
    now = now.add(const Duration(seconds: 130));
    await t.beat();
    expect(be.beats.last['idle'], 130);
    expect((be.beats.last['events'] as List).single['type'], 'idle');
    // Видео тоглож байвал хөдөлгөөнгүй ч идэвхтэй
    playing = true;
    now = now.add(const Duration(seconds: 15));
    await t.beat();
    expect(be.beats.last['active'], 15);
    // Хэрэглэгч хүрвэл дахин идэвхтэй
    playing = false;
    t.input();
    now = now.add(const Duration(seconds: 15));
    await t.beat();
    expect(be.beats.last['active'], 15);
  });

  test('leaving the app counts away and warns; max warnings stops lesson', () async {
    await t.start();
    for (var i = 1; i <= 3; i++) {
      now = now.add(const Duration(seconds: 10));
      t.appPaused();
      now = now.add(const Duration(seconds: 20));
      t.appResumed();
      await Future<void>.delayed(Duration.zero);
    }
    expect(warns, [1, 2]); // 3 дахь нь зогсооно
    expect(t.stopped, isTrue);
    expect(stopMsg, contains('3 удаа'));
    final last = be.beats.last;
    expect(last['end'], 'auto_block');
    final types = [for (final e in last['events'] as List) e['type']];
    expect(types, containsAll(['tab_switch', 'auto_block']));
    // away секунд илгээгдсэн
    expect(be.beats.any((b) => (b['away'] as int) >= 20), isTrue);
  });

  test('short switch (<3s) is a soft warning only', () async {
    var soft = 0;
    t = AttentionTracker(
      backend: be,
      courseId: 'c1',
      lessonId: 'l1',
      isMediaPlaying: () => false,
      clock: () => now,
      enableTimers: false,
      onSoftWarn: () => soft++,
    );
    await t.start();
    t.appPaused();
    now = now.add(const Duration(seconds: 2));
    t.appResumed();
    expect(soft, 1);
    expect(t.warns, 0);
  });

  test('owner gets no warnings or pings', () async {
    be.owner = true;
    await t.start();
    t.appPaused();
    now = now.add(const Duration(seconds: 60));
    t.appResumed();
    expect(t.warns, 0);
    now = now.add(const Duration(minutes: 10));
    await t.checkPing();
    expect(stopMsg, isNull);
  });

  test('unanswered ping stops lesson with ping_missed', () async {
    await t.start();
    now = now.add(const Duration(seconds: 299));
    await t.checkPing();
    expect(stopMsg, isNull);
    pingAnswer = false;
    now = now.add(const Duration(seconds: 2));
    await t.checkPing();
    expect(stopMsg, contains('идэвх шалгах'));
    final types = [for (final e in be.beats.last['events'] as List) e['type']];
    expect(types, containsAll(['ping_missed', 'auto_block']));
  });

  test('404 on beat restarts session; end sends closed once', () async {
    await t.start();
    be.nextBeatError = ApiException(404, 'сесс олдсонгүй');
    now = now.add(const Duration(seconds: 15));
    await t.beat();
    expect(be.starts, 2);
    now = now.add(const Duration(seconds: 5));
    await t.end();
    expect(be.beats.last['end'], 'closed');
    expect(be.beats.last['sid'], 's2');
    final n = be.beats.length;
    await t.end();
    expect(be.beats.length, n);
  });

  test('suspend (web page on top) ignores time, app switches and pings', () async {
    await t.start();
    now = now.add(const Duration(seconds: 10));
    t.suspend();
    await Future<void>.delayed(Duration.zero);
    expect(be.beats.last['active'], 10);
    now = now.add(const Duration(minutes: 10));
    t.appPaused();
    now = now.add(const Duration(seconds: 30));
    t.appResumed();
    await t.checkPing();
    expect(t.warns, 0);
    expect(stopMsg, isNull);
    t.resume();
    now = now.add(const Duration(seconds: 15));
    await t.beat();
    expect(be.beats.last['active'], 15); // зөвхөн буцаж ирснээс хойшх хугацаа
    expect(be.beats.last['away'], 0);
  });

  test('409 on beat stops further beats', () async {
    await t.start();
    be.nextBeatError = ApiException(409, 'сесс дууссан');
    now = now.add(const Duration(seconds: 15));
    await t.beat();
    final n = be.beats.length;
    now = now.add(const Duration(seconds: 15));
    await t.beat();
    expect(be.beats.length, n);
  });
}
