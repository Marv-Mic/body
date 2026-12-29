package mt.marvin.body

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.ImageDecoder
import android.graphics.drawable.GradientDrawable
import android.media.AudioManager
import android.media.ToneGenerator
import android.util.Base64
import android.view.Gravity
import android.view.View
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageCapture
import androidx.camera.core.ImageCaptureException
import androidx.camera.core.Preview
import androidx.camera.core.resolutionselector.AspectRatioStrategy
import androidx.camera.core.resolutionselector.ResolutionSelector
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleOwner
import androidx.lifecycle.LifecycleRegistry
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.IOException
import java.time.LocalDate
import java.util.concurrent.Executors

/**
 * Progress photos. They live in the app's own private folder on this phone: not in the gallery, not in the synced data,
 * not in the saved copy, not in any cloud backup. One photo per pose per day, named by both.
 */
class Shots(filesDir: File) {
    private val dir = File(filesDir, "progress").apply { mkdirs() }
    private val wait = File(dir, "later")

    init { empty() }

    private fun file(name: String, small: Boolean = false): File {
        require(name.matches(NAME)); return File(dir, name + if (small) ".s.jpg" else ".jpg")
    }
    fun names(): List<String> = (dir.list() ?: emptyArray()).filter { it.endsWith(".jpg") && !it.endsWith(".s.jpg") }.map { it.removeSuffix(".jpg") }.filter { it.matches(NAME) }.sorted()
    fun list(): String = JSONObject().put("all", JSONArray(names())).put("later", try { wait.readText() } catch (e: IOException) { "" }).toString()
    fun later(day: String) { if (day.matches(DAY)) try { wait.writeText(day) } catch (e: IOException) { } }
    fun image(name: String, small: Boolean): String = try {
        val f = file(name, small).takeIf { it.exists() } ?: file(name)
        "data:image/jpeg;base64," + Base64.encodeToString(f.readBytes(), Base64.NO_WRAP)
    } catch (e: IOException) { "" }

    /** The one before today's, to line up with. */
    fun last(pose: String): File? = names().lastOrNull { it.endsWith("-$pose") && !it.startsWith(LocalDate.now().toString()) }?.let { file(it) }

    /** Written next to the old one first, so a full phone can't leave half a photo. */
    fun keep(pic: Bitmap, pose: String) {
        val name = "${LocalDate.now()}-$pose"
        val k = 480.0 / maxOf(pic.width, pic.height)
        val little = Bitmap.createScaledBitmap(pic, (pic.width * k).toInt().coerceAtLeast(1), (pic.height * k).toInt().coerceAtLeast(1), true)
        for ((b, f) in listOf(pic to file(name), little to file(name, true))) {
            val part = File(dir, "part")
            part.outputStream().use { if (!b.compress(Bitmap.CompressFormat.JPEG, 88, it)) throw IOException("compress"); it.fd.sync() }
            if (!part.renameTo(f)) throw IOException("rename")
        }
    }

    /** Set aside so Undo works, gone for good at the next delete or the next start of the app. */
    fun drop(name: String) { empty(); for (s in listOf(false, true)) file(name, s).let { it.renameTo(File(dir, it.name + ".bin")) } }
    fun back() { dir.listFiles()?.filter { it.name.endsWith(".bin") }?.forEach { it.renameTo(File(dir, it.name.removeSuffix(".bin"))) } }
    private fun empty() { dir.listFiles()?.filter { it.name.endsWith(".bin") || it.name == "part" }?.forEach { it.delete() } }

    companion object {
        private val NAME = Regex("\\d{4}-\\d{2}-\\d{2}-(front|side|back)")
        private val DAY = Regex("\\d{4}-\\d{2}-\\d{2}")
        /** Upright and smaller. A new picture, so place, time and phone details are gone. */
        fun open(f: File): Bitmap = ImageDecoder.decodeBitmap(ImageDecoder.createSource(f)) { d, info, _ ->
            val k = minOf(1.0, 1600.0 / maxOf(info.size.width, info.size.height))
            d.setTargetSize((info.size.width * k).toInt().coerceAtLeast(1), (info.size.height * k).toInt().coerceAtLeast(1))
            d.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
        }
    }
}

