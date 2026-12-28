package mt.marvin.body

import android.util.AtomicFile
import java.io.File

/** One file, private to this app. A half-written save can't damage the previous one. */
class Store(dir: File, name: String = "body.json") {
    private val file = AtomicFile(File(dir, name))

    @Synchronized fun load(): String = try { String(file.readFully()) } catch (e: java.io.FileNotFoundException) { "" }

    @Synchronized fun save(text: String) {
        val out = file.startWrite()
        try { out.write(text.toByteArray()); file.finishWrite(out) } catch (e: java.io.IOException) { file.failWrite(out); throw e }
    }
}
