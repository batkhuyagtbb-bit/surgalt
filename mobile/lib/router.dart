import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import 'core/page_observer.dart';
import 'core/session.dart';
import 'features/auth/auth_screens.dart';
import 'features/cards/flash_cards_screen.dart';
import 'features/chat/chat_screens.dart';
import 'features/course/course_screen.dart';
import 'features/home/home_screen.dart';
import 'features/lesson/lesson_screen.dart';
import 'features/notifications/notifications_screen.dart';
import 'features/profile/profile_screen.dart';
import 'features/home/qr_scan_screen.dart';
import 'features/search/search_screen.dart';
import 'features/shell/home_shell.dart';
import 'features/teacher/teacher_screens.dart';
import 'features/web/web_screen.dart';

/// Апп-ын замууд. Нэвтрээгүй бол /login руу; нэвтэрсэн бол /login, /register-ээс /home руу.
GoRouter buildRouter(Session session) {
  return GoRouter(
    initialLocation: '/home',
    observers: [pageObserver],
    refreshListenable: session,
    redirect: (context, state) {
      final loc = state.matchedLocation;
      final authPage = loc == '/login' || loc == '/register';
      final web = loc == '/web'; // нууц үг сэргээх, нөхцөл — нэвтрээгүй ч нээгдэнэ
      if (!session.isLoggedIn && !authPage && !web) return '/login';
      if (session.isLoggedIn && authPage) return '/home';
      return null;
    },
    routes: [
      GoRoute(path: '/login', builder: (_, _) => const LoginScreen()),
      GoRoute(path: '/register', builder: (_, _) => const RegisterScreen()),
      StatefulShellRoute.indexedStack(
        builder: (context, state, shell) => HomeShell(shell: shell),
        branches: [
          StatefulShellBranch(routes: [GoRoute(path: '/home', builder: (_, _) => const HomeScreen())]),
          StatefulShellBranch(routes: [GoRoute(path: '/search', builder: (_, _) => const SearchScreen())]),
          StatefulShellBranch(routes: [GoRoute(path: '/notifications', builder: (_, _) => const NotificationsScreen())]),
          StatefulShellBranch(routes: [GoRoute(path: '/chats', builder: (_, _) => const ChatListScreen())]),
          StatefulShellBranch(routes: [GoRoute(path: '/profile', builder: (_, _) => const ProfileScreen())]),
        ],
      ),
      GoRoute(path: '/scan', builder: (_, _) => const QrScanScreen()),
      GoRoute(
        path: '/course/:id',
        builder: (_, s) => CourseScreen(key: ValueKey('c-${s.pathParameters['id']}'), courseId: s.pathParameters['id']!),
      ),
      GoRoute(
        path: '/course/:id/lesson/:lid',
        builder: (_, s) => LessonScreen(
          key: ValueKey('l-${s.pathParameters['lid']}'),
          courseId: s.pathParameters['id']!,
          lessonId: s.pathParameters['lid']!,
          review: s.uri.queryParameters['review'] == '1',
        ),
      ),
      GoRoute(path: '/course/:id/chat', builder: (_, s) => CourseChatScreen(courseId: s.pathParameters['id']!)),
      GoRoute(
        path: '/chat/:conv',
        builder: (_, s) => ChatScreen(
          key: ValueKey('chat-${s.pathParameters['conv']}'),
          conversationId: s.pathParameters['conv']!,
          title: s.uri.queryParameters['t'],
        ),
      ),
      GoRoute(path: '/cards', builder: (_, _) => const FlashCardsScreen()),
      GoRoute(path: '/teacher/courses', builder: (_, _) => const TeacherCoursesScreen()),
      GoRoute(path: '/teacher/course/:id', builder: (_, s) => TeacherCourseScreen(courseId: s.pathParameters['id']!)),
      GoRoute(path: '/teacher/course/:id/journal', builder: (_, s) => JournalScreen(courseId: s.pathParameters['id']!)),
      GoRoute(path: '/teacher/course/:id/notes', builder: (_, s) => NotesStatsScreen(courseId: s.pathParameters['id']!)),
      GoRoute(
        path: '/web',
        builder: (_, s) => WebScreen(path: s.uri.queryParameters['u'] ?? '/', title: s.uri.queryParameters['t']),
      ),
    ],
  );
}