/** The camera for progress photos: put the phone down, tap, step back. Front, side and back, one after the other. */
@SuppressLint("ViewConstructor")
class Poser(private val act: Activity, private val shots: Shots, private val photo: File, private val closed: (saved: Int, failed: Boolean) -> Unit) : FrameLayout(act), LifecycleOwner {
    private val life = LifecycleRegistry(this)
    override val lifecycle: Lifecycle get() = life
    private val work = Executors.newSingleThreadExecutor()
    private val prefs = act.getSharedPreferences("poser", Context.MODE_PRIVATE)
    private val view = PreviewView(act).apply { scaleType = PreviewView.ScaleType.FIT_CENTER; implementationMode = PreviewView.ImplementationMode.COMPATIBLE }
    private val ghost = image().apply { alpha = .32f }
    private val review = image().apply { setBackgroundColor(Color.BLACK) }
    private val count = text(120f, true).apply { setShadowLayer(24f, 0f, 0f, Color.BLACK) }
    private val title = text(18f, true)
    private val tip = text(15f, false)
    private val secs = button("") { wait = when (wait) { 10 -> 20; 20 -> 5; else -> 10 }; prefs.edit().putInt("wait", wait).apply(); texts() }
    private val old = button("") { trace = !trace; texts() }
    private val skip = button("Skip") { next() }
    private val round = View(act).apply {
        background = GradientDrawable().apply { shape = GradientDrawable.OVAL; setColor(Color.WHITE); setStroke(dp(4), 0xFF9AA3AE.toInt()) }
        contentDescription = "Start the timer"; setOnClickListener { if (left > 0) stop() else begin() }
    }
    private val live = LinearLayout(act)
    private val done = LinearLayout(act)
    private var provider: ProcessCameraProvider? = null
    private var capture: ImageCapture? = null
    private var tone: ToneGenerator? = null
    private var pic: Bitmap? = null
    private var at = 0
    private var wait = prefs.getInt("wait", 10)
    private var left = 0
    private var trace = true
    private var self = true
    private var busy = false
    private var gone = false
    private var saved = 0

    init {
        setBackgroundColor(Color.BLACK); isClickable = true; keepScreenOn = true
        for (v in listOf(view, ghost, review)) addView(v, LayoutParams(-1, -1))
        addView(count, LayoutParams(-1, -2, Gravity.CENTER))
        addView(LinearLayout(act).apply {
            orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; setPadding(dp(20), dp(14), dp(20), dp(14)); setBackgroundColor(0xB3000000.toInt())
            addView(title); addView(tip)
        }, LayoutParams(-1, -2, Gravity.TOP))
        val small = row(old, secs, skip)
        val big = LinearLayout(act).apply {
            gravity = Gravity.CENTER; setPadding(0, dp(14), 0, 0)
            addView(button("Close") { finish(false) }, LinearLayout.LayoutParams(0, dp(52), 1f))
            addView(round, LinearLayout.LayoutParams(dp(72), dp(72)).apply { setMargins(dp(18), 0, dp(18), 0) })
            addView(button("Flip") { if (left == 0 && !busy) { self = !self; bind() } }, LinearLayout.LayoutParams(0, dp(52), 1f))
        }
        live.apply { orientation = LinearLayout.VERTICAL; addView(small); addView(big) }
        done.apply { addView(row(button("Again") { again() }, button("Keep it", true) { keep() })) ; getChildAt(0).layoutParams = LinearLayout.LayoutParams(-1, -2) }
        addView(FrameLayout(act).apply { setPadding(dp(16), dp(14), dp(16), dp(20)); setBackgroundColor(0xB3000000.toInt()); addView(live, LayoutParams(-1, -2)); addView(done, LayoutParams(-1, -2)) }, LayoutParams(-1, -2, Gravity.BOTTOM))
        life.currentState = Lifecycle.State.CREATED
        tone = try { ToneGenerator(AudioManager.STREAM_MUSIC, 90) } catch (e: RuntimeException) { null }
        pose(); start()
    }

    fun live(on: Boolean) { if (gone) return; if (!on) stop(); life.currentState = if (on) Lifecycle.State.RESUMED else Lifecycle.State.CREATED }

    fun finish(failed: Boolean) {
        if (gone) return
        stop(); gone = true
        provider?.unbindAll(); life.currentState = Lifecycle.State.DESTROYED
        tone?.release(); photo.delete(); work.shutdown()
        (parent as? android.view.ViewGroup)?.removeView(this)
        closed(saved, failed)
    }

    private fun start() {
        val w = ProcessCameraProvider.getInstance(act)
        w.addListener({ if (!gone) try { provider = w.get(); life.currentState = Lifecycle.State.RESUMED; bind() } catch (e: Exception) { finish(true) } }, act.mainExecutor)
    }

    private fun bind() {
        val p = provider ?: return
        val shape = { ResolutionSelector.Builder().setAspectRatioStrategy(AspectRatioStrategy.RATIO_4_3_FALLBACK_AUTO_STRATEGY).build() }
        try {
            if (self && !p.hasCamera(CameraSelector.DEFAULT_FRONT_CAMERA)) self = false
            val pre = Preview.Builder().setResolutionSelector(shape()).build().apply { setSurfaceProvider(view.surfaceProvider) }
            val cap = ImageCapture.Builder().setResolutionSelector(shape()).build()
            p.unbindAll()
            p.bindToLifecycle(this, if (self) CameraSelector.DEFAULT_FRONT_CAMERA else CameraSelector.DEFAULT_BACK_CAMERA, pre, cap)
            capture = cap; ghost.scaleX = if (self) -1f else 1f      // the front camera shows him as in a mirror
        } catch (e: Exception) { finish(true) }
    }

