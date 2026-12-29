package mt.marvin.body

import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

/** Asks Open Food Facts about one barcode. Sends the barcode and the app's name, nothing about the person. */
object Lookup {
    private const val MAX = 200_000

    fun url(code: String): String {
        require(code.matches(Regex("\\d{6,14}"))) { "Not a barcode" }
        return "https://world.openfoodfacts.org/api/v2/product/$code?fields=product_name,brands,nutriments"
    }

    /** {code, product?} when it answered, {code, offline: true} when it didn't. */
    fun find(code: String): String {
        val out = JSONObject().put("code", code)
        try {
            val con = URL(url(code)).openConnection() as HttpURLConnection
            con.connectTimeout = 8000
            con.readTimeout = 8000
            con.setRequestProperty("User-Agent", "FitnessApp/1.0")
            try {
                if (con.responseCode == 404) return out.toString()
                if (con.responseCode != 200) return out.put("offline", true).toString()
                val text = con.inputStream.bufferedReader().use { r ->
                    val b = StringBuilder(); val buf = CharArray(8192)
                    while (b.length < MAX) { val n = r.read(buf); if (n < 0) break; b.append(buf, 0, n) }
                    b.toString()
                }
                JSONObject(text).optJSONObject("product")?.let { out.put("product", it) }
            } finally { con.disconnect() }
        } catch (e: Exception) { out.put("offline", true) }
        return out.toString()
    }
}
