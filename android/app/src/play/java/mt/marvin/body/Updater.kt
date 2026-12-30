package mt.marvin.body

import android.app.Activity
import android.content.Context
import com.google.android.play.core.appupdate.AppUpdateManagerFactory
import com.google.android.play.core.appupdate.AppUpdateOptions
import com.google.android.play.core.install.model.AppUpdateType
import com.google.android.play.core.install.model.UpdateAvailability
import java.util.concurrent.Executor

/** The Google Play version: Play itself downloads and installs, in its own screen over the app. Only runs when you tap the button. */
object Updater {
    fun current(c: Context): Long = c.packageManager.getPackageInfo(c.packageName, 0).longVersionCode

    /** tell: a number up to 100 for progress, or a text to show. */
    fun run(a: Activity, @Suppress("UNUSED_PARAMETER") work: Executor, tell: (String) -> Unit) {
        val play = AppUpdateManagerFactory.create(a)
        play.appUpdateInfo
            .addOnSuccessListener { info ->
                val now = info.updateAvailability()
                if (now != UpdateAvailability.UPDATE_AVAILABLE && now != UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS) {
                    tell("You have the newest version")
                } else {
                    tell("100")
                    play.startUpdateFlow(info, a, AppUpdateOptions.newBuilder(AppUpdateType.IMMEDIATE).build())
                        .addOnFailureListener { tell("Google Play couldn't start the update. Try again.") }
                }
            }
            .addOnFailureListener { tell("Couldn't check with Google Play. Are you online?") }
    }
}
