import '../core/json.dart';

/// Quiz (суралцагчид: зөв хариулт, тайлбаргүй; match-ийн баруун багана холилдсон).
class Quiz {
  Quiz({
    required this.kind,
    required this.question,
    required this.image,
    required this.options,
    required this.left,
    required this.right,
    required this.points,
  });

  factory Quiz.fromJson(Json j) {
    var kind = asString(j['kind']);
    if (kind.isEmpty) kind = asBool(j['multi']) ? 'multi' : 'single';
    return Quiz(
      kind: kind,
      question: asString(j['question']),
      image: asString(j['image']),
      options: asStringList(j['options']),
      left: asStringList(j['left']),
      right: asStringList(j['right']),
      points: asInt(j['points']),
    );
  }

  /// single | multi | text | match | image
  final String kind;
  final String question;
  final String image;
  final List<String> options;
  final List<String> left;
  final List<String> right;
  final int points;

  bool get nativeSupported => kind == 'single' || kind == 'multi' || kind == 'text' || kind == 'match';
}

/// POST .../quiz/{bid} хариу.
class QuizResult {
  QuizResult({
    required this.correct,
    required this.explain,
    required this.answer,
    required this.answers,
    required this.match,
    required this.quizTotal,
    required this.quizCorrect,
    required this.mastered,
  });

  factory QuizResult.fromJson(Json j) => QuizResult(
        correct: asBool(j['correct']),
        explain: asString(j['explain']),
        answer: asIntList(j['answer']),
        answers: asStringList(j['answers']),
        match: asIntList(j['match']),
        quizTotal: asInt(j['quiz_total']),
        quizCorrect: asInt(j['quiz_correct']),
        mastered: asBool(j['mastered']),
      );

  final bool correct;
  final String explain;

  /// single/multi: зөв сонголтын индексүүд.
  final List<int> answer;

  /// text: зөвд тооцох хариултууд.
  final List<String> answers;

  /// match: зүүн мөр бүрийн зөв (холилдсон баруун жагсаалтын) индекс.
  final List<int> match;
  final int quizTotal;
  final int quizCorrect;
  final bool mastered;
}

/// Хичээлийн агуулгын нэг хэсэг (models.go:269).
class Block {
  Block({
    required this.id,
    required this.type,
    required this.text,
    required this.html,
    required this.url,
    required this.name,
    required this.size,
    required this.quiz,
    required this.height,
    required this.parts,
    required this.download,
    required this.max,
  });

  factory Block.fromJson(Json j) => Block(
        id: asString(j['id']),
        type: asString(j['type']),
        text: asString(j['text']),
        html: asString(j['html']),
        url: asString(j['url']),
        name: asString(j['name']),
        size: asInt(j['size']),
        quiz: j['quiz'] is Map ? Quiz.fromJson(asMap(j['quiz'])) : null,
        height: asInt(j['height']),
        parts: asStringList(j['parts']),
        download: asBool(j['download']),
        max: asInt(j['max']),
      );

  final String id;

  /// text | heading | image | audio | video | file | quiz | embed | cloud | board
  final String type;
  final String text;
  final String html;
  final String url;
  final String name;
  final int size;
  final Quiz? quiz;
  final int height;

  /// 6 минутын MP4 (H.264) хэсгүүд (дарааллаар тоглуулна).
  final List<String> parts;
  final bool download;
  final int max;

  /// Тоглуулах хэсгүүд: parts байвал тэд, эс бөгөөс url.
  List<String> get playlist => parts.isNotEmpty ? parts : (url.isEmpty ? const [] : [url]);
}

/// Тодруулга / тэмдэглэл / flash card (store/highlights.go:10).
class Highlight {
  Highlight({
    required this.id,
    required this.blockId,
    required this.start,
    required this.end,
    required this.color,
    required this.text,
    required this.note,
    required this.kind,
    required this.page,
    required this.sec,
    required this.image,
    required this.question,
    required this.answer,
  });

  factory Highlight.fromJson(Json j) => Highlight(
        id: asString(j['id']),
        blockId: asString(j['b']),
        start: asInt(j['s']),
        end: asInt(j['e']),
        color: asString(j['c'], 'y'),
        text: asString(j['t']),
        note: asString(j['n']),
        kind: asString(j['k']),
        page: asInt(j['p']),
        sec: asDouble(j['sec']),
        image: asString(j['img']),
        question: asString(j['q']),
        answer: asString(j['a']),
      );

