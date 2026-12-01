import 'package:flutter/gestures.dart';
import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../api/surgalt_api.dart';
import '../../core/session.dart';
import '../../nav.dart';
import '../../theme.dart';
import '../../widgets/common.dart';

/// Брэндийн толгой: «surgalt.mn — Сур, сур, бас дахин сур».
class _AuthHeader extends StatelessWidget {
  const _AuthHeader();
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Semantics(
      header: true,
      label: 'surgalt.mn',
      child: Column(children: [
        ExcludeSemantics(
          child: RichText(
            text: TextSpan(
              style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w800, color: cs.primary),
              children: const [
                TextSpan(text: 'surgalt'),
                TextSpan(text: '.mn', style: TextStyle(color: Brand.orange)),
              ],
            ),
          ),
        ),
        const SizedBox(height: 4),
        Text('Сур, сур, бас дахин сур', style: TextStyle(color: cs.onSurfaceVariant)),
      ]),
    );
  }
}

class _AuthScaffold extends StatelessWidget {
  const _AuthScaffold({required this.children});
  final List<Widget> children;
  @override
  Widget build(BuildContext context) => Scaffold(
        body: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 440),
                child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: children),
              ),
            ),
          ),
        ),
      );
}

class _PasswordField extends StatefulWidget {
  const _PasswordField({required this.controller, required this.label, this.validator, this.onSubmitted, this.newPassword = false});
  final TextEditingController controller;
  final String label;
  final String? Function(String?)? validator;
  final ValueChanged<String>? onSubmitted;
  final bool newPassword;
  @override
  State<_PasswordField> createState() => _PasswordFieldState();
}

class _PasswordFieldState extends State<_PasswordField> {
  bool _hide = true;
  @override
  Widget build(BuildContext context) => TextFormField(
        controller: widget.controller,
        obscureText: _hide,
        autofillHints: [widget.newPassword ? AutofillHints.newPassword : AutofillHints.password],
        textInputAction: widget.onSubmitted != null ? TextInputAction.done : TextInputAction.next,
        onFieldSubmitted: widget.onSubmitted,
        validator: widget.validator,
        decoration: InputDecoration(
          labelText: widget.label,
          suffixIcon: IconButton(
            tooltip: _hide ? 'Нууц үг харуулах' : 'Нууц үг нуух',
            icon: Icon(_hide ? Icons.visibility_outlined : Icons.visibility_off_outlined),
            onPressed: () => setState(() => _hide = !_hide),
          ),
        ),
      );
}

String? _emailValidator(String? v) {
  final s = (v ?? '').trim();
  if (s.isEmpty) return 'Имэйлээ бичнэ үү';
  if (!RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(s)) return 'Имэйл хаягаа зөв бичнэ үү';
  return null;
}

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});
  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _form = GlobalKey<FormState>();
  final _email = TextEditingController();
  final _pass = TextEditingController();
  bool _busy = false;
  String? _error;
  String? _notice;

  @override
  void initState() {
    super.initState();
    _notice = context.read<Session>().takeNotice();
  }

  @override
  void dispose() {
    _email.dispose();
    _pass.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_busy || !(_form.currentState?.validate() ?? false)) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    final api = context.read<SurgaltApi>();
    final session = context.read<Session>();
    try {
      final r = await api.login(_email.text, _pass.text);
      TextInput.finishAutofillContext();
      await session.signIn(r.token, r.user);
    } catch (e) {
      if (mounted) setState(() => _error = errorText(e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return _AuthScaffold(children: [
      const _AuthHeader(),
      const SizedBox(height: 28),
      Text('Нэвтрэх', style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w700)),
      const SizedBox(height: 12),
      if (_notice != null) _Banner(text: _notice!, color: Brand.amberInk, icon: Icons.info_outline),
      AutofillGroup(
        child: Form(
          key: _form,
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            TextFormField(
              controller: _email,
              keyboardType: TextInputType.emailAddress,
              autofillHints: const [AutofillHints.email],
              textInputAction: TextInputAction.next,
              decoration: const InputDecoration(labelText: 'Имэйл'),
              validator: _emailValidator,
            ),
            const SizedBox(height: 12),
            _PasswordField(
              controller: _pass,
              label: 'Нууц үг',
              onSubmitted: (_) => _submit(),
              validator: (v) => (v ?? '').isEmpty ? 'Нууц үгээ бичнэ үү' : null,
            ),
          ]),
        ),
      ),
      if (_error != null) ...[
        const SizedBox(height: 12),
        _Banner(text: _error!, color: cs.error, icon: Icons.error_outline),
      ],
      const SizedBox(height: 16),
      FilledButton(
        onPressed: _busy ? null : _submit,
        child: _busy
            ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2))
            : const Text('Нэвтрэх'),
      ),
      const SizedBox(height: 8),
      TextButton(
        onPressed: () => openWeb(context, '/login#forgot', title: 'Нууц үг сэргээх'),
        child: const Text('Нууц үгээ мартсан уу?'),
      ),
      const SizedBox(height: 16),
      const Divider(),
      const SizedBox(height: 12),
      Text('Бүртгэлгүй юу?', textAlign: TextAlign.center, style: TextStyle(color: cs.onSurfaceVariant)),
      const SizedBox(height: 8),
      OutlinedButton(onPressed: () => context.go('/register'), child: const Text('Бүртгүүлэх')),
    ]);
  }
}

