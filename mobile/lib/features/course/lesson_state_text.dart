import '../../core/format.dart';
import '../../models/course.dart';

/// Дараалсан нээлтийн (drip) түгжээний тайлбар — вэбийн dripPrompt-тэй ижил үг.
String dripReasonText(LessonState st, {String fallbackPrev = ''}) {
  final prev = st.prevTitle.isNotEmpty ? st.prevTitle : fallbackPrev;
  switch (st.reason) {
    case 'timer':
      return '⏳ Энэ хичээл ${fmtDate(st.unlockAt)}-д нээгдэнэ. Өмнөх «$prev» хичээлээ давтаж бэлдээрэй.';
    case 'quiz':
      return '🧩 «$prev» хичээлийн бүх асуултад зөв хариулбал хугацаанаас үл хамааран энэ хичээл шууд нээгдэнэ. '
          '(${st.quizLeft}/${st.quizTotal} асуулт үлдсэн)';
    case 'active':
      return '🕒 «$prev» хичээлийг ${st.activeMin} минут идэвхтэй судлах шаардлагатай. (${st.activeLeft} мин дутуу)';
    case 'exam':
      return '📝 «$prev» шалгалтад тэнцмэгц энэ хичээл шууд нээгдэнэ.';
    case 'complete':
      return '☑️ «$prev» хичээлийг судлаад «Дууслаа» дармагц энэ хичээл нээгдэнэ.';
    case 'manual':
      return '🔐 Энэ хичээлийг багш тань өөрөө нээж өгнө. Үзэх шаардлагатай бол багшдаа хүсэлт илгээгээрэй — нээмэгц танд мэдэгдэл ирнэ.';
    default:
      return '📘 Эхлээд «$prev» хичээлийг судалж дуусгаад, дараа нь энэ хичээлийг үзнэ үү.';
  }
}

/// Жагсаалтын мөрөнд харуулах богино төлөв.
String dripShortText(LessonState st) => switch (st.reason) {
      'timer' => '⏳ ${fmtDate(st.unlockAt)}-д нээгдэнэ',
      'quiz' => '🧩 Өмнөх хичээлийн асуултад хариулбал нээгдэнэ',
      'active' => '🕒 Өмнөх хичээлийг ${st.activeMin} мин судлахад нээгдэнэ',
      'exam' => '📝 Өмнөх шалгалтад тэнцмэгц нээгдэнэ',
      'complete' => '☑️ Өмнөх хичээлийг дуусгасны дараа',
      'manual' => '🔐 Багш нээж өгнө',
      _ => '🔒 Өмнөх хичээлийн дараа нээгдэнэ',
    };

/// Анхаарлын системийн хоригийн тайлбар (вэбийн expandRow).
String blockedText(LessonBlock b, int maxWarnings) {
  final exam = b.reason.startsWith('Шалгалт');
  final why = exam
      ? 'Шалгалтын үеэр зөрчил гарсан тул хаагдсан.'
      : 'Та хичээл үзэж байхдаа өөр цонх руу ${maxWarnings > 0 ? maxWarnings : 3}-аас олон удаа шилжсэн тул хичээл зогсож хаагдсан.';
  final wait = b.until != null
      ? '${fmtDate(b.until)} хүртэл хүлээнэ үү.'
      : 'Багш тань дахин нээх хүртэл хүлээнэ үү — багшид мэдэгдэл очсон.';
  return '$why $wait';
}
