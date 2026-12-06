import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import 'package:provider/provider.dart';

import '../../core/config.dart';
import '../../core/links.dart';
import '../../nav.dart';

/// QR уншуулах: багшийн профайл эсвэл сургалтын QR кодыг камераар уншаад тэр дэлгэц рүү шилжинэ
/// (вэбийн «QR уншуулах»-тай адил). Зөвхөн энэ сайтын холбоосыг нээнэ.
class QrScanScreen extends StatefulWidget {
  const QrScanScreen({super.key});

  @override
  State<QrScanScreen> createState() => _QrScanScreenState();
}

class _QrScanScreenState extends State<QrScanScreen> {
  final _controller = MobileScannerController(formats: const [BarcodeFormat.qrCode]);
  bool _handled = false;
  String _hint = 'Багшийн профайл эсвэл сургалтын QR кодыг хүрээн дотор байрлуулна уу.';

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _onDetect(BarcodeCapture capture) {
    if (_handled) return;
    for (final b in capture.barcodes) {
      final raw = b.rawValue;
      if (raw == null || !(raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('/'))) continue;
      final link = mapLink(raw, context.read<AppConfig>());
      // Сайтын доторх дэлгэц (сургалт, багш, ном…) л: гадны холбоос, үйлдлийн холбоосыг нээхгүй.
      // Уншигчийн дэлгэцийг тэр дэлгэцээр сольно (буцахад нүүр рүү).
      if (link is RouteLink) {
        _handled = true;
        if (tabRoots.contains(link.location)) {
          context.go(link.location);
        } else {
          context.pushReplacement(link.location);
        }
        return;
      }
      if (link is WebLink) {
        _handled = true;
        context.pushReplacement(Uri(path: '/web', queryParameters: {'u': link.path}).toString());
        return;
      }
    }
    if (mounted) setState(() => _hint = 'Энэ нь Surgalt-ын QR код биш байна — багшийн профайл эсвэл сургалтын QR-ыг уншуулна уу.');
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('QR уншуулах'),
        actions: [
          IconButton(tooltip: 'Гэрэл', icon: const Icon(Icons.flashlight_on_outlined), onPressed: () => _controller.toggleTorch()),
        ],
      ),
      body: Stack(fit: StackFit.expand, children: [
        MobileScanner(
          controller: _controller,
          onDetect: _onDetect,
          errorBuilder: (context, error, child) => Center(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Text(
                'Камер нээгдсэнгүй — утасныхаа тохиргооноос апп-д камерын зөвшөөрөл өгнө үү.',
                textAlign: TextAlign.center,
                style: const TextStyle(color: Colors.white),
              ),
            ),
          ),
        ),
        Center(
          child: FractionallySizedBox(
            widthFactor: .68,
            child: AspectRatio(
              aspectRatio: 1,
              child: DecoratedBox(
                decoration: BoxDecoration(
                  border: Border.all(color: Colors.white, width: 3),
                  borderRadius: BorderRadius.circular(18),
                ),
              ),
            ),
          ),
        ),
        Align(
          alignment: Alignment.bottomCenter,
          child: Container(
            width: double.infinity,
            color: Colors.black54,
            padding: const EdgeInsets.fromLTRB(20, 14, 20, 28),
            child: Text(_hint, textAlign: TextAlign.center, style: const TextStyle(color: Colors.white)),
          ),
        ),
      ]),
    );
  }
}
