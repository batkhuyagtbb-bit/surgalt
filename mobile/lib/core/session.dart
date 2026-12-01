import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import '../models/user.dart';
import 'json.dart';
import 'token.dart';

/// Түлхүүр-утгын сан (тестэд санах ойн хувилбар).
abstract class KeyValueStore {
  Future<String?> read(String key);
  Future<void> write(String key, String value);
  Future<void> delete(String key);
}

class SecureKeyValueStore implements KeyValueStore {
  SecureKeyValueStore([FlutterSecureStorage? storage]) : _s = storage ?? const FlutterSecureStorage();
  final FlutterSecureStorage _s;

  @override
  Future<String?> read(String key) async {
    try {
      return await _s.read(key: key);
    } catch (_) {
      return null; // түлхүүр эвдэрсэн (апп сэргээсэн г.м) — дахин нэвтэрнэ
    }
  }

  @override
  Future<void> write(String key, String value) => _s.write(key: key, value: value);

  @override
  Future<void> delete(String key) async {
    try {
      await _s.delete(key: key);
    } catch (_) {}
  }
}

class MemoryKeyValueStore implements KeyValueStore {
  final Map<String, String> data = {};
  @override
  Future<String?> read(String key) async => data[key];
  @override
  Future<void> write(String key, String value) async => data[key] = value;
  @override
  Future<void> delete(String key) async => data.remove(key);
}

const msgExpired = 'Нэвтрэлтийн хугацаа (7 хоног) дууссан тул дахин нэвтэрнэ үү.';
const msgUnauthorized = 'Таны нэвтрэлт хүчингүй боллоо — дахин нэвтэрнэ үү.';

/// Нэвтрэлтийн төлөв: токен (secure storage), хэрэглэгч (meView-ийн түүхий JSON — WebView-ийн `sg_user`-д
/// яг хэвээр нь өгнө), токены хугацаа. 7 хоногийн дараа автоматаар гарч, нэвтрэх дэлгэц рүү шилжинэ.
class Session extends ChangeNotifier {
  Session({required this._store, DateTime Function()? clock})
      : _clock = clock ?? DateTime.now;

  static const _kToken = 'sg_token';
  static const _kUser = 'sg_user';

  final KeyValueStore _store;
  final DateTime Function() _clock;

  String? _token;
  Json? _userJson;
  MeUser? _user;
  TokenInfo? _info;
  String? _notice;
  bool _restored = false;
  Timer? _expTimer;

  /// Гарах үед дуудагдах цэвэрлэгээ (WebView-ийн сан, realtime, кэш, push-ийн локал төлөв).
  final List<Future<void> Function()> signOutHooks = [];

  /// Зөвхөн хэрэглэгч өөрөө гарахад ([logout]), токен арилахаас ӨМНӨ — Bearer хэвээр байхад серверт
  /// мэдэгдэх ажил (push төхөөрөмж хасах). 401/хугацаа дууссан үед дуудагдахгүй.
  final List<Future<void> Function()> logoutHooks = [];

  String? get token => _token;
  MeUser? get user => _user;
  Json? get userJson => _userJson;
  TokenInfo? get tokenInfo => _info;
  bool get isRestored => _restored;
  bool get isLoggedIn => _token != null && _user != null;

  /// Нэвтрэх дэлгэцэнд нэг удаа харуулах мессеж (хугацаа дууссан г.м).
  String? takeNotice() {
    final n = _notice;
    _notice = null;
    return n;
  }

  String? get notice => _notice;

  Future<void> restore() async {
    final t = await _store.read(_kToken);
    final u = await _store.read(_kUser);
    if (t != null && t.isNotEmpty && u != null) {
      final info = decodeToken(t);
      Json? uj;
      try {
        uj = asMap(jsonDecode(u));
      } catch (_) {}
      if (info != null && !info.isExpired(_clock()) && uj != null) {
        _set(t, uj, info);
      } else {
        await _wipe();
        if (info != null && info.isExpired(_clock())) _notice = msgExpired;
      }
    }
    _restored = true;
    notifyListeners();
  }

  Future<void> signIn(String token, Json user) async {
    final info = decodeToken(token);
    if (info == null) throw const FormatException('токен буруу');
    await _store.write(_kToken, token);
    await _store.write(_kUser, jsonEncode(user));
    _notice = null;
    _set(token, user, info);
    notifyListeners();
  }

  /// /api/me, PUT профайл, зөвшөөрлийн дараа хэрэглэгчийн мэдээллийг шинэчилнэ.
  Future<void> updateUser(Json user) async {
    if (_token == null) return;
    _userJson = user;
    _user = MeUser.fromJson(user);
    await _store.write(_kUser, jsonEncode(user));
    notifyListeners();
  }

  /// Токены хугацаа дууссан эсэхийг шалгана (апп сэргэх үед). Дууссан бол гарна.
  Future<bool> checkExpiry() async {
    if (_info != null && _info!.isExpired(_clock())) {
      await signOut(notice: msgExpired);
      return false;
    }
    return true;
  }

  /// Сервер 401 буцаасан — токен хүчингүй.
  Future<void> expire() async {
    if (!isLoggedIn) return;
    await signOut(notice: msgUnauthorized);
  }

  /// Хэрэглэгч «Гарах» дарсан: эхлээд [logoutHooks] (алдааг үл тооно), дараа нь [signOut].
  Future<void> logout() async {
    if (isLoggedIn) {
      for (final h in logoutHooks) {
        try {
          await h();
        } catch (_) {}
      }
    }
    await signOut();
  }

  Future<void> signOut({String? notice}) async {
    final had = isLoggedIn;
    await _wipe();
    _notice = notice;
    if (had) {
      for (final h in signOutHooks) {
        try {
          await h();
        } catch (_) {}
      }
    }
    notifyListeners();
  }

  void _set(String token, Json user, TokenInfo info) {
    _token = token;
    _userJson = user;
    _user = MeUser.fromJson(user);
    _info = info;
    _expTimer?.cancel();
    final left = info.remaining(_clock());
    if (left != null && left > Duration.zero && left < const Duration(days: 30)) {
      _expTimer = Timer(left, () => signOut(notice: msgExpired));
    }
  }

  Future<void> _wipe() async {
    _expTimer?.cancel();
    _expTimer = null;
    _token = null;
    _user = null;
    _userJson = null;
    _info = null;
    await _store.delete(_kToken);
    await _store.delete(_kUser);
  }

  @override
  void dispose() {
    _expTimer?.cancel();
    super.dispose();
  }
}
