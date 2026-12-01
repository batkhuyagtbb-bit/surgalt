import 'dart:async';
import 'dart:convert';
import 'dart:math';

import 'package:web_socket_channel/web_socket_channel.dart';

import 'config.dart';
import 'json.dart';

/// Нэг WebSocket чат ба мэдэгдлийг хоёуланг нь дамжуулна: `wss://<host>/api/chat/ws?token=<jwt>`.
/// Тасарвал экспоненциал хүлээлтээр (30 сек хүртэл + санамсаргүй) дахин холбогдоно. Сервер түүхийг давтаж
/// илгээдэггүй тул дахин холбогдсоны дараа [reconnected] үйл явдлаар дэлгэцүүд өгөгдлөө шинэчилнэ.
class Realtime {
  Realtime(this.config, {WebSocketChannel Function(Uri uri)? connector, Random? random})
      : _connect = connector ?? WebSocketChannel.connect,
        _rnd = random ?? Random();

  final AppConfig config;
  final WebSocketChannel Function(Uri uri) _connect;
  final Random _rnd;

  final _events = StreamController<Json>.broadcast();
  WebSocketChannel? _ch;
  StreamSubscription<dynamic>? _sub;
  Timer? _retry;
  String? _token;
  int _attempt = 0;
  bool _wanted = false;
  bool _everConnected = false;

  /// Серверийн үйл явдлууд: {"type":"message"|"notification"|"read"|"typing"|"reaction"|...}.
  /// Дахин холбогдоход: {"type":"_reconnected"}.
  Stream<Json> get events => _events.stream;

  bool get isConnected => _ch != null;

  void start(String token) {
    if (_wanted && _token == token && (_ch != null || _retry != null)) return;
    _token = token;
    _wanted = true;
    _attempt = 0;
    _open();
  }

  /// Апп арын горимд орох, гарах үед.
  void stop() {
    _wanted = false;
    _retry?.cancel();
    _retry = null;
    _close();
  }

  void _open() {
    _close();
    final t = _token;
    if (!_wanted || t == null) return;
    try {
      final ch = _connect(config.wsUri(t));
      _ch = ch;
      ch.ready.then((_) {
        if (_ch != ch) return;
        _attempt = 0;
        if (_everConnected) _events.add({'type': '_reconnected'});
        _everConnected = true;
      }, onError: (Object _) => _scheduleRetry(ch));
      _sub = ch.stream.listen(
        (data) {
          if (data is! String) return;
          try {
            final d = jsonDecode(data);
            if (d is Map) _events.add(asMap(d));
          } catch (_) {}
        },
        onError: (Object _) => _scheduleRetry(ch),
        onDone: () => _scheduleRetry(ch),
        cancelOnError: true,
      );
    } catch (_) {
      _scheduleRetry(null);
    }
  }

  /// Дараагийн оролдлогын хүлээлт: 1, 2, 4, 8, 16, 30 сек (+0–1 сек санамсаргүй).
  Duration backoff(int attempt) {
    final base = min(30, pow(2, attempt).toInt());
    return Duration(milliseconds: base * 1000 + _rnd.nextInt(1000));
  }

  void _scheduleRetry(WebSocketChannel? from) {
    if (from != null && _ch != from) return;
    _close();
    if (!_wanted) return;
    // 401 (токен хүчингүй) үед ч энд ирнэ — REST дуудлага 401 авч сессийг цэвэрлэвэл stop() дуудагдана.
    _retry?.cancel();
    _retry = Timer(backoff(_attempt), () {
      _retry = null;
      _attempt++;
      _open();
    });
  }

  void _close() {
    _sub?.cancel();
    _sub = null;
    final ch = _ch;
    _ch = null;
    if (ch != null) {
      try {
        ch.sink.close();
      } catch (_) {}
    }
  }

  void dispose() {
    stop();
    _events.close();
  }
}
