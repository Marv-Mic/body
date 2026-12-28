package mt.marvin.body

import org.json.JSONException
import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.security.SecureRandom

/** Talks to the script inside his own Google Sheet. The page decides what to send; this adds the key and never lets the page see it. */
class Sync(private val vault: Vault) {
    val on get() = vault.has

    /** text is what the PC page's square code says: BODY1 <address> <one-time code>. */
    fun pair(text: String): JSONObject {
        val (url, code) = parse(text) ?: return no("code")
        val key = ByteArray(32).also { SecureRandom().nextBytes(it) }.joinToString("") { "%02x".format(it) }
        val r = post(url, JSONObject().put("action", "pair").put("key", key).put("code", code))
        if (r.optBoolean("ok")) vault.set(JSONObject().put("url", url).put("key", key).toString())
        return r
    }

    fun send(text: String): JSONObject {
        val v = vault.get()?.let { JSONObject(it) } ?: return no("key")
        return post(v.getString("url"), JSONObject(text).put("action", "sync").put("key", v.getString("key")))
    }

    fun off() = vault.set(null)

    companion object {
        private const val MAX = 20_000_000
        private fun no(why: String) = JSONObject().put("error", why)

        fun parse(text: String): Pair<String, String>? =
            Regex("BODY1 (https://script\\.google\\.com/macros/s/[\\w-]{20,200}/exec) ([0-9a-f]{64})").matchEntire(text.trim())?.let { it.groupValues[1] to it.groupValues[2] }

        /** Google answers a script call with one hop to this address. Anywhere else is refused. */
        fun hop(address: String?): URL? = try { address?.let { URL(it) }?.takeIf { it.protocol == "https" && it.host == "script.googleusercontent.com" } } catch (e: java.net.MalformedURLException) { null }

        private fun post(url: String, body: JSONObject): JSONObject = try {
            val a = open(URL(url)).apply { requestMethod = "POST"; doOutput = true; setRequestProperty("Content-Type", "application/json") }
            val next = try { a.outputStream.use { it.write(body.toString().toByteArray()) }; if (a.responseCode in 301..303) hop(a.getHeaderField("Location")) else null } finally { a.disconnect() }
            if (next == null) no("script") else {
                val b = open(next)
                try {
                    if (b.responseCode != 200) no("script") else JSONObject(b.inputStream.bufferedReader().use { r ->
                        val t = StringBuilder(); val buf = CharArray(16384)
                        while (t.length < MAX) { val n = r.read(buf); if (n < 0) break; t.append(buf, 0, n) }
                        t.toString()
                    })
                } finally { b.disconnect() }
            }
        } catch (e: IOException) { no("offline") } catch (e: JSONException) { no("script") }

        private fun open(u: URL) = (u.openConnection() as HttpURLConnection).apply { instanceFollowRedirects = false; connectTimeout = 10_000; readTimeout = 60_000 }
    }
}
