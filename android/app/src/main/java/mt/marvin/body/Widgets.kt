package mt.marvin.body

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.res.ColorStateList
import android.util.SizeF
import android.view.View
import android.widget.RemoteViews
import org.json.JSONException
import org.json.JSONObject
import java.time.LocalDate
import java.time.ZoneId
import java.util.Locale

/** What the widgets say, worked out from the few numbers the page leaves behind. A new day starts at zero without opening the app. */
class Glance(text: String, private val today: String) {
    private val o = try { JSONObject(text) } catch (e: JSONException) { JSONObject() }
    val ready = o.has("k")
    val green = o.optBoolean("green")
    fun target(x: String) = o.optInt(x)
    fun eaten(x: String) = if (o.optString("d") == today) o.optInt("e$x") else 0
    val left get() = target("k") - eaten("k")

    /** Big and small line of the weight widget, and whether today is done. */
    val weighed = o.optString("wd") == today
    val weight get() = (if (o.optString("wk") == "") "Weight" else "${o.optString("wk")} kg") to (if (weighed) "Logged today" else "Tap to log")

    /** Title and small line of the workout widget. */
    val workout: Pair<String, String> get() {
        val w = o.optJSONObject("w")
        return when {
            o.optString("live") != "" -> o.optString("live") to "In progress, tap to continue"
            w == null -> "Training" to "Tap to set up your plan"
            o.optString("last") == today -> "Done for today" to "Next: ${w.optString("n")}"
            else -> w.optString("n") to "Next up: ${w.optInt("ex")} exercises, ${w.optInt("sets")} sets"
        }
    }
}

object Widgets {
    val KINDS = mapOf("today" to TodayWidget::class.java, "add" to AddWidget::class.java, "train" to WorkoutWidget::class.java, "weight" to WeightWidget::class.java)
    private fun num(n: Int) = String.format(Locale.UK, "%,d", n)

    fun store(c: Context) = Store(c.filesDir, "widget.json")

    fun refresh(c: Context) {
        val m = AppWidgetManager.getInstance(c)
        val g = Glance(store(c).load(), LocalDate.now().toString())
        var any = false
        for ((kind, cls) in KINDS) {
            val ids = m.getAppWidgetIds(ComponentName(c, cls))
            if (ids.isEmpty()) continue
            any = true
            m.updateAppWidget(ids, when (kind) {
                "today" -> RemoteViews(mapOf(SizeF(100f, 90f) to today(c, g, R.layout.widget_today_small), SizeF(230f, 110f) to today(c, g, R.layout.widget_today)))
                "add" -> RemoteViews(c.packageName, R.layout.widget_add).apply { tint(c, g, R.id.plus); setOnClickPendingIntent(android.R.id.background, go(c, "add")) }
                "weight" -> RemoteViews(c.packageName, R.layout.widget_weight).apply {
                    val (a, b) = g.weight
                    setTextViewText(R.id.name, a); setTextViewText(R.id.info, b); tint(c, g, R.id.icon)
                    setImageViewResource(R.id.icon, if (g.weighed) R.drawable.w_done else R.drawable.w_scale)
                    setOnClickPendingIntent(android.R.id.background, go(c, "weight"))
                }
                else -> RemoteViews(c.packageName, R.layout.widget_workout).apply {
                    val (a, b) = g.workout
                    setTextViewText(R.id.name, a); setTextViewText(R.id.info, b); tint(c, g, R.id.icon)
                    setOnClickPendingIntent(android.R.id.background, go(c, "train"))
                }
            })
        }
        // Just after midnight, but it never wakes the phone for it.
        if (any) c.getSystemService(AlarmManager::class.java).set(AlarmManager.RTC,
            LocalDate.now().plusDays(1).atStartOfDay(ZoneId.systemDefault()).toInstant().toEpochMilli() + 5000,
            PendingIntent.getBroadcast(c, 9, Intent(c, TodayWidget::class.java).setAction(REFRESH), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
    }

    private fun today(c: Context, g: Glance, layout: Int) = RemoteViews(c.packageName, layout).apply {
        setTextViewText(R.id.left, if (g.ready) num(Math.abs(g.left)) else "Fitness")
        setTextViewText(R.id.label, if (!g.ready) "Open the app to start" else if (g.left < 0) "kcal over" else "kcal left")
        for ((k, text, bar) in listOf(Triple("p", R.id.p, R.id.pbar), Triple("c", R.id.c, R.id.cbar), Triple("f", R.id.f, R.id.fbar))) {
            if (layout == R.layout.widget_today_small && k != "p") continue
            setTextViewText(text, "${g.eaten(k)} of ${g.target(k)} g")
            setProgressBar(bar, maxOf(1, g.target(k)), minOf(g.eaten(k), g.target(k)), false)
        }
        setViewVisibility(R.id.macros, if (g.ready) View.VISIBLE else View.GONE)
        tint(c, g, R.id.plus)
        setOnClickPendingIntent(R.id.plus, go(c, "add"))
        setOnClickPendingIntent(android.R.id.background, go(c, "today"))
    }

    private fun RemoteViews.tint(c: Context, g: Glance, id: Int) =
        setColorStateList(id, "setBackgroundTintList", ColorStateList.valueOf(c.getColor(if (g.green) R.color.w_green else R.color.accent)))

    private fun go(c: Context, where: String) = PendingIntent.getActivity(c, KINDS.keys.indexOf(where) + 1,
        Intent(c, MainActivity::class.java).setAction("mt.marvin.body.GO").putExtra("go", where), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

    const val REFRESH = "mt.marvin.body.REFRESH"
}

abstract class BodyWidget : AppWidgetProvider() {
    override fun onReceive(c: Context, i: Intent) { super.onReceive(c, i); if (i.action == Widgets.REFRESH) Widgets.refresh(c) }
    override fun onUpdate(c: Context, m: AppWidgetManager, ids: IntArray) = Widgets.refresh(c)
}
class TodayWidget : BodyWidget()
class AddWidget : BodyWidget()
class WorkoutWidget : BodyWidget()
class WeightWidget : BodyWidget()
