package mt.marvin.body

import org.junit.Assert.*
import org.junit.Test

class SyncTest {
    private val code = "a1".repeat(32)
    private val url = "https://script.google.com/macros/s/AKfycbx_12345678901234567890-abc/exec"
    @Test fun readsOnlyOurOwnCode() {
        assertEquals(url to code, Sync.parse("BODY1 $url $code"))
        for (bad in listOf("", url, "BODY1 $url", "BODY1 http://script.google.com/macros/s/AKfycbx_12345678901234567890/exec $code", "BODY1 https://script.google.com.evil.com/macros/s/AKfycbx_12345678901234567890/exec $code",
            "BODY1 https://evil.com/macros/s/AKfycbx_12345678901234567890/exec $code", "BODY1 $url?x=1 $code", "BODY1 $url ${code}00")) assertNull(bad, Sync.parse(bad))
    }
    @Test fun answersComeOnlyFromGoogle() {
        assertNotNull(Sync.hop("https://script.googleusercontent.com/macros/echo?user_content_key=x"))
        for (bad in listOf(null, "", "http://script.googleusercontent.com/x", "https://accounts.google.com/x", "https://script.googleusercontent.com.evil.com/x")) assertNull(Sync.hop(bad))
    }
}
