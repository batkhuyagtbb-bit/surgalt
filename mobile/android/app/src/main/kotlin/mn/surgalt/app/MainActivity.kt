package mn.surgalt.app

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        createNotificationChannel()
    }

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, SYSTEM_CHANNEL).setMethodCallHandler { call, result ->
            when (call.method) {
                "openNotificationSettings" -> result.success(openNotificationSettings())
                else -> result.notImplemented()
            }
        }
    }

    // Push-ийн суваг: сервер `android.notification.channel_id = "surgalt_default"` илгээдэг, манифестын
    // default_notification_channel_id ч мөн энэ. Нэвтэрч push бүртгэхээс өмнө апп заавал нээгддэг тул энд үүсгэхэд хангалттай.
    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val manager = getSystemService(NotificationManager::class.java) ?: return
        val channel = NotificationChannel(
            getString(R.string.default_notification_channel_id),
            getString(R.string.default_notification_channel_name),
            NotificationManager.IMPORTANCE_HIGH,
        )
        channel.description = getString(R.string.default_notification_channel_description)
        manager.createNotificationChannel(channel)
    }

    // Профайлын «Мэдэгдэл → Тохиргоо нээх»: апп-ын мэдэгдлийн тохиргоо, болохгүй бол апп-ын мэдээллийн хуудас.
    private fun openNotificationSettings(): Boolean {
        val details = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", packageName, null))
        val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName)
        } else {
            details
        }
        return try {
            startActivity(intent)
            true
        } catch (e: Exception) {
            try {
                startActivity(details)
                true
            } catch (e2: Exception) {
                false
            }
        }
    }

    companion object {
        private const val SYSTEM_CHANNEL = "mn.surgalt.app/system"
    }
}
