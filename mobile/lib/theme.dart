import 'package:material_ui/material_ui.dart';

/// Брэндийн өнгө (вэбийн app.css: --brand, --accent).
class Brand {
  static const navy = Color(0xFF1F3C8F);
  static const navyDark = Color(0xFF172C6B);
  static const orange = Color(0xFFEAA02E);
  static const orangeDark = Color(0xFFD48A17);
  static const success = Color(0xFF17805A);
  static const danger = Color(0xFFC93A31);
  static const amberInk = Color(0xFF9C5A00);

  /// Тодруулгын өнгө (y|g|r|b).
  static Color highlight(String c) => switch (c) {
        'g' => const Color(0x5934C759),
        'r' => const Color(0x4DFF453A),
        'b' => const Color(0x4D0A84FF),
        _ => const Color(0x73FFD600),
      };
}

ThemeData buildTheme(Brightness brightness) {
  final dark = brightness == Brightness.dark;
  final scheme = ColorScheme.fromSeed(
    seedColor: Brand.navy,
    brightness: brightness,
    primary: dark ? const Color(0xFF9FB4F5) : Brand.navy,
    onPrimary: dark ? const Color(0xFF0E1A40) : Colors.white,
    secondary: Brand.orange,
    onSecondary: const Color(0xFF2B1A00),
    tertiary: dark ? const Color(0xFF7FD3B0) : Brand.success,
    error: dark ? const Color(0xFFFF8A80) : Brand.danger,
    surface: dark ? const Color(0xFF141A2B) : Colors.white,
  );
  final bg = dark ? const Color(0xFF0D1220) : const Color(0xFFF5F7FB);
  final base = ThemeData(colorScheme: scheme, brightness: brightness, useMaterial3: true);
  return base.copyWith(
    scaffoldBackgroundColor: bg,
    appBarTheme: AppBarTheme(
      backgroundColor: dark ? const Color(0xFF141A2B) : Colors.white,
      foregroundColor: dark ? Colors.white : const Color(0xFF131B31),
      elevation: 0,
      scrolledUnderElevation: 1,
      centerTitle: false,
      titleTextStyle: base.textTheme.titleLarge?.copyWith(
        fontWeight: FontWeight.w700,
        color: dark ? Colors.white : const Color(0xFF131B31),
      ),
    ),
    cardTheme: CardThemeData(
      elevation: 0,
      color: scheme.surface,
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(color: dark ? const Color(0xFF263050) : const Color(0xFFE3E7EF)),
      ),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        minimumSize: const Size(48, 48),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        textStyle: const TextStyle(fontWeight: FontWeight.w700),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        minimumSize: const Size(48, 48),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: dark ? const Color(0xFF1B2238) : const Color(0xFFF8F9FC),
      border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
    ),
    navigationBarTheme: NavigationBarThemeData(
      backgroundColor: dark ? const Color(0xFF141A2B) : Colors.white,
      indicatorColor: dark ? const Color(0xFF2A3762) : const Color(0xFFE9EEFB),
      labelTextStyle: WidgetStatePropertyAll(base.textTheme.labelSmall?.copyWith(fontWeight: FontWeight.w600)),
    ),
    chipTheme: base.chipTheme.copyWith(shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999))),
    snackBarTheme: const SnackBarThemeData(behavior: SnackBarBehavior.floating),
    dividerTheme: DividerThemeData(color: dark ? const Color(0xFF263050) : const Color(0xFFE3E7EF), space: 1),
  );
}

/// Контентын хамгийн их өргөн (таблет дээр мөр хэт урт болохоос сэргийлнэ).
const double kMaxContentWidth = 760;
