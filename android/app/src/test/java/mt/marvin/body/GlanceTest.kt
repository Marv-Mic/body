package mt.marvin.body

import org.junit.Assert.*
import org.junit.Test

class GlanceTest {
    private val day = """{"d":"2026-12-28","k":2200,"p":160,"ek":1500,"ep":90,"w":{"n":"Push","ex":6,"sets":18},"live":"","last":"2026-12-28"}"""

    @Test fun countsToday() { val g = Glance(day, "2026-12-28"); assertEquals(700, g.left); assertEquals(90, g.eaten("p")); assertEquals("Done for today" to "Next: Push", g.workout) }
    @Test fun aNewDayStartsAtZero() { val g = Glance(day, "2026-12-29"); assertEquals(2200, g.left); assertEquals("Push" to "Next up: 6 exercises, 18 sets", g.workout) }
    @Test fun emptyOrBroken() { for (t in listOf("", "{}", "x")) { val g = Glance(t, "2026-12-28"); assertFalse(g.ready); assertEquals("Training", g.workout.first) } }
    @Test fun weight() { val w = """{"wk":"83.5","wd":"2026-12-28"}"""
        assertEquals("83.5 kg" to "Logged today", Glance(w, "2026-12-28").weight); assertEquals("83.5 kg" to "Tap to log", Glance(w, "2026-12-29").weight); assertEquals("Weight" to "Tap to log", Glance("", "2026-12-29").weight) }
    @Test fun openWorkoutWins() = assertEquals("Legs", Glance(day.replace("\"live\":\"\"", "\"live\":\"Legs\""), "2026-12-28").workout.first)
}