  final String id;
  final String blockId;
  final int start;
  final int end;

  /// y | g | r | b
  final String color;
  final String text;
  final String note;

  /// "" текст | "time" видео/аудио мөч | "page" хуудас
  final String kind;
  final int page;
  final double sec;
  final String image;
  final String question;
  final String answer;

  bool get isCard => question.trim().isNotEmpty && answer.trim().isNotEmpty;
}

class ExamInfo {
  ExamInfo({required this.timeMin, required this.attempts, required this.passPct});
  factory ExamInfo.fromJson(Json j) =>
      ExamInfo(timeMin: asInt(j['time_min']), attempts: asInt(j['attempts']), passPct: asInt(j['pass_pct']));
  final int timeMin;
  final int attempts;
  final int passPct;
}

/// GET /api/courses/{id}/lessons/{lid} — store.Lesson.
class Lesson {
  Lesson({
    required this.id,
    required this.courseId,
    required this.title,
    required this.content,
    required this.videoUrl,
    required this.isFree,
    required this.price,
    required this.section,
    required this.activeMin,
    required this.discussion,
    required this.position,
    required this.exam,
    required this.isAssignment,
    required this.hidden,
    required this.blocks,
    required this.highlights,
  });

  factory Lesson.fromJson(Json j) {
    final hl = asMap(j['_highlights']);
    return Lesson(
      id: asString(j['id']),
      courseId: asString(j['course_id']),
      title: asString(j['title']),
      content: asString(j['content']),
      videoUrl: asString(j['video_url']),
      isFree: asBool(j['is_free']),
      price: asInt(j['price']),
      section: asString(j['section']),
      activeMin: asInt(j['active_min']),
      discussion: asBool(j['discussion']),
      position: asInt(j['position']),
      exam: j['exam'] is Map ? ExamInfo.fromJson(asMap(j['exam'])) : null,
      isAssignment: j['assignment'] is Map,
      hidden: asBool(j['hidden']),
      blocks: asList(j['blocks'], Block.fromJson),
      highlights: asList(hl['highlights'], Highlight.fromJson),
    );
  }

  final String id;
  final String courseId;
  final String title;
  final String content;
  final String videoUrl;
  final bool isFree;
  final int price;
  final String section;
  final int activeMin;
  final bool discussion;
  final int position;
  final ExamInfo? exam;
  final bool isAssignment;
  final bool hidden;
  final List<Block> blocks;
  final List<Highlight> highlights;

  List<String> get quizIds => [for (final b in blocks) if (b.type == 'quiz') b.id];
}

/// POST /api/activity/start хариу.
class ActivityStart {
  ActivityStart({
    required this.sessionId,
    required this.watermarkName,
    required this.watermarkId,
    required this.watermarkIp,
    required this.camera,
    required this.pingSec,
    required this.pingAnswerSec,
    required this.idleSec,
    required this.beatSec,
    required this.activeMin,
    required this.activeDoneSec,
    required this.owner,
    required this.maxWarn,
  });

  factory ActivityStart.fromJson(Json j) {
    final w = asMap(j['watermark']);
    final p = asMap(j['policy']);
    int pos(Object? v, int d) {
      final n = asInt(v, d);
      return n > 0 ? n : d;
    }

    return ActivityStart(
      sessionId: asString(j['session_id']),
      watermarkName: asString(w['name']),
      watermarkId: asString(w['id']),
      watermarkIp: asString(w['ip']),
      camera: asString(p['camera']),
      pingSec: pos(p['ping_sec'], 300),
      pingAnswerSec: pos(p['ping_answer_sec'], 30),
      idleSec: pos(p['idle_sec'], 120),
      beatSec: pos(p['beat_sec'], 15),
      activeMin: asInt(p['active_min']),
      activeDoneSec: asInt(p['active_done_sec']),
      owner: asBool(p['owner']),
      maxWarn: pos(p['max_warn'], 3),
    );
  }

  final String sessionId;
  final String watermarkName;
  final String watermarkId;
  final String watermarkIp;
  final String camera;
  final int pingSec;
  final int pingAnswerSec;
  final int idleSec;
  final int beatSec;
  final int activeMin;
  final int activeDoneSec;
  final bool owner;
  final int maxWarn;
}
