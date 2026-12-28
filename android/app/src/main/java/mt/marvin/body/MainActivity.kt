package mt.marvin.body

import android.annotation.SuppressLint
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.provider.MediaStore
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
    private val photo get() = File(cacheDir, "label/label.jpg")
    private var ready = false
    private val waiting = ArrayList<String>()
    private var copy: String? = null

    @SuppressLint("SetJavaScriptEnabled", "JavascriptInterface")
    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        store = Store(filesDir)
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
    }

    override fun onResume() { super.onResume(); if (ready) js("resume") }

    override fun onDestroy() { web.destroy(); work.shutdown(); super.onDestroy() }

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

    inner class Phone {
        @JavascriptInterface fun load(): String = store.load()
        @JavascriptInterface fun save(text: String) {
            try { store.save(text) } catch (e: java.io.IOException) { say("Couldn't save. Is the phone's storage full?") }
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

        @JavascriptInterface fun scan() = runOnUiThread {
            val o = GmsBarcodeScannerOptions.Builder().setBarcodeFormats(Barcode.FORMAT_EAN_13, Barcode.FORMAT_EAN_8, Barcode.FORMAT_UPC_A, Barcode.FORMAT_UPC_E).enableAutoZoom().build()
            GmsBarcodeScanning.getClient(this@MainActivity, o).startScan()
                .addOnSuccessListener { b -> b.rawValue?.let { js("scanned", it) } }
                .addOnFailureListener { say("The scanner isn't ready. The first time, it needs internet for a moment to install.") }
        }

        @JavascriptInterface fun lookup(code: String) { work.execute { js("product", Lookup.find(code)) } }

        @JavascriptInterface fun label() = runOnUiThread {
            photo.parentFile?.mkdirs()
            photo.delete()
            val uri = FileProvider.getUriForFile(this@MainActivity, "mt.marvin.body.files", photo)
            val i = Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, uri)
                .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION)
            try { ask(i, LABEL) } catch (e: ActivityNotFoundException) { say("No camera app found") }
        }

        @JavascriptInterface fun exportCopy(text: String) = runOnUiThread {
            copy = text
            ask(Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json")
                .putExtra(Intent.EXTRA_TITLE, "body-${java.time.LocalDate.now()}.json"), EXPORT)
        }
        @JavascriptInterface fun importCopy() = runOnUiThread {
            ask(Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), IMPORT)
        }

        @JavascriptInterface fun update() { work.execute {
            val c = this@MainActivity
            val new = Updater.latest()
            when {
                new == null -> say("Couldn't check. Are you online?")
                new <= Updater.current(c) -> say("You have the newest version")
                else -> { say("Downloading build $new..."); try { Updater.install(c) } catch (e: Exception) { say("The download failed. Try again.") } }
            }
        } }
    }

    @Suppress("DEPRECATION")
    private fun ask(i: Intent, code: Int) = startActivityForResult(i, code)

    @Deprecated("Pairs with startActivityForResult")
    override fun onActivityResult(code: Int, result: Int, data: Intent?) {
        if (result != RESULT_OK) { if (code == LABEL) photo.delete(); return }
        when (code) {
            LABEL -> readLabel()
            EXPORT -> data?.data?.let { uri -> val t = copy ?: store.load(); work.execute {
                say(try { contentResolver.openOutputStream(uri, "wt")!!.use { it.write(t.toByteArray()) }; "Copy saved" } catch (e: Exception) { "Couldn't save the copy" })
            } }
            IMPORT -> data?.data?.let { uri -> work.execute {
                try { js("imported", contentResolver.openInputStream(uri)!!.bufferedReader().use { it.readText() }) } catch (e: Exception) { say("Couldn't open that file") }
            } }
        }
    }

    /** Reads the photo on the phone and deletes it straight after. The page works out which number is which. */
    private fun readLabel() {
        val reader = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
        val done = { reader.close(); photo.delete() }
        val image = try { InputImage.fromFilePath(this, Uri.fromFile(photo)) } catch (e: java.io.IOException) { done(); return say("Couldn't open the photo") }
        say("Reading the label...")
        reader.process(image).addOnSuccessListener { text ->
            val words = JSONArray()
            val angles = ArrayList<Float>()
            for (block in text.textBlocks) for (line in block.lines) {
                angles.add(line.angle)
                for (w in line.elements) {
                    val c = w.cornerPoints ?: continue
                    // Size along the text's own direction, so a tilted photo still lines up.
                    val wide = Math.hypot((c[1].x - c[0].x).toDouble(), (c[1].y - c[0].y).toDouble())
                    val high = Math.hypot((c[3].x - c[0].x).toDouble(), (c[3].y - c[0].y).toDouble())
                    val mx = c.sumOf { it.x } / 4.0
                    val my = c.sumOf { it.y } / 4.0
                    words.put(JSONObject().put("t", w.text).put("x", mx - wide / 2).put("y", my - high / 2).put("w", wide).put("h", high))
                }
            }
            js("label", JSONObject().put("words", words).put("angle", if (angles.isEmpty()) 0 else angles.sorted()[angles.size / 2].toDouble()).toString())
        }.addOnFailureListener { say("Couldn't read the photo. Try again.") }.addOnCompleteListener { done() }
    }

    companion object {
        private const val PAGE = "file:///android_asset/index.html"
        private const val LABEL = 1
        private const val EXPORT = 2
        private const val IMPORT = 3
    }
}
