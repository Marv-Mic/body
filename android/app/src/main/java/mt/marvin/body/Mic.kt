package mt.marvin.body

import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import java.util.Locale

/** Turns speech into words on the phone itself. Listens only after a tap, never goes online, keeps no sound. */
class Mic(private val c: Context, private val words: (String) -> Unit, private val end: (String) -> Unit) : RecognitionListener {
    private var r: SpeechRecognizer? = null
    private var last = ""
    private val ask get() = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
        .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
        .putExtra(RecognizerIntent.EXTRA_LANGUAGE, Locale.getDefault().let { if (it.language == "en") it else Locale.UK }.toLanguageTag())
        .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
        .putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 2500L)

    fun start() {
        stop(false)
        if (!SpeechRecognizer.isOnDeviceRecognitionAvailable(c)) return end("none")
        last = ""
        r = try { SpeechRecognizer.createOnDeviceSpeechRecognizer(c) } catch (e: UnsupportedOperationException) { return end("none") }
        r?.setRecognitionListener(this)
        r?.startListening(ask)
    }
    /** done: he tapped the mic again, so finish with what was heard. */
    fun stop(done: Boolean) { if (done) r?.stopListening() ?: end("") else { r?.destroy(); r = null } }

    private fun close(why: String) { r?.destroy(); r = null; end(why) }
    private fun take(b: Bundle?) { b?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull()?.takeIf { it.isNotBlank() }?.let { last = it; words(it) } }

    override fun onPartialResults(b: Bundle?) = take(b)
    override fun onResults(b: Bundle?) { take(b); close("") }
    override fun onError(code: Int) {
        val pack = Build.VERSION.SDK_INT >= 33 && (code == SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE || code == SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED)
        if (pack && Build.VERSION.SDK_INT >= 33) try { r?.triggerModelDownload(ask) } catch (e: RuntimeException) { }
        close(when {
            pack -> "pack"
            last.isNotEmpty() -> ""
            code == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> "deny"
            code == SpeechRecognizer.ERROR_RECOGNIZER_BUSY || code == SpeechRecognizer.ERROR_AUDIO -> "busy"
            else -> "quiet"
        })
    }
    override fun onReadyForSpeech(b: Bundle?) {}
    override fun onBeginningOfSpeech() {}
    override fun onRmsChanged(v: Float) {}
    override fun onBufferReceived(b: ByteArray?) {}
    override fun onEndOfSpeech() {}
    override fun onEvent(t: Int, b: Bundle?) {}
}
