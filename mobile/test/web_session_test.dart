import 'package:flutter_test/flutter_test.dart';
import 'package:surgalt_app/features/web/web_session.dart';

void main() {
  final ls = String.fromCharCode(0x2028), ps = String.fromCharCode(0x2029);
  const bs = r'\';

  test('jsLiteral escapes </ and U+2028/U+2029', () {
    final s = jsLiteral('a</script>b${ls}c${ps}d');
    expect(s, '"a<$bs/script>b${bs}u2028c${bs}u2029d"');
    expect(s.contains(ls), isFalse);
    expect(s.contains(ps), isFalse);
  });

  test('bootstrapHtml writes token/user JSON and redirects', () {
    final html = bootstrapHtml(token: 'tok', user: {'name': 'Б$ls'}, target: 'https://surgalt.mn/t/x');
    expect(html, contains('localStorage.setItem("sg_token",JSON.stringify("tok"));'));
    expect(html, contains('JSON.stringify({"name":"Б${bs}u2028"})'));
    expect(html, contains('location.replace("https://surgalt.mn/t/x");'));
    expect(html.contains(ls), isFalse);
  });
}
