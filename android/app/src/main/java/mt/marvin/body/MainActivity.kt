package mt.marvin.body

import android.Manifest
import android.content.pm.PackageManager
import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.appwidget.AppWidgetManager
import android.content.ActivityNotFoundException
import android.content.ComponentName
import android.content.Intent
import android.graphics.Color
import android.graphics.Bitmap
import android.graphics.ImageDecoder
import android.net.Uri
import android.os.Bundle
import android.provider.MediaStore
import android.text.InputType
import android.util.Base64
import android.view.View
import android.view.WindowManager
import android.widget.EditText
import android.widget.FrameLayout
import android.view.WindowInsetsController
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.core.content.FileProvider
import com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions
import com.google.mlkit.vision.codescanner.GmsBarcodeScanning
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.concurrent.Executors

/** Shows the app's own page and does what a page can't: camera, barcode, files, updates. */
class MainActivity : Activity() {
    private lateinit var web: WebView
    private lateinit var store: Store
    private val work = Executors.newSingleThreadExecutor()
    private val asking = Executors.newSingleThreadExecutor()      // a slow answer never holds up the rest
    private lateinit var vault: Vault
    private lateinit var cloud: Cloud
    private lateinit var marks: Store
    private val syncing = Executors.newSingleThreadExecutor()
    private val plates by lazy { File(filesDir, "plates").apply { mkdirs() } }
    private val photo get() = File(cacheDir, "label/label.jpg")
    private var ready = false
    private val waiting = ArrayList<String>()
    private var copy: String? = null
    private val mic by lazy { Mic(this, { js("heard", it) }, { js("micEnd", it) }) }

