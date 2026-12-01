import 'dart:async';

import 'package:flutter/foundation.dart';

import '../../api/surgalt_api.dart';
import '../../core/json.dart';
import '../../core/realtime.dart';
import '../../models/misc.dart';

/// Мэдэгдлийн жагсаалт + уншаагүйн тоо (доод цэсний тэмдэг). WebSocket-оор шинэ мэдэгдэл ирэхэд нэмэгдэнэ;
/// дахин холбогдоход серверээс шинээр татна (сервер түүх давтаж илгээдэггүй).
class NotificationsController extends ChangeNotifier {
  NotificationsController(this._api, this._realtime) {
    _sub = _realtime.events.listen(_onEvent);
  }

  final SurgaltApi _api;
  final Realtime _realtime;
  late final StreamSubscription<Json> _sub;

  List<AppNotification> items = [];
  int unread = 0;
  bool more = false;
  bool loaded = false;
  bool loading = false;
  bool loadingOlder = false;
  Object? error;

  /// Push мэдэгдэл дээр дарж уншсан болгосон ID-ууд (жагсаалт ачаалагдаагүй байж болно).
  final Set<String> _readIds = {};

  Future<void> refresh() async {
    if (loading) return;
    loading = true;
    notifyListeners();
    try {
      final p = await _api.notifications();
      final readLocally = {for (final n in items) if (n.read) n.id};
      var unreadFixed = p.unread;
      for (final n in p.items) {
        if (readLocally.contains(n.id)) n.read = true; // саяхан дарсныг сервер хараахан бичээгүй байж болно
        if (!n.read && _readIds.contains(n.id)) {
          n.read = true;
          if (unreadFixed > 0) unreadFixed--;
        }
      }
      items = p.items;
      unread = unreadFixed;
      more = p.more;
      loaded = true;
      error = null;
    } catch (e) {
      error = e;
    } finally {
      loading = false;
      notifyListeners();
    }
  }

  Future<void> loadOlder() async {
    if (loadingOlder || !more || items.isEmpty) return;
    loadingOlder = true;
    notifyListeners();
    try {
      final p = await _api.notifications(before: items.last.id);
      final have = {for (final n in items) n.id};
      items = [...items, ...p.items.where((n) => !have.contains(n.id))];
      more = p.more;
    } catch (e) {
      error = e;
    } finally {
      loadingOlder = false;
      notifyListeners();
    }
  }

  Future<void> markRead(AppNotification n) async {
    if (n.read) return;
    n.read = true;
    if (unread > 0) unread--;
    notifyListeners();
    try {
      await _api.markRead(n.id);
    } catch (_) {}
  }

  /// Push мэдэгдэл дээр дарсан: жагсаалтад байвал тэмдгийг шууд бууруулж, серверт уншсан болгоно.
  Future<void> markReadById(String id) async {
    if (id.isEmpty) return;
    _readIds.add(id);
    for (final n in items) {
      if (n.id == id && !n.read) {
        n.read = true;
        if (unread > 0) unread--;
        notifyListeners();
      }
    }
    await _api.markRead(id);
  }

  Future<void> markAllRead() async {
    for (final n in items) {
      n.read = true;
    }
    unread = 0;
    notifyListeners();
    await _api.markRead();
  }

  void _onEvent(Json e) {
    final type = asString(e['type']);
    if (type == 'notification') {
      final n = AppNotification.fromJson(asMap(e['notification']));
      if (n.id.isEmpty || items.any((x) => x.id == n.id)) return;
      n.read = false;
      items = [n, ...items];
      unread++;
      notifyListeners();
    } else if (type == '_reconnected' && loaded) {
      refresh();
    }
  }

  /// Гарах үед.
  void reset() {
    items = [];
    unread = 0;
    more = false;
    loaded = false;
    error = null;
    _readIds.clear();
    notifyListeners();
  }

  @override
  void dispose() {
    _sub.cancel();
    super.dispose();
  }
}
