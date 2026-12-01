import 'dart:convert';

import 'package:webview_flutter/webview_flutter.dart';

import '../../core/json.dart';

final _ls = String.fromCharCode(0x2028), _ps = String.fromCharCode(0x2029);

/// JS-ийн утга болгон аюулгүй бичнэ (`</script>` хаалт, U+2028/2029-өөс хамгаална).
String jsLiteral(Object? v) => jsonEncode(v)
    .replaceAll('</', r'<\/')
    .replaceAll(_ls, '\\' 'u2028')
    .replaceAll(_ps, '\\' 'u2029');

/// WebView-д сайтыг нэвтэрсэн байдлаар нээх эхлэл хуудас. `loadHtmlString(..., baseUrl: <origin>/)`-оор
/// сайтын origin дээр ачаалагдаж, вэбийн app.js-ийн хүлээдэг яг тэр хэлбэрээр (API.md §10)
/// `localStorage.sg_token = JSON.stringify(token)`, `localStorage.sg_user = JSON.stringify(meView)` бичээд
/// зорилтот хуудас руу `location.replace` хийнэ — хуудасны скрипт ажиллахаас өмнө сесс бэлэн байна.
String bootstrapHtml({required String token, required Json user, required String target}) {
  return '<!doctype html><html><head><meta charset="utf-8">'
      '<meta name="viewport" content="width=device-width,initial-scale=1"></head><body>'
      '<script>try{'
      'localStorage.setItem("sg_token",JSON.stringify(${jsLiteral(token)}));'
      'localStorage.setItem("sg_user",JSON.stringify(${jsLiteral(user)}));'
      '}catch(e){}'
      'location.replace(${jsLiteral(target)});'
      '</script></body></html>';
}

/// Гарах үед: WebView-ийн localStorage (sg_token, sg_user), кэш, күүкийг цэвэрлэнэ.
Future<void> clearWebData() async {
  try {
    final c = WebViewController();
    await c.clearLocalStorage();
    await c.clearCache();
  } catch (_) {}
  try {
    await WebViewCookieManager().clearCookies();
  } catch (_) {}
}
