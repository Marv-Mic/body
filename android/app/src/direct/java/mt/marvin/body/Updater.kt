package mt.marvin.body

import android.app.Activity
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executor
import android.widget.Toast

/** Checks the GitHub release for a newer build and installs it in place. Only runs when you tap the button. */
object Updater {
    private const val BASE = "https://github.com/Marv-Mic/body/releases/download/latest/"

    private fun open(url: String): HttpURLConnection {
        val con = URL(url).openConnection() as HttpURLConnection
        con.instanceFollowRedirects = true
        con.connectTimeout = 10000
        con.readTimeout = 30000
        return con
    }

    fun current(c: Context): Long = c.packageManager.getPackageInfo(c.packageName, 0).longVersionCode

    /** Newest build number on GitHub, or null if it can't be read. */
    fun latest(): Long? = try {
        val con = open(BASE + "version.txt")
        try { con.inputStream.bufferedReader().use { it.readText().trim().toLong() } } finally { con.disconnect() }
    } catch (e: Exception) { null }

    /** tell: a number up to 100 for progress, or a text to show. */
    fun run(c: Activity, work: Executor, tell: (String) -> Unit) = work.execute {
        val new = latest()
        when {
            new == null -> tell("Couldn't check. Are you online?")
            new <= current(c) -> tell("You have the newest version")
            else -> try { install(c) { tell("$it") } } catch (e: Exception) { tell("The download failed. Try again.") }
        }
    }

    /** Run in the background. Downloads the APK, telling how far it is (0 to 100), and hands it to Android's installer. */
    fun install(c: Context, step: (Int) -> Unit) {
        val installer = c.packageManager.packageInstaller
        val params = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL)
        params.setAppPackageName(c.packageName)
        params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED)
        val id = installer.createSession(params)
        try { installer.openSession(id).use { session ->
            val con = open(BASE + "body.apk")
            try {
                val size = con.contentLengthLong
                con.inputStream.use { input ->
                    session.openWrite("app.apk", 0, -1).use { out ->
                        val buf = ByteArray(64 * 1024)
                        var got = 0L
                        var last = -1
                        while (true) {
                            val n = input.read(buf)
                            if (n < 0) break
                            out.write(buf, 0, n)
                            got += n
                            val now = if (size > 0) (got * 100 / size).toInt() else 0
                            if (now != last) { last = now; step(now) }
                        }
                        if (size > 0 && got != size) throw java.io.IOException("cut off")
                        session.fsync(out)
                    }
                }
            } finally { con.disconnect() }
            val pi = PendingIntent.getBroadcast(c, 20, Intent(c, UpdateReceiver::class.java),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE)
            step(100)
            session.commit(pi.intentSender)
        } } catch (e: Exception) {
            try { installer.abandonSession(id) } catch (_: Exception) {}
            throw e
        }
    }
}

/** Gets the installer's result; if Android wants a confirmation tap, shows it. */
class UpdateReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        when (i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)) {
            PackageInstaller.STATUS_PENDING_USER_ACTION -> {
                @Suppress("DEPRECATION")
                val confirm = i.getParcelableExtra<Intent>(Intent.EXTRA_INTENT) ?: return
                confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                try { c.startActivity(confirm) } catch (_: Exception) {}
            }
            PackageInstaller.STATUS_SUCCESS -> Toast.makeText(c, "Fitness updated", Toast.LENGTH_LONG).show()
            else -> Toast.makeText(c, "Update failed: " + (i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE) ?: "unknown"), Toast.LENGTH_LONG).show()
        }
    }
}