class RegisterScreen extends StatefulWidget {
  const RegisterScreen({super.key});
  @override
  State<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends State<RegisterScreen> {
  final _form = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _pass = TextEditingController();
  final _pass2 = TextEditingController();
  bool _terms = false;
  bool _busy = false;
  String? _error;
  late final TapGestureRecognizer _termsTap;
  late final TapGestureRecognizer _privacyTap;

  @override
  void initState() {
    super.initState();
    _termsTap = TapGestureRecognizer()..onTap = () => openWeb(context, '/terms', title: 'Үйлчилгээний нөхцөл');
    _privacyTap = TapGestureRecognizer()..onTap = () => openWeb(context, '/privacy', title: 'Нууцлалын бодлого');
  }

  @override
  void dispose() {
    _name.dispose();
    _email.dispose();
    _pass.dispose();
    _pass2.dispose();
    _termsTap.dispose();
    _privacyTap.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_busy || !(_form.currentState?.validate() ?? false)) return;
    if (!_terms) {
      setState(() => _error = 'Үйлчилгээний нөхцөл, нууцлалын бодлогыг зөвшөөрнө үү.');
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
    });
    final api = context.read<SurgaltApi>();
    final session = context.read<Session>();
    try {
      final r = await api.register(email: _email.text, password: _pass.text, displayName: _name.text, acceptTerms: _terms);
      TextInput.finishAutofillContext();
      await session.signIn(r.token, r.user);
    } catch (e) {
      if (mounted) setState(() => _error = errorText(e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return _AuthScaffold(children: [
      const _AuthHeader(),
      const SizedBox(height: 28),
      Text('Бүртгүүлэх', style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w700)),
      const SizedBox(height: 12),
      AutofillGroup(
        child: Form(
          key: _form,
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            TextFormField(
              controller: _name,
              textCapitalization: TextCapitalization.words,
              autofillHints: const [AutofillHints.name],
              textInputAction: TextInputAction.next,
              decoration: const InputDecoration(labelText: 'Нэр (заавал биш)'),
              validator: (v) => (v ?? '').trim().length > 80 ? 'Нэр 80 тэмдэгтээс ихгүй' : null,
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _email,
              keyboardType: TextInputType.emailAddress,
              autofillHints: const [AutofillHints.email],
              textInputAction: TextInputAction.next,
              decoration: const InputDecoration(labelText: 'Имэйл'),
              validator: _emailValidator,
            ),
            const SizedBox(height: 12),
            _PasswordField(
              controller: _pass,
              label: 'Нууц үг',
              newPassword: true,
              validator: (v) {
                final n = (v ?? '').length;
                if (n < 6) return 'Дор хаяж 6 тэмдэгт';
                if (n > 72) return 'Нууц үг 72 тэмдэгтээс ихгүй';
                return null;
              },
            ),
            const SizedBox(height: 12),
            _PasswordField(
              controller: _pass2,
              label: 'Нууц үг давтах',
              newPassword: true,
              onSubmitted: (_) => _submit(),
              validator: (v) => v != _pass.text ? 'Нууц үг таарахгүй байна' : null,
            ),
          ]),
        ),
      ),
      const SizedBox(height: 8),
      CheckboxListTile(
        value: _terms,
        onChanged: (v) => setState(() => _terms = v ?? false),
        controlAffinity: ListTileControlAffinity.leading,
        contentPadding: EdgeInsets.zero,
        title: Text.rich(TextSpan(children: [
          TextSpan(
            text: 'Үйлчилгээний нөхцөл',
            style: TextStyle(color: cs.primary, decoration: TextDecoration.underline),
            recognizer: _termsTap,
          ),
          const TextSpan(text: ', '),
          TextSpan(
            text: 'нууцлалын бодлогыг',
            style: TextStyle(color: cs.primary, decoration: TextDecoration.underline),
            recognizer: _privacyTap,
          ),
          const TextSpan(text: ' уншиж, зөвшөөрч байна'),
        ])),
      ),
      if (_error != null) ...[
        const SizedBox(height: 8),
        _Banner(text: _error!, color: cs.error, icon: Icons.error_outline),
      ],
      const SizedBox(height: 16),
      FilledButton(
        onPressed: _busy ? null : _submit,
        child: _busy
            ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2))
            : const Text('Бүртгүүлэх'),
      ),
      const SizedBox(height: 12),
      TextButton(onPressed: () => context.go('/login'), child: const Text('Бүртгэлтэй юу? Нэвтрэх')),
    ]);
  }
}

