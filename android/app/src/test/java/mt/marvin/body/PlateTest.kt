package mt.marvin.body

import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test

class PlateTest {
    private fun reply(text: String, why: String = "STOP") = JSONObject().put("candidates", JSONArray().put(JSONObject().put("finishReason", why)
        .put("content", JSONObject().put("parts", JSONArray().put(JSONObject().put("thought", true).put("text", "hmm")).put(JSONObject().put("text", text)))))).toString()

    @Test fun readsAGoodAnswer() = assertEquals("Rice", Plate.read(200, reply("""{"items":[{"name":"Rice"}]}""")).getJSONArray("items").getJSONObject(0).getString("name"))

    @Test fun everyFailureHasAReason() {
        fun e(code: Int, body: String) = Plate.read(code, body).getString("error")
        assertEquals("key", e(400, """{"error":{"details":[{"reason":"API_KEY_INVALID"}]}}"""))
        assertEquals("app", e(400, "{}")); assertEquals("credit", e(402, "")); assertEquals("limit", e(429, "")); assertEquals("busy", e(503, ""))
        assertEquals("unclear", e(200, "<html>")); assertEquals("unclear", e(200, reply("""{"items":[""", "MAX_TOKENS"))); assertEquals("unclear", e(200, reply("no")))
        assertEquals("unclear", e(200, """{"promptFeedback":{"blockReason":"SAFETY"}}"""))
    }

    @Test fun sendsOnlyPhotoNoteAndFoodNames() {
        val r = Plate.request("QUJD", "x".repeat(999), JSONArray(listOf("Egg, whole")))
        assertEquals(setOf("store", "systemInstruction", "contents", "generationConfig"), r.keySet())
        assertFalse(r.getBoolean("store"))
        val p = r.getJSONArray("contents").getJSONObject(0).getJSONArray("parts")
        assertEquals("QUJD", p.getJSONObject(0).getJSONObject("inlineData").getString("data"))
        assertEquals("Food list: Egg, whole\nNote from the person: " + "x".repeat(300), p.getJSONObject(1).getString("text"))
    }
}
