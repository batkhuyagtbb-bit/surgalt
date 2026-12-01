import 'package:material_ui/material_ui.dart';

/// Үндсэн navigator дээрх хуудсуудын (PageRoute) стек — хичээлийн дэлгэц дээр өөр хуудас (WebView г.м)
/// нээгдсэн эсэхийг мэдэхэд. Цонх (dialog), bottom sheet-ийг тоохгүй; `lesson:` нэртэй route (бүтэн дэлгэцийн
/// видео) хичээлийн нэг хэсэгт тооцогдоно.
class PageCoverObserver extends NavigatorObserver {
  final List<Route<dynamic>> _pages = [];
  final ValueNotifier<Route<dynamic>?> top = ValueNotifier(null);

  bool _counts(Route<dynamic> r) => r is PageRoute && !(r.settings.name ?? '').startsWith('lesson:');

  void _publish() => top.value = _pages.isEmpty ? null : _pages.last;

  @override
  void didPush(Route<dynamic> route, Route<dynamic>? previousRoute) {
    if (_counts(route)) {
      _pages.add(route);
      _publish();
    }
  }

  @override
  void didPop(Route<dynamic> route, Route<dynamic>? previousRoute) {
    if (_pages.remove(route)) _publish();
  }

  @override
  void didRemove(Route<dynamic> route, Route<dynamic>? previousRoute) {
    if (_pages.remove(route)) _publish();
  }

  @override
  void didReplace({Route<dynamic>? newRoute, Route<dynamic>? oldRoute}) {
    final i = oldRoute == null ? -1 : _pages.indexOf(oldRoute);
    if (newRoute != null && _counts(newRoute)) {
      if (i >= 0) {
        _pages[i] = newRoute;
      } else {
        _pages.add(newRoute);
      }
    } else if (i >= 0) {
      _pages.removeAt(i);
    }
    _publish();
  }
}

final pageObserver = PageCoverObserver();