    @SuppressLint("SetJavaScriptEnabled", "JavascriptInterface")
    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        store = Store(filesDir)
        vault = Vault(filesDir)
        cloud = Cloud(assets.open("cloud.json").bufferedReader().use { it.readText() }, Vault(filesDir, "account.key"))
        marks = Store(filesDir, "sync.json")
        web = WebView(this)
        web.setBackgroundColor(getColor(R.color.bg))
        web.isVerticalScrollBarEnabled = false
        web.settings.javaScriptEnabled = true
        web.settings.allowContentAccess = false
        web.settings.blockNetworkLoads = true      // the page itself can never go online
        web.settings.textZoom = 100
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest) = true
            override fun onPageFinished(v: WebView, url: String) {
                ready = true
                waiting.forEach { web.evaluateJavascript(it, null) }
                waiting.clear()
            }
        }
        web.addJavascriptInterface(Phone(), "Phone")
        setContentView(web)
        web.loadUrl(PAGE)
        if (state == null) go(intent)
    }

    override fun onNewIntent(i: Intent) { super.onNewIntent(i); go(i) }

    /** A tap on a widget. Only the names of the widgets are let through. */
    private fun go(i: Intent) { i.getStringExtra("go")?.let { if (it in Widgets.KINDS) js("go", it) } }

    override fun onResume() { super.onResume(); if (ready) js("resume") }

    override fun onRequestPermissionsResult(code: Int, names: Array<out String>, got: IntArray) {
        super.onRequestPermissionsResult(code, names, got)
        if (code == MIC) if (got.firstOrNull() == PackageManager.PERMISSION_GRANTED) mic.start() else js("micEnd", "deny")
    }
    override fun onStop() { super.onStop(); mic.stop(true) }      // never listens in the background
    override fun onDestroy() { mic.stop(false); web.destroy(); work.shutdown(); asking.shutdown(); syncing.shutdown(); super.onDestroy() }

    @Deprecated("Still the simplest way to share the back button with the page")
    override fun onBackPressed() {
        web.evaluateJavascript("App.back()") { if (it != "true") finish() }
    }

    /** Calls App.<name>(text) in the page; waits if the page is still loading. */
    private fun js(name: String, text: String? = null) = runOnUiThread {
        val call = "App.$name(${if (text == null) "" else JSONObject.quote(text)})"
        if (ready) web.evaluateJavascript(call, null) else waiting.add(call)
    }
    private fun say(text: String) = js("toast", text)
    private fun hint(text: String) = android.widget.Toast.makeText(this, text, android.widget.Toast.LENGTH_LONG).show()      // stays visible over the camera

    inner class Phone {
        @JavascriptInterface fun load(): String = store.load()
        @JavascriptInterface fun save(text: String) {
            try { store.save(text) } catch (e: java.io.IOException) { say("Couldn't save. Is the phone's storage full?") }
        }
        /** The few numbers the widgets show. */
        @JavascriptInterface fun widget(text: String) = try { Widgets.store(this@MainActivity).save(text); Widgets.refresh(this@MainActivity) } catch (e: java.io.IOException) { }
        @JavascriptInterface fun pin(kind: String) = runOnUiThread {
            val m = AppWidgetManager.getInstance(this@MainActivity)
            val cls = Widgets.KINDS[kind]
            if (cls != null && !(m.isRequestPinAppWidgetSupported && m.requestPinAppWidget(ComponentName(this@MainActivity, cls), null, null)))
                say("Hold an empty spot on your home screen, tap Widgets, then Fitness")
        }
        @JavascriptInterface fun build(): String = Updater.current(this@MainActivity).toString()

        @JavascriptInterface fun theme(dark: Boolean) = runOnUiThread {
            val bg = Color.parseColor(if (dark) "#0C0E11" else "#F3F5F8")
            web.setBackgroundColor(bg)
            window.decorView.setBackgroundColor(bg)
            @Suppress("DEPRECATION") run { window.statusBarColor = bg; window.navigationBarColor = bg }
            val bars = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
            window.insetsController?.setSystemBarsAppearance(if (dark) 0 else bars, bars)
        }

        /** Keeps the screen on while a workout is open, so the rest countdown stays visible. */
        @JavascriptInterface fun awake(on: Boolean) = runOnUiThread { web.keepScreenOn = on }

        @JavascriptInterface fun link(url: String) = runOnUiThread {
            if (url.startsWith("https://")) try { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) } catch (e: ActivityNotFoundException) { say("No browser found") }
        }

        /** last: the third step of a new food by photo, so say what the camera is for this time. */
        @JavascriptInterface fun scan(last: Boolean) = runOnUiThread {
            if (last) hint("Last one: the barcode")
            val o = GmsBarcodeScannerOptions.Builder().setBarcodeFormats(Barcode.FORMAT_EAN_13, Barcode.FORMAT_EAN_8, Barcode.FORMAT_UPC_A, Barcode.FORMAT_UPC_E).enableAutoZoom().build()
            GmsBarcodeScanning.getClient(this@MainActivity, o).startScan()
                .addOnSuccessListener { b -> b.rawValue?.let { js("scanned", it) } }
                .addOnFailureListener { say("The scanner isn't ready. The first time, it needs internet for a moment to install.") }
        }

        @JavascriptInterface fun lookup(code: String) { work.execute { js("product", Lookup.find(code)) } }

        @JavascriptInterface fun mic() = runOnUiThread {
            if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) mic.start()
            else requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), MIC)
        }
        @JavascriptInterface fun micStop() = runOnUiThread { mic.stop(true) }

        @JavascriptInterface fun label() = runOnUiThread { shoot(LABEL) }
        @JavascriptInterface fun front() = runOnUiThread { hint("Now the front of the pack, with the name"); shoot(FRONT) }

        /* PC version: off until he signs in with Google. */
        @JavascriptInterface fun cloudReady(): Boolean = cloud.ready
        @JavascriptInterface fun syncOn(): Boolean = cloud.on
        @JavascriptInterface fun account(): String = cloud.account()
        @JavascriptInterface fun syncLoad(): String = marks.load()
        @JavascriptInterface fun syncSave(text: String) { try { marks.save(text) } catch (e: java.io.IOException) { } }
        @JavascriptInterface fun cloud(n: Int, op: String, body: String) { syncing.execute { js("answer", cloud.ask(op, body).put("n", n).toString()) } }
        @JavascriptInterface fun signIn() = runOnUiThread { cloud.signIn(this@MainActivity, syncing) { r -> if (r != "cancel") js("signed", JSONObject().put(if (r == "ok") "ok" else "error", r).toString()) } }
        @JavascriptInterface fun signOut() = runOnUiThread { cloud.signOut(this@MainActivity, syncing) }

        /* Photo of a plate: off until a key is put in. */
        @JavascriptInterface fun plateOn(): Boolean = vault.has
        @JavascriptInterface fun plateKey() = runOnUiThread { askKey() }
        @JavascriptInterface fun plateOff() = vault.set(null)
        @JavascriptInterface fun plate() = runOnUiThread { shoot(PLATE) }
        @JavascriptInterface fun plateImage(id: String): String = try { "data:image/jpeg;base64," + base64(id) } catch (e: java.io.IOException) { "" }
        @JavascriptInterface fun plateDrop(id: String) { plateFile(id).delete() }
        /** Clears photos the page no longer knows about. Fresh ones are left alone, they may still be on their way to the page. */
        @JavascriptInterface fun platesKeep(ids: String) {
            val keep = JSONArray(ids).let { a -> (0 until a.length()).map { "${a.getString(it)}.jpg" } }
            plates.listFiles()?.filter { it.name !in keep && it.lastModified() < System.currentTimeMillis() - 3_600_000 }?.forEach { it.delete() }
        }
        @JavascriptInterface fun plateSend(id: String, note: String, names: String) { asking.execute {
            val key = vault.get()
            val r = if (key == null) JSONObject().put("error", "key")
                else try { Plate.ask(key, base64(id), note, JSONArray(names)) } catch (e: java.io.IOException) { JSONObject().put("error", "gone") }
            js("plateDone", r.put("id", id).toString())
        } }

        @JavascriptInterface fun exportCopy(text: String) = runOnUiThread {
            copy = text
            ask(Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json")
                .putExtra(Intent.EXTRA_TITLE, "fitness-${java.time.LocalDate.now()}.json"), EXPORT)
        }
        @JavascriptInterface fun importCopy() = runOnUiThread {
            ask(Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), IMPORT)
        }

        @JavascriptInterface fun update() { work.execute {
            val c = this@MainActivity
            val new = Updater.latest()
            when {
                new == null -> js("updating", "Couldn't check. Are you online?")
                new <= Updater.current(c) -> js("updating", "You have the newest version")
                else -> try { Updater.install(c) { js("updating", "$it") } } catch (e: Exception) { js("updating", "The download failed. Try again.") }
            }
        } }
    }

    private fun shoot(code: Int) {
        photo.parentFile?.mkdirs()
        photo.delete()
        val uri = FileProvider.getUriForFile(this, "mt.marvin.body.files", photo)
        val i = Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, uri)
            .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION)
        try { ask(i, code) } catch (e: ActivityNotFoundException) { say("No camera app found") }
    }

    private fun plateFile(id: String): File { require(id.matches(Regex("[0-9a-z]{1,20}"))); return File(plates, "$id.jpg") }
    private fun base64(id: String): String = Base64.encodeToString(plateFile(id).readBytes(), Base64.NO_WRAP)

    /** Small copy without place, time or phone details. The full photo is deleted. */
    private fun keepPlate() = work.execute {
        val id = System.currentTimeMillis().toString(36)
        try {
            val small = ImageDecoder.decodeBitmap(ImageDecoder.createSource(photo)) { d, info, _ ->
                val k = minOf(1.0, 1280.0 / maxOf(info.size.width, info.size.height))
                d.setTargetSize((info.size.width * k).toInt().coerceAtLeast(1), (info.size.height * k).toInt().coerceAtLeast(1))
                d.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
            }
            plateFile(id).outputStream().use { small.compress(Bitmap.CompressFormat.JPEG, 85, it) }
            js("plated", id)
        } catch (e: java.io.IOException) { say("Couldn't open the photo") } finally { photo.delete() }
    }

    /** The key is typed in a window of the phone itself, so the page never sees it. */
    private fun askKey() {
        val box = EditText(this).apply {
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD
            hint = "Paste the key here"
            importantForAutofill = View.IMPORTANT_FOR_AUTOFILL_NO
        }
        val pad = (20 * resources.displayMetrics.density).toInt()
        val d = AlertDialog.Builder(this).setTitle("Your Gemini key").setView(FrameLayout(this).apply { setPadding(pad, 0, pad, 0); addView(box) })
            .setMessage("It stays locked on this phone and is only used for plate photos.")
            .setNegativeButton("Cancel", null)
            .setPositiveButton("Save") { _, _ ->
                val k = box.text.toString().trim()
                if (!k.matches(Regex("[A-Za-z0-9._-]{20,200}"))) say("That doesn't look like a key. Copy the whole key and try again.")
                else try { vault.set(k); js("plateReady") } catch (e: Exception) { say("The phone couldn't lock the key away, so it wasn't saved") }
            }.create()
        d.window?.setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE)
        d.show()
    }

    @Suppress("DEPRECATION")
    private fun ask(i: Intent, code: Int) = startActivityForResult(i, code)

    @Deprecated("Pairs with startActivityForResult")
    override fun onActivityResult(code: Int, result: Int, data: Intent?) {
        if (result != RESULT_OK) { if (code == LABEL || code == FRONT || code == PLATE) photo.delete(); return }
        when (code) {
            LABEL -> readPhoto("label")
            FRONT -> readPhoto("front")
            PLATE -> keepPlate()
            EXPORT -> data?.data?.let { uri -> val t = copy ?: store.load(); work.execute {
                say(try { contentResolver.openOutputStream(uri, "wt")!!.use { it.write(t.toByteArray()) }; "Copy saved" } catch (e: Exception) { "Couldn't save the copy" })
            } }
            IMPORT -> data?.data?.let { uri -> work.execute {
                try { js("imported", contentResolver.openInputStream(uri)!!.bufferedReader().use { it.readText() }) } catch (e: Exception) { say("Couldn't open that file") }
            } }
        }
    }

    /** Reads the photo on the phone and deletes it straight after. The page works out which number is which. */
    private fun readPhoto(what: String) {
        val reader = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
        val done = { reader.close(); photo.delete() }
        val image = try { InputImage.fromFilePath(this, Uri.fromFile(photo)) } catch (e: java.io.IOException) { done(); return say("Couldn't open the photo") }
        say(if (what == "label") "Reading the label..." else "Reading the pack...")
        reader.process(image).addOnSuccessListener { text ->
            val words = JSONArray()
            val lines = JSONArray()
            val angles = ArrayList<Float>()
            for (block in text.textBlocks) for (line in block.lines) {
                angles.add(line.angle)
                line.cornerPoints?.let { lines.put(box(line.text, it)) }
                for (w in line.elements) w.cornerPoints?.let { words.put(box(w.text, it)) }
            }
            js(what, JSONObject().put("words", words).put("lines", lines).put("angle", if (angles.isEmpty()) 0 else angles.sorted()[angles.size / 2].toDouble()).toString())
        }.addOnFailureListener { say("Couldn't read the photo. Try again.") }.addOnCompleteListener { done() }
    }

    /** Size along the text's own direction, so a tilted photo still lines up. */
    private fun box(t: String, c: Array<android.graphics.Point>): JSONObject {
        val wide = Math.hypot((c[1].x - c[0].x).toDouble(), (c[1].y - c[0].y).toDouble())
        val high = Math.hypot((c[3].x - c[0].x).toDouble(), (c[3].y - c[0].y).toDouble())
        return JSONObject().put("t", t).put("x", c.sumOf { it.x } / 4.0 - wide / 2).put("y", c.sumOf { it.y } / 4.0 - high / 2).put("w", wide).put("h", high)
    }

    companion object {
        private const val PAGE = "file:///android_asset/index.html"
        private const val MIC = 41
        private const val LABEL = 1
        private const val EXPORT = 2
        private const val IMPORT = 3
        private const val PLATE = 4
        private const val FRONT = 5
    }
}
