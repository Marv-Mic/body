package mt.marvin.body

import org.junit.Assert.*
import org.junit.Test

class LookupTest {
    @Test fun onlyDigitsReachTheAddress() {
        assertTrue(Lookup.url("5000000000012").contains("/product/5000000000012?"))
        for (bad in listOf("", "12", "123456/../x", "1234567a", "123456?x=1")) assertThrows(IllegalArgumentException::class.java) { Lookup.url(bad) }
    }
}
