import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart';

/// Хичээлийн медиа тоглуулагчдын бүртгэл: аль нэг нь тоглож байвал «идэвхтэй» гэж тооцно; апп арын горимд
/// орох, идэвх шалгах асуулт гарахад бүгдийг зогсооно.
class LessonMediaHub {
  final Map<Object, VoidCallback> _pausers = {};
  final Set<Object> _playing = {};

  void register(Object key, VoidCallback pause) => _pausers[key] = pause;

  void unregister(Object key) {
    _pausers.remove(key);
    _playing.remove(key);
  }

  void setPlaying(Object key, bool playing) => playing ? _playing.add(key) : _playing.remove(key);

  bool get anyPlaying => _playing.isNotEmpty;

  void pauseAll() {
    for (final p in List.of(_pausers.values)) {
      try {
        p();
      } catch (_) {}
    }
  }
}

/// Блок виджетүүдэд хичээлийн контекст.
class LessonScope extends InheritedWidget {
  const LessonScope({
    super.key,
    required this.courseId,
    required this.lessonId,
    required this.owner,
    required this.quizProgress,
    required this.media,
    required this.onQuizResult,
    required super.child,
  });

  final String courseId;
  final String lessonId;
  final bool owner;

  /// access.progress[lid].quiz: blockId → өмнө нь зөв/буруу; `watch_<bid>` → видеог бүрэн үзсэн.
  final Map<String, bool> quizProgress;
  final LessonMediaHub media;
  final void Function(String blockId, bool correct, bool mastered) onQuizResult;

  /// Native дэмжээгүй хэсгийг нээх вэбийн хуудас.
  String get webPath => '/c/$courseId#l=$lessonId';

  static LessonScope of(BuildContext context) {
    final s = context.dependOnInheritedWidgetOfExactType<LessonScope>();
    assert(s != null, 'LessonScope алга');
    return s!;
  }

  static LessonScope? maybeOf(BuildContext context) => context.dependOnInheritedWidgetOfExactType<LessonScope>();

  @override
  bool updateShouldNotify(LessonScope old) =>
      old.courseId != courseId || old.lessonId != lessonId || old.owner != owner || !mapEquals(old.quizProgress, quizProgress);
}
