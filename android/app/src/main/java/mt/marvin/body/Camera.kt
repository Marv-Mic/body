package mt.marvin.body

import android.annotation.SuppressLint
import android.app.Activity
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.VibrationEffect
import android.os.Vibrator
import android.util.Size
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageCapture
import androidx.camera.core.ImageCaptureException
import androidx.camera.core.ImageProxy
import androidx.camera.core.Preview
import androidx.camera.core.resolutionselector.AspectRatioStrategy
import androidx.camera.core.resolutionselector.ResolutionSelector
import androidx.camera.core.resolutionselector.ResolutionStrategy
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleOwner
import androidx.lifecycle.LifecycleRegistry
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.Text
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import org.json.JSONObject
import java.io.File
import java.util.concurrent.Executors

/**
 * The camera inside the app. It reads what it sees a few times a second and asks the page if that is good enough;
 * if so it moves on by itself. Nothing is stored or sent: the looks are only read, on the phone.
 */
@SuppressLint("ViewConstructor", "ClickableViewAccessibility")
class Camera(
    private val act: Activity,
    private val photo: File,
    private val ask: (step: String, seen: JSONObject, answer: (JSONObject) -> Unit) -> Unit,
    private val took: (step: String) -> Unit,
    private val shot: (step: String) -> Unit,
    private val failed: (step: String) -> Unit,
    private val closed: () -> Unit
) : FrameLayout(act), LifecycleOwner {
    private val life = LifecycleRegistry(this)
    override val lifecycle: Lifecycle get() = life
    private val reader = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
    private val eyes = Executors.newSingleThreadExecutor()
    private val view = PreviewView(act).apply { scaleType = PreviewView.ScaleType.FIT_CENTER; implementationMode = PreviewView.ImplementationMode.COMPATIBLE }
    private val frame = View(act)
    private val title = text(17f, true)
    private val tip = text(15f, false)
    private val light = button("Light") { lit = !lit; cam?.cameraControl?.enableTorch(lit) }
    private var cam: androidx.camera.core.Camera? = null
    private var capture: ImageCapture? = null
    private var provider: ProcessCameraProvider? = null
    private var see: ImageAnalysis? = null
    private var lit = false
    private var zoom = 1f
    private var pause = false
    private var gone = false
    var step = ""; private set

    init {
        setBackgroundColor(Color.BLACK)
        isClickable = true      // taps never fall through to the page
        addView(view, LayoutParams(-1, -1))
        addView(frame, LayoutParams(-1, -1))
        val top = LinearLayout(act).apply {
            orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; setPadding(dp(20), dp(14), dp(20), dp(14)); setBackgroundColor(0xB3000000.toInt())
            addView(title); addView(tip)
        }
        addView(top, LayoutParams(-1, -2, Gravity.TOP))
        val round = View(act).apply {
            background = GradientDrawable().apply { shape = GradientDrawable.OVAL; setColor(Color.WHITE); setStroke(dp(4), 0xFF9AA3AE.toInt()) }
            contentDescription = "Take the picture myself"; setOnClickListener { snap() }
        }
        val row = LinearLayout(act).apply {
            gravity = Gravity.CENTER; setPadding(dp(16), dp(18), dp(16), dp(22)); setBackgroundColor(0xB3000000.toInt())
            addView(button("Close") { close(); closed() }, LinearLayout.LayoutParams(0, dp(52), 1f))
            addView(round, LinearLayout.LayoutParams(dp(68), dp(68)).apply { setMargins(dp(18), 0, dp(18), 0) })
            addView(light, LinearLayout.LayoutParams(0, dp(52), 1f))
        }
        addView(row, LayoutParams(-1, -2, Gravity.BOTTOM))
        view.setOnTouchListener { _, e -> if (e.action == MotionEvent.ACTION_UP) cam?.cameraControl?.startFocusAndMetering(androidx.camera.core.FocusMeteringAction.Builder(view.meteringPointFactory.createPoint(e.x, e.y)).build()); true }
        life.currentState = Lifecycle.State.CREATED
    }

    /** The white frame sits just inside the picture, clear of the texts above and the buttons below. */
    override fun onSizeChanged(w: Int, h: Int, ow: Int, oh: Int) {
        super.onSizeChanged(w, h, ow, oh)
        val gap = maxOf(0, (h - w * 4 / 3) / 2)
        post { frame.layoutParams = LayoutParams(-1, -1).apply { setMargins(dp(14), maxOf(gap + dp(14), dp(96)), dp(14), maxOf(gap + dp(14), dp(124))) } }
    }
    private fun postLate(go: () -> Unit) = android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(go, 1500)

    /** Opens the camera, or goes on to the next step if it is open already. */
    fun show(s: String) {
        step = s; pause = false
        title.text = if (s == "front") "Now the front of the pack" else "Nutrition label"
        say(if (s == "front") "Hold the name in the frame" else "Get the whole table in the frame")
        edge(false); setZoom(1f)
        if (provider == null) start()
    }

    fun say(t: String) { tip.text = t }
    /** After a photo he took himself that couldn't be used. */
    fun again(t: String) { say(t); pause = false }
    fun live(on: Boolean) { if (!gone) life.currentState = if (on) Lifecycle.State.RESUMED else Lifecycle.State.CREATED }

    fun close() {
        if (gone) return
        gone = true; pause = true
        provider?.unbindAll(); life.currentState = Lifecycle.State.DESTROYED
        see?.clearAnalyzer(); reader.close()
        postLate { eyes.shutdown() }      // a last look may still be on its way
        (parent as? android.view.ViewGroup)?.removeView(this)
    }

    private fun start() {
        val wait = ProcessCameraProvider.getInstance(act)
        wait.addListener({
            if (gone) return@addListener
            try {
                val p = wait.get(); provider = p
                val shape = ResolutionSelector.Builder().setAspectRatioStrategy(AspectRatioStrategy.RATIO_4_3_FALLBACK_AUTO_STRATEGY)
                val pre = Preview.Builder().setResolutionSelector(shape.build()).build().apply { setSurfaceProvider(view.surfaceProvider) }
                val see = ImageAnalysis.Builder().setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
                    .setResolutionSelector(ResolutionSelector.Builder().setAspectRatioStrategy(AspectRatioStrategy.RATIO_4_3_FALLBACK_AUTO_STRATEGY)
                        .setResolutionStrategy(ResolutionStrategy(Size(1920, 1440), ResolutionStrategy.FALLBACK_RULE_CLOSEST_LOWER_THEN_HIGHER)).build()).build()
                this.see = see; see.setAnalyzer(eyes) { read(it) }
                val cap = ImageCapture.Builder().setResolutionSelector(shape.build()).build()
                life.currentState = Lifecycle.State.RESUMED
                cam = try { p.bindToLifecycle(this, CameraSelector.DEFAULT_BACK_CAMERA, pre, see, cap).also { capture = cap } }
                    catch (e: IllegalArgumentException) { p.unbindAll(); p.bindToLifecycle(this, CameraSelector.DEFAULT_BACK_CAMERA, pre, see) }
                if (cam?.cameraInfo?.hasFlashUnit() != true) light.visibility = View.INVISIBLE
            } catch (e: Exception) { val s = step; close(); failed(s) }
        }, act.mainExecutor)
    }

    @androidx.annotation.OptIn(androidx.camera.core.ExperimentalGetImage::class)
    private fun read(p: ImageProxy) {
        val img = p.image; val s = step
        if (img == null || pause || gone) return p.close()
        val turn = p.imageInfo.rotationDegrees; val side = turn % 180 != 0
        val w = if (side) p.height else p.width; val h = if (side) p.width else p.height
        try {
            // The next look waits until the page has answered this one.
            reader.process(InputImage.fromMediaImage(img, turn)).addOnSuccessListener(act.mainExecutor) { t ->
                if (pause || gone || s != step) { p.close(); return@addOnSuccessListener }
                ask(s, words(t).put("w", w).put("h", h)) { a -> p.close(); answer(s, a) }
            }.addOnFailureListener(act.mainExecutor) { p.close() }
        } catch (e: Exception) { p.close() }
    }

    private fun answer(s: String, a: JSONObject) {
        if (gone || pause || s != step) return
        if (a.optInt("done") == 1) {
            pause = true; edge(true); say(if (s == "front") "Front of the pack read" else "Label read")
            act.getSystemService(Vibrator::class.java)?.vibrate(VibrationEffect.createOneShot(40, VibrationEffect.DEFAULT_AMPLITUDE))
            postDelayed({ if (!gone) took(s) }, 650)
            return
        }
        val hint = a.optString("hint"); if (hint.isNotEmpty()) say(if (a.optBoolean("bare")) "$hint. No table on it? Get the name in the frame and tap the round button." else hint)
        if (a.optBoolean("far") && zoom < 2.2f) setZoom(zoom * 1.2f)
    }

    /** His own tap on the round button: a full photo, for labels the live view can't make out. */
    private fun snap() {
        if (pause || gone) return
        val c = capture; val s = step
        if (c == null) { close(); return failed(s) }
        pause = true; say("Reading...")
        photo.parentFile?.mkdirs(); photo.delete()
        c.takePicture(ImageCapture.OutputFileOptions.Builder(photo).build(), act.mainExecutor, object : ImageCapture.OnImageSavedCallback {
            override fun onImageSaved(r: ImageCapture.OutputFileResults) { if (gone) photo.delete() else shot(s) }
            override fun onError(e: ImageCaptureException) { photo.delete(); if (!gone) again("That didn't work. Try again.") }
        })
    }

    private fun setZoom(z: Float) { zoom = z.coerceAtMost(cam?.cameraInfo?.zoomState?.value?.maxZoomRatio ?: z); cam?.cameraControl?.setZoomRatio(zoom) }
    private fun edge(ok: Boolean) { frame.background = GradientDrawable().apply { cornerRadius = dp(18).toFloat(); setStroke(dp(if (ok) 6 else 3), if (ok) 0xFF35C26B.toInt() else 0xCCFFFFFF.toInt()) } }
    private fun dp(n: Int) = (n * act.resources.displayMetrics.density).toInt()
    private fun text(size: Float, bold: Boolean) = TextView(act).apply { textSize = size; setTextColor(Color.WHITE); gravity = Gravity.CENTER; if (bold) setTypeface(typeface, android.graphics.Typeface.BOLD) }
    private fun button(t: String, go: () -> Unit) = text(16f, true).apply {
        text = t; background = GradientDrawable().apply { cornerRadius = dp(26).toFloat(); setColor(0x33FFFFFF) }; setOnClickListener { go() }
    }

    companion object {
        /** What the text reader saw, in the form the page works with. */
        fun words(text: Text): JSONObject {
            val words = org.json.JSONArray(); val lines = org.json.JSONArray(); val angles = ArrayList<Float>()
            for (block in text.textBlocks) for (line in block.lines) {
                angles.add(line.angle)
                line.cornerPoints?.let { lines.put(box(line.text, it)) }
                for (w in line.elements) w.cornerPoints?.let { words.put(box(w.text, it)) }
            }
            return JSONObject().put("words", words).put("lines", lines).put("angle", if (angles.isEmpty()) 0 else angles.sorted()[angles.size / 2].toDouble())
        }

        /** Size along the text's own direction, so a tilted photo still lines up. */
        private fun box(t: String, c: Array<android.graphics.Point>): JSONObject {
            val wide = Math.hypot((c[1].x - c[0].x).toDouble(), (c[1].y - c[0].y).toDouble())
            val high = Math.hypot((c[3].x - c[0].x).toDouble(), (c[3].y - c[0].y).toDouble())
            return JSONObject().put("t", t).put("x", c.sumOf { it.x } / 4.0 - wide / 2).put("y", c.sumOf { it.y } / 4.0 - high / 2).put("w", wide).put("h", high)
        }
    }
}