class _Banner extends StatelessWidget {
  const _Banner({required this.text, required this.color, required this.icon});
  final String text;
  final Color color;
  final IconData icon;
  @override
  Widget build(BuildContext context) => Semantics(
        liveRegion: true,
        child: Container(
          margin: const EdgeInsets.only(bottom: 4),
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(color: color.withValues(alpha: .1), borderRadius: BorderRadius.circular(12)),
          child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Icon(icon, color: color, size: 20),
            const SizedBox(width: 8),
            Expanded(child: Text(text, style: TextStyle(color: color))),
          ]),
        ),
      );
}

/// Нөхцөл шинэчлэгдсэн (consent_needed): зөвшөөрүүлнэ. Хувилбар зөрвөл (409) вэбийн зөвшөөрлийн цонх руу.
Future<void> showConsentDialog(BuildContext context) async {
  final api = context.read<SurgaltApi>();
  final session = context.read<Session>();
  await showDialog<void>(
    context: context,
    barrierDismissible: false,
    builder: (c) => AlertDialog(
      title: const Text('Үйлчилгээний нөхцөл шинэчлэгдлээ'),
      content: const Text(
          'surgalt.mn-ийн үйлчилгээний нөхцөл, нууцлалын бодлого шинэчлэгдсэн байна. Үргэлжлүүлэхийн тулд уншиж, зөвшөөрнө үү.'),
      actions: [
        TextButton(
          onPressed: () => openWeb(c, '/terms', title: 'Үйлчилгээний нөхцөл'),
          child: const Text('Унших'),
        ),
        BusyButton(
          onPressed: () async {
            try {
              final me = await api.consent();
              await session.updateUser(me);
              if (c.mounted) Navigator.pop(c);
            } catch (e) {
              if (!c.mounted) return;
              Navigator.pop(c);
              showSnack(context, errorText(e), error: true);
              openWeb(context, '/', title: 'surgalt.mn'); // вэбийн зөвшөөрлийн цонх
            }
          },
          child: const Text('Зөвшөөрч байна'),
        ),
      ],
    ),
  );
}
