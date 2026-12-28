package mt.marvin.body

import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import java.io.File
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/** Keeps a key on this phone only, locked with a key inside the phone's security chip. Never shown to the page, never in a copy. */
class Vault(dir: File, name: String = "service.key") {
    private val file = File(dir, name)

    val has get() = file.exists()

    fun set(text: String?) {
        if (text == null) { file.delete(); return }
        val c = Cipher.getInstance(MODE).apply { init(Cipher.ENCRYPT_MODE, lock()) }
        file.writeBytes(c.iv + c.doFinal(text.toByteArray()))
    }

    fun get(): String? = try {
        val b = file.readBytes()
        val c = Cipher.getInstance(MODE).apply { init(Cipher.DECRYPT_MODE, lock(), GCMParameterSpec(128, b, 0, 12)) }
        String(c.doFinal(b, 12, b.size - 12))
    } catch (e: java.io.IOException) { null } catch (e: java.security.GeneralSecurityException) { null }

    private fun lock(): SecretKey {
        val ks = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (ks.getKey(NAME, null) as? SecretKey)?.let { return it }
        return KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore").apply {
            init(KeyGenParameterSpec.Builder(NAME, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build())
        }.generateKey()
    }

    private companion object { const val NAME = "service"; const val MODE = "AES/GCM/NoPadding" }
}
