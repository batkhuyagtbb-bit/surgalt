import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:surgalt_app/core/config.dart';
import 'package:surgalt_app/core/format.dart';
import 'package:surgalt_app/core/links.dart';
import 'package:surgalt_app/core/media.dart';
import 'package:surgalt_app/core/token.dart';
import 'package:surgalt_app/core/where.dart';
import 'package:surgalt_app/features/lesson/embed_view.dart';
import 'package:surgalt_app/features/lesson/mini_markdown.dart';
import 'package:surgalt_app/features/web/web_session.dart';

import 'helpers.dart';

/// Серверийн obfuscate: ID-г урвуулж base64url (padding-гүй).
String obfuscate(String id) => base64Url.encode(latin1.encode(id.split('').reversed.join())).replaceAll('=', '');

void main() {
  group('where', () {
    test('app routes map to web paths the server labels', () {
      expect(whereOf(Uri.parse('/home')), const WhereReport('/'));
      expect(whereOf(Uri.parse('/search')), const WhereReport('/search'));
      expect(whereOf(Uri.parse('/cards')), const WhereReport('/', act: 'cards'));
      expect(whereOf(Uri.parse('/chat/abc?t=x')), const WhereReport('/me', hash: '#chat'));
      expect(whereOf(Uri.parse('/course/c1')), const WhereReport('/c/c1'));
      expect(whereOf(Uri.parse('/course/c1/lesson/l1')), const WhereReport('/c/c1'));
      expect(whereOf(Uri.parse('/course/c1/chat')), const WhereReport('/c/c1', hash: '#chat=group'));
      expect(whereOf(Uri(path: '/web', queryParameters: {'u': '/lab'})), const WhereReport('/lab'));
      expect(whereOf(Uri(path: '/web', queryParameters: {'u': 'https://evil.example/x'})), const WhereReport('/x'));
      expect(whereOf(Uri.parse('/teacher/courses')), const WhereReport('/me'));
    });
  });

  group('token', () {
    test('decodes exp and claims', () {
      final exp = DateTime.utc(2026, 12, 7, 10);
      final info = decodeToken(makeToken(exp: exp, uid: 'abc', name: 'bat'))!;
      expect(info.uid, 'abc');
      expect(info.name, 'bat');
      expect(info.expiresAt, exp);
      expect(info.isExpired(DateTime.utc(2026, 12, 7, 9)), isFalse);
      expect(info.isExpired(DateTime.utc(2026, 12, 7, 10)), isTrue);
      expect(info.remaining(DateTime.utc(2026, 12, 6, 10)), const Duration(days: 1));
    });

    test('malformed tokens return null', () {
      expect(decodeToken(null), isNull);
      expect(decodeToken(''), isNull);
      expect(decodeToken('not-base64!!.sig'), isNull);
      expect(decodeToken('${base64Url.encode(utf8.encode('"str"'))}.x'), isNotNull); // JSON боловч map биш → хоосон claims
    });

    test('standard 3-part JWT reads middle segment', () {
      final payload = base64Url.encode(utf8.encode(jsonEncode({'uid': 'z', 'exp': 2000000000}))).replaceAll('=', '');
      final info = decodeToken('eyJhbGciOiJIUzI1NiJ9.$payload.sig')!;
      expect(info.uid, 'z');
      expect(info.expiresAt!.year, 2033);
    });
  });

  group('media', () {
    test('yt:/vm: tokens decode by base64url + reverse', () {
      expect(decodeObfuscatedId(obfuscate('dQw4w9WgXcQ')), 'dQw4w9WgXcQ');
      expect(decodeObfuscatedId(obfuscate('76979871')), '76979871');
      expect(decodeObfuscatedId(''), isNull);
      expect(decodeObfuscatedId('%%%'), isNull);
      final yt = parseMedia('yt:${obfuscate('dQw4w9WgXcQ')}', testConfig);
      expect(yt, isA<YouTubeSource>());
      expect((yt as YouTubeSource).id, 'dQw4w9WgXcQ');
      final vm = parseMedia('vm:${obfuscate('76979871')}', testConfig);
      expect((vm as VimeoSource).id, '76979871');
    });

    test('plain URLs and ticket paths', () {
      expect((parseMedia('https://youtu.be/dQw4w9WgXcQ', testConfig) as YouTubeSource).id, 'dQw4w9WgXcQ');
      expect((parseMedia('https://vimeo.com/12345', testConfig) as VimeoSource).id, '12345');
      final t = parseMedia('/api/media/abc.def/video.webm', testConfig) as NetworkSource;
      expect(t.uri.toString(), 'https://surgalt.mn/api/media/abc.def/video.webm');
      expect(t.ext, '.webm');
      expect(isTicketUrl('/api/media/x/doc.pdf'), isTrue);
      expect(parseMedia('', testConfig), isNull);
      expect(parseMedia('javascript:alert(1)', testConfig), isNull);
    });

    test('extOf ignores query and fragment', () {
      expect(extOf('/files/t/private/a.PDF?exp=1&sig=2'), '.pdf');
      expect(extOf('https://x.mn/a/b'), '');
      expect(isImageUrl('/files/t/public/x.webp'), isTrue);
      expect(isAudioUrl('/api/media/t/audio.m4a'), isTrue);
    });

    test('youtube API html escapes bad ids', () {
      expect(youtubeApiHtml('dQw4w9WgXcQ', 'https://surgalt.mn'), contains('videoId:"dQw4w9WgXcQ"'));
      expect(youtubeApiHtml('"><script>', 'https://surgalt.mn'), contains('videoId:""'));
    });
  });

  group('config', () {
    test('normalizes base and builds URLs', () {
      final c = AppConfig('https://surgalt.mn///');
      expect(c.origin, 'https://surgalt.mn');
      expect(c.resolve('/c/1#l=2').toString(), 'https://surgalt.mn/c/1#l=2');
      expect(c.resolve('c/1').toString(), 'https://surgalt.mn/c/1');
      expect(c.wsUri('a.b').toString(), 'wss://surgalt.mn/api/chat/ws?token=a.b');
      expect(AppConfig('http://localhost:8080').wsUri('t').toString(), 'ws://localhost:8080/api/chat/ws?token=t');
      expect(c.isOwnHost(Uri.parse('https://surgalt.mn/x')), isTrue);
      expect(c.isOwnHost(Uri.parse('https://evil.mn/x')), isFalse);
    });
  });

  group('links', () {
    AppLink m(String s) => mapLink(s, testConfig);
    String loc(String s) => (m(s) as RouteLink).location;

    test('lesson, course, chat routes', () {
      expect(loc('/c/abc#l=def'), '/course/abc/lesson/def');
      expect(loc('https://surgalt.mn/c/abc#l=def'), '/course/abc/lesson/def');
      expect(loc('/c/abc'), '/course/abc');
      expect(loc('/c/abc#unlock'), '/course/abc');
      expect(loc('/c/abc#chat=group&peer=u2'), '/course/abc/chat');
      expect(loc('/me#chat=cv1'), '/chat/cv1');
      expect(loc('#chat=cv9'), '/chat/cv9');
      expect(loc('/'), '/home');
      expect(loc('/#cards'), '/cards');
      expect(loc('/#my-live'), '/home');
    });

    test('web, external, actions', () {
      expect((m('/me#students') as WebLink).path, '/me#students');
      expect((m('/c/abc#meet=m1') as WebLink).path, '/c/abc#meet=m1');
      expect((m('/privacy#my-data') as WebLink).path, '/privacy#my-data');
      expect(m('https://meet.google.com/xyz'), isA<ExternalLink>());
      // виртуал лаборатори апп-д байхгүй — вэб сайтыг гадаад хөтчөөр нээнэ
      expect((m('/lab#civil-14/2') as ExternalLink).uri.toString(), 'https://surgalt.mn/lab#civil-14/2');
      expect((m('https://surgalt.mn/lab') as ExternalLink).uri.path, '/lab');
      final ub = m('unblock:u1:l1') as ActionLink;
      expect(ub.kind, 'unblock');
      expect(ub.args, ['u1', 'l1']);
      final gr = m('grant:u1:c1:') as ActionLink;
      expect(gr.args, ['u1', 'c1', '']);
      expect(m(''), isA<NoLink>());
    });

    test('hash params', () {
      expect(parseHashParams('#l=a&chat=group'), {'l': 'a', 'chat': 'group'});
      expect(parseHashParams('unlock'), {'unlock': ''});
    });
  });

  group('mini markdown', () {
    test('inline formatting and escaping', () {
      final h = miniMarkdownToHtml('**тод** *налуу* __доор__ ==чухал== <script>');
      expect(h, '<p><b>тод</b> <i>налуу</i> <u>доор</u> <mark>чухал</mark> &lt;script&gt;</p>');
    });

    test('links only for http(s)', () {
      expect(miniMarkdownToHtml('[сайт](https://a.mn/x?a=1&b=2)'), '<p><a href="https://a.mn/x?a=1&amp;b=2">сайт</a></p>');
      expect(miniMarkdownToHtml('[x](javascript:alert(1))'), '<p>[x](javascript:alert(1))</p>');
    });

    test('lists, quotes, paragraphs', () {
      expect(miniMarkdownToHtml('- нэг\n- хоёр\n\n1. а\n2) б'), '<ul><li>нэг</li><li>хоёр</li></ul><ol><li>а</li><li>б</li></ol>');
      expect(miniMarkdownToHtml('> ишлэл\n> үргэлж\nмөр1\nмөр2'), '<blockquote>ишлэл<br>үргэлж</blockquote><p>мөр1<br>мөр2</p>');
    });
  });

  group('embed link', () {
    test('converts known services', () {
      expect(embedLink('https://docs.google.com/forms/d/e/ABC/viewform', 'surgalt.mn')!.src,
          'https://docs.google.com/forms/d/e/ABC/viewform?embedded=true');
      expect(embedLink('https://drive.google.com/file/d/XYZ/view', 'surgalt.mn')!.src, 'https://drive.google.com/file/d/XYZ/preview');
      expect(embedLink('https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'surgalt.mn')!.video, isTrue);
      expect(embedLink('https://surgalt.mn/c/1', 'surgalt.mn'), isNull); // өөрийн сайт — хориотой
      expect(embedLink('<iframe src="x"></iframe>', 'surgalt.mn'), isNull);
    });
  });

  group('web session bootstrap', () {
    test('writes JSON-encoded sg_token and sg_user, escapes </script>', () {
      final html = bootstrapHtml(token: 'abc.def', user: {'username': 'bat', 'bio': '</script><b>'}, target: 'https://surgalt.mn/c/1#l=2');
      expect(html, contains('localStorage.setItem("sg_token",JSON.stringify("abc.def"))'));
      expect(html, contains('localStorage.setItem("sg_user",JSON.stringify({"username":"bat","bio":"<\\/script><b>"}))'));
      expect(html, contains('location.replace("https://surgalt.mn/c/1#l=2")'));
      expect(html.indexOf('</script>'), html.lastIndexOf('</script>')); // зөвхөн нэг хаалт
    });
  });

  group('format', () {
    final now = DateTime(2026, 11, 30, 12);
    test('money and dates in Mongolian', () {
      expect(money(0), 'Үнэгүй');
      expect(money(12000), '12,000₮');
      expect(fmtDate(DateTime(2026, 11, 30, 9, 5), now: now), 'Өнөөдөр 09:05');
      expect(fmtDate(DateTime(2026, 12, 1, 18, 0), now: now), 'Маргааш 18:00');
      expect(fmtDate(DateTime(2026, 11, 29, 8, 0), now: now), 'Өчигдөр 08:00');
      expect(fmtDate(DateTime(2025, 3, 4, 8, 0), now: now), '2025 оны 3-р сарын 4 08:00');
      expect(ago(now.subtract(const Duration(seconds: 20)), now: now), 'Саяхан');
      expect(ago(now.subtract(const Duration(minutes: 5)), now: now), '5 мин');
      expect(ago(now.subtract(const Duration(hours: 3)), now: now), '3 цаг');
      expect(fmtDuration(3900), '1 ц 05 мин');
      expect(fmtClock(const Duration(seconds: 187)), '3:07');
      expect(capitalize('имэйл буруу'), 'Имэйл буруу');
    });
  });
}
