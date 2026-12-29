package mt.marvin.body

import org.junit.Assert.*
import org.junit.Test

class CloudTest {
    @Test fun onlyHisOwnCorner() {
        assertEquals("https://firestore.googleapis.com/v1/B/users/u1:runQuery", Cloud.address("B", "u1", "runQuery"))
        assertEquals("https://firestore.googleapis.com/v1/B:commit", Cloud.address("B", "u1", "commit"))
        for ((u, op) in listOf("u1" to "listen", "u1" to "commit/../x", "../u2" to "runQuery", "" to "runQuery")) assertThrows(IllegalArgumentException::class.java) { Cloud.address("B", u, op) }
    }
}