    private fun pose() {
        pic = null; review.setImageDrawable(null); busy = false; ghost.setImageDrawable(null)
        val i = at; shots.last(POSES[i])?.let { f -> work.execute { val b = try { Shots.open(f) } catch (e: IOException) { null }; act.runOnUiThread { if (!gone && at == i) { ghost.setImageBitmap(b); texts() } } } }
        texts()
    }

    private fun texts() {
        val on = pic != null
        title.text = "${listOf("From the front", "From the side", "From the back")[at]}, ${at + 1} of 3"
        tip.text = when {
            on -> "Happy with it?"
            left > 0 -> "Tap the button to stop"
            ghost.drawable != null && trace -> "Line up with your last photo, the faint one"
            else -> "Put the phone at waist height, tap the button and step back until all of you fits"
        }
        secs.text = "$wait seconds"; old.text = if (trace) "Hide last" else "Show last"
        old.visibility = if (ghost.drawable == null) GONE else VISIBLE
        ghost.visibility = if (trace && !on) VISIBLE else GONE
        review.visibility = if (on) VISIBLE else GONE; live.visibility = if (on) GONE else VISIBLE; done.visibility = if (on) VISIBLE else GONE
        count.visibility = if (left > 0) VISIBLE else GONE; count.text = "$left"
        skip.text = if (at == 2) "Skip, done" else "Skip"
    }

    private val tick = object : Runnable { override fun run() {
        if (gone || left == 0) return
        left--; texts()
        if (left == 0) return snap()
        if (left <= 3) tone?.startTone(ToneGenerator.TONE_PROP_BEEP, 120)
        postDelayed(this, 1000)
    } }
    private fun begin() { if (busy || capture == null) return; left = wait; texts(); postDelayed(tick, 1000) }
    private fun stop() { removeCallbacks(tick); if (left > 0) { left = 0; texts() } }

    private fun snap() {
        val c = capture ?: return; busy = true
        photo.parentFile?.mkdirs(); photo.delete()
        c.takePicture(ImageCapture.OutputFileOptions.Builder(photo).build(), act.mainExecutor, object : ImageCapture.OnImageSavedCallback {
            override fun onImageSaved(r: ImageCapture.OutputFileResults) {
                if (gone) { photo.delete(); return }
                tone?.startTone(ToneGenerator.TONE_PROP_ACK, 300)      // he may be facing away
                work.execute {
                    val b = try { Shots.open(photo) } catch (e: IOException) { null }
                    photo.delete()
                    act.runOnUiThread { if (!gone) { busy = false; if (b == null) bad() else { pic = b; review.setImageBitmap(b); texts() } } }
                }
            }
            override fun onError(e: ImageCaptureException) { photo.delete(); if (!gone) { busy = false; bad() } }
        })
    }
    private fun bad() { tip.text = "That didn't work. Try again." }
    private fun again() { if (!busy) { pic = null; review.setImageDrawable(null); texts() } }
    private fun keep() {
        val b = pic ?: return; if (busy) return
        busy = true; val p = POSES[at]
        work.execute {
            val ok = try { shots.keep(b, p); true } catch (e: IOException) { false }
            act.runOnUiThread { if (!gone) { if (ok) { saved++; next() } else { busy = false; tip.text = "Couldn't save it. Is the phone full?" } } }
        }
    }
    private fun next() { stop(); if (at == 2) finish(false) else { at++; pose() } }

    private fun row(vararg l: View) = LinearLayout(act).apply { l.forEachIndexed { i, v -> addView(v, LinearLayout.LayoutParams(0, dp(48), 1f).apply { if (i > 0) marginStart = dp(8) }) } }
    private fun dp(n: Int) = (n * act.resources.displayMetrics.density).toInt()
    private fun image() = ImageView(act).apply { scaleType = ImageView.ScaleType.FIT_CENTER }
    private fun text(size: Float, bold: Boolean) = TextView(act).apply { textSize = size; setTextColor(Color.WHITE); gravity = Gravity.CENTER; if (bold) setTypeface(typeface, android.graphics.Typeface.BOLD) }
    private fun button(t: String, main: Boolean = false, go: () -> Unit) = text(15f, true).apply {
        text = t; if (main) setTextColor(Color.BLACK); background = GradientDrawable().apply { cornerRadius = dp(26).toFloat(); setColor(if (main) Color.WHITE else 0x33FFFFFF) }; setOnClickListener { go() }
    }
    companion object { private val POSES = listOf("front", "side", "back") }
}
