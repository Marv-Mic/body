package mt.marvin.body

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
import android.view.WindowInsets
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
    private lateinit var page: FrameLayout
    private var camera: Camera? = null
    private var poser: Poser? = null
    private lateinit var shots: Shots
    private var wanted: String? = null      // what to scan once he has allowed the camera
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

    @SuppressLint("SetJavaScriptEnabled", "JavascriptInterface")
    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        store = Store(filesDir)
        vault = Vault(filesDir)
        shots = Shots(filesDir)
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
        page = FrameLayout(this).apply { addView(web, FrameLayout.LayoutParams(-1, -1)) }
        // From Android 15 on, the page would otherwise run under the status bar, the buttons and the keyboard.
        if (applicationInfo.targetSdkVersion >= 35) page.setOnApplyWindowInsetsListener { v, i ->
            val b = i.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout() or WindowInsets.Type.ime())
            v.setPadding(b.left, b.top, b.right, b.bottom)
            WindowInsets.CONSUMED
        }
        setContentView(page)
        web.loadUrl(PAGE)
        if (state == null) go(intent)
    }

    override fun onNewIntent(i: Intent) { super.onNewIntent(i); go(i) }

    /** A tap on a widget. Only the names of the widgets are let through. */
    private fun go(i: Intent) { i.getStringExtra("go")?.let { if (it in Widgets.KINDS) js("go", it) } }

    override fun onResume() { super.onResume(); camera?.live(true); poser?.live(true); if (ready) js("resume") }
    override fun onPause() { camera?.live(false); poser?.live(false); super.onPause() }

    override fun onDestroy() { camera?.close(); poser?.let { poser = null; it.finish(false) }; web.destroy(); work.shutdown(); asking.shutdown(); syncing.shutdown(); super.onDestroy() }

    @Deprecated("Still the simplest way to share the back button with the page")
    override fun onBackPressed() {
        poser?.let { return it.finish(false) }
        if (camera != null) return camOff()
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

        /** Opens the keyboard for the box he is in, so he can use its own mic. */
        @JavascriptInterface fun keys() = runOnUiThread {
            web.requestFocus()
            getSystemService(android.view.inputmethod.InputMethodManager::class.java)?.showSoftInput(web, 0)
        }

        @JavascriptInterface fun label() = runOnUiThread { look("label") }
        @JavascriptInterface fun front() = runOnUiThread { look("front") }
        @JavascriptInterface fun camOff() = runOnUiThread { this@MainActivity.camOff() }
        @JavascriptInterface fun camSay(t: String) = runOnUiThread { camera?.again(t) }

        /* Progress photos: only ever on this phone. */
        @JavascriptInterface fun shots(): String = shots.list()
        @JavascriptInterface fun shotImage(name: String, small: Boolean): String = shots.image(name, small)
        @JavascriptInterface fun shotDrop(name: String) = shots.drop(name)
        @JavascriptInterface fun shotBack() = shots.back()
        @JavascriptInterface fun shotLater(day: String) = shots.later(day)
        @JavascriptInterface fun shoot() = runOnUiThread { look("shots") }
        /** Keeps the photos out of screenshots and the list of recent apps. */
        @JavascriptInterface fun hide(on: Boolean) = runOnUiThread { window.setFlags(if (on) WindowManager.LayoutParams.FLAG_SECURE else 0, WindowManager.LayoutParams.FLAG_SECURE) }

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
        @JavascriptInterface fun plate() = runOnUiThread { look("plate") }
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

        @JavascriptInterface fun update() = runOnUiThread { Updater.run(this@MainActivity, work) { js("updating", it) } }
    }

    /** The camera inside the app, which takes the picture by itself. Asks once for permission to use the camera. */
    private fun look(step: String) {
        if (checkSelfPermission(android.Manifest.permission.CAMERA) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
            wanted = step; return requestPermissions(arrayOf(android.Manifest.permission.CAMERA), 9)
        }
        if (step == "plate") return shoot(PLATE)
        if (step == "shots") {
            if (poser == null) poser = Poser(this, shots, File(cacheDir, "label/pose.jpg")) { n, bad -> if (poser != null) { poser = null; web.requestFocus(); js("shotsDone", if (bad) "bad" else "$n") } }
                .also { page.addView(it, FrameLayout.LayoutParams(-1, -1)) }
            return
        }
        val c = camera ?: Camera(this, photo,
            ask = { s, seen, answer -> web.evaluateJavascript("App.look(${JSONObject.quote(s)}, $seen)") { r -> answer(try { JSONObject(r) } catch (e: org.json.JSONException) { JSONObject() }) } },
            took = { s -> js("took", s) },
            shot = { s -> readPhoto(s) },
            failed = { s -> camera = null; shoot(if (s == "front") FRONT else LABEL) },
            closed = { camera = null; web.requestFocus() }
        ).also { camera = it; page.addView(it, FrameLayout.LayoutParams(-1, -1)) }
        c.show(step)
    }

    private fun camOff() { camera?.close(); camera = null; web.requestFocus() }

    override fun onRequestPermissionsResult(code: Int, names: Array<out String>, r: IntArray) {
        super.onRequestPermissionsResult(code, names, r)
        val s = wanted; wanted = null
        if (code != 9 || s == null) return
        if (r.firstOrNull() == android.content.pm.PackageManager.PERMISSION_GRANTED) look(s)
        else say("I need the camera for this. You can allow it in the phone's settings, under Apps, Fitness, Permissions.")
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
        val image = try { InputImage.fromFilePath(this, Uri.fromFile(photo)) } catch (e: java.io.IOException) { done(); val t = "Couldn't open the photo"; return camera?.again(t) ?: say(t) }
        if (camera == null) say(if (what == "label") "Reading the label..." else "Reading the pack...")
        reader.process(image).addOnSuccessListener { text ->
            js(what, Camera.words(text).toString())
        }.addOnFailureListener { val t = "Couldn't read the photo. Try again."; camera?.again(t) ?: say(t) }.addOnCompleteListener { done() }
    }

    companion object {
        private const val PAGE = "file:///android_asset/index.html"
        private const val LABEL = 1
        private const val EXPORT = 2
        private const val IMPORT = 3
        private const val PLATE = 4
        private const val FRONT = 5
    }
}
