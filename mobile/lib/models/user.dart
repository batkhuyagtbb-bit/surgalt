import '../core/json.dart';

/// `meView` (GET /api/me, нэвтрэлтийн хариу). Анхаар: бүх бүртгэл role:"teacher" — багшийн хэсгийг өгөгдлөөр
/// (миний сургалт байгаа эсэх) шийднэ.
class MeUser {
  MeUser({
    required this.id,
    required this.username,
    required this.email,
    required this.role,
    required this.displayName,
    required this.headline,
    required this.bio,
    required this.avatarUrl,
    required this.coverUrl,
    required this.subjects,
    required this.location,
    required this.consentNeeded,
    required this.isAdmin,
    required this.phone,
    required this.phoneVerified,
    required this.profileViews,
    required this.createdAt,
  });

  factory MeUser.fromJson(Json j) => MeUser(
        id: asString(j['id']),
        username: asString(j['username']),
        email: asString(j['email']),
        role: asString(j['role']),
        displayName: asString(j['display_name']),
        headline: asString(j['headline']),
        bio: asString(j['bio']),
        avatarUrl: asString(j['avatar_url']),
        coverUrl: asString(j['cover_url']),
        subjects: asStringList(j['subjects']),
        location: asString(j['location']),
        consentNeeded: asBool(j['consent_needed']),
        isAdmin: asBool(j['is_admin']),
        phone: asString(j['phone']),
        phoneVerified: asBool(j['phone_verified']),
        profileViews: asInt(j['profile_views']),
        createdAt: asDate(j['created_at']),
      );

  final String id;
  final String username;
  final String email;
  final String role;
  final String displayName;
  final String headline;
  final String bio;
  final String avatarUrl;
  final String coverUrl;
  final List<String> subjects;
  final String location;
  final bool consentNeeded;
  final bool isAdmin;
  final String phone;
  final bool phoneVerified;
  final int profileViews;
  final DateTime? createdAt;

  String get name => displayName.isNotEmpty ? displayName : username;
}

/// TeacherBrief / actor / TeacherRef: {id, username, display_name, headline, avatar_url}.
class PersonBrief {
  const PersonBrief({required this.id, required this.username, required this.displayName, this.headline = '', this.avatarUrl = ''});

  factory PersonBrief.fromJson(Json j) => PersonBrief(
        id: asString(j['id']),
        username: asString(j['username']),
        displayName: asString(j['display_name']),
        headline: asString(j['headline']),
        avatarUrl: asString(j['avatar_url']),
      );

  static PersonBrief? maybe(Object? v) => v is Map ? PersonBrief.fromJson(asMap(v)) : null;

  final String id;
  final String username;
  final String displayName;
  final String headline;
  final String avatarUrl;

  String get name => displayName.isNotEmpty ? displayName : username;
}
