package mt.marvin.body

import android.app.Activity
import android.os.CancellationSignal
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.CredentialManagerCallback
import androidx.credentials.GetCredentialRequest
import androidx.credentials.GetCredentialResponse
import androidx.credentials.exceptions.ClearCredentialException
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import org.json.JSONException
import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.util.concurrent.Executor

/** Signs in with Google and carries the page's questions to his own Firebase. The page never sees the sign-in itself. */
class Cloud(config: String, private val vault: Vault) {
    private val c = try { JSONObject(config) } catch (e: JSONException) { null }
    val ready get() = c != null
    val on get() = ready && vault.has
    private val base = "projects/${c?.optString("projectId")}/databases/(default)/documents"
    private var token = ""
    private var until = 0L

    fun account(): String = vault.get()?.let { val o = JSONObject(it); JSONObject().put("email", o.getString("email")).put("path", "$base/users/${o.getString("uid")}").toString() } ?: "{}"

    /** Shows Google's own account window. done gets "ok", "cancel" or an error word. */
    fun signIn(a: Activity, work: Executor, done: (String) -> Unit) {
        val ask = GetCredentialRequest.Builder().addCredentialOption(GetSignInWithGoogleOption.Builder(c!!.getString("webClientId")).build()).build()
        CredentialManager.create(a).getCredentialAsync(a, ask, CancellationSignal(), work, object : CredentialManagerCallback<GetCredentialResponse, GetCredentialException> {
            override fun onResult(result: GetCredentialResponse) = done(try { enter(GoogleIdTokenCredential.createFrom(result.credential.data).idToken) } catch (e: Exception) { if (e is IOException) "offline" else "google" })
            override fun onError(e: GetCredentialException) = done(if (e is GetCredentialCancellationException) "cancel" else "google")
        })
    }

    private fun enter(google: String): String {
        val (code, text) = post("https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=${c!!.getString("apiKey")}", "application/json",
            JSONObject().put("postBody", "id_token=${enc(google)}&providerId=google.com").put("requestUri", "http://localhost").put("returnSecureToken", true).toString())
        if (code != 200) return "google"
        val r = JSONObject(text)
        keep(r.getString("idToken"), r.getString("expiresIn"))
        vault.set(JSONObject().put("uid", r.getString("localId")).put("email", r.optString("email")).put("refresh", r.getString("refreshToken")).toString())
        return "ok"
    }

    fun signOut(a: Activity, work: Executor) {
        vault.set(null); token = ""; until = 0
        CredentialManager.create(a).clearCredentialStateAsync(ClearCredentialStateRequest(), null, work, object : CredentialManagerCallback<Void?, ClearCredentialException> {
            override fun onResult(result: Void?) {}
            override fun onError(e: ClearCredentialException) {}
        })
    }

    private fun keep(t: String, seconds: String) { token = t; until = System.currentTimeMillis() + (seconds.toLong() - 120) * 1000 }

    /** A fresh pass for the next hour, or null when Google no longer accepts this sign-in. */
    private fun pass(): String? {
        if (System.currentTimeMillis() < until) return token
        val o = vault.get()?.let { JSONObject(it) } ?: return null
        val (code, text) = post("https://securetoken.googleapis.com/v1/token?key=${c!!.getString("apiKey")}", "application/x-www-form-urlencoded", "grant_type=refresh_token&refresh_token=${enc(o.getString("refresh"))}")
        if (code == 400 || code == 401 || code == 403) return null
        if (code != 200) throw IOException("token $code")
        val r = JSONObject(text)
        keep(r.getString("id_token"), r.getString("expires_in"))
        vault.set(o.put("refresh", r.getString("refresh_token")).toString())
        return token
    }

    /** {status, body}. Status 0 means no internet, 401 means sign in again. */
    fun ask(op: String, body: String): JSONObject = try {
        val uid = vault.get()?.let { JSONObject(it).getString("uid") }
        val t = if (uid == null) null else pass()
        if (t == null) JSONObject().put("status", 401) else {
            val (code, text) = post(address(base, uid!!, op), "application/json", body, t)
            JSONObject().put("status", code).put("body", if (code == 200) text else "null")
        }
    } catch (e: IOException) { JSONObject().put("status", 0) } catch (e: JSONException) { JSONObject().put("status", 500) }

    companion object {
        private const val MAX = 30_000_000
        private val OPS = setOf("runQuery", "runAggregationQuery", "beginTransaction", "batchGet", "commit", "rollback")
        private fun enc(s: String) = URLEncoder.encode(s, "UTF-8")

        fun address(base: String, uid: String, op: String): String {
            require(op in OPS && uid.matches(Regex("[A-Za-z0-9]{1,128}")))
            return "https://firestore.googleapis.com/v1/" + (if (op.startsWith("run")) "$base/users/$uid" else base) + ":$op"
        }

        private fun post(url: String, type: String, body: String, pass: String? = null): Pair<Int, String> {
            val con = URL(url).openConnection() as HttpURLConnection
            try {
                con.requestMethod = "POST"; con.instanceFollowRedirects = false; con.connectTimeout = 10_000; con.readTimeout = 60_000; con.doOutput = true
                con.setRequestProperty("Content-Type", type)
                if (pass != null) con.setRequestProperty("Authorization", "Bearer $pass")
                con.outputStream.use { it.write(body.toByteArray()) }
                val code = con.responseCode
                val text = (if (code < 400) con.inputStream else con.errorStream)?.bufferedReader()?.use { r ->
                    val b = StringBuilder(); val buf = CharArray(16384)
                    while (b.length < MAX) { val n = r.read(buf); if (n < 0) break; b.append(buf, 0, n) }
                    b.toString()
                } ?: ""
                return code to text
            } finally { con.disconnect() }
        }
    }
}
