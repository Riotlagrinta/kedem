package com.kedem.bible

import com.kedem.bible.domain.EmotionalCheckIn
import com.kedem.bible.domain.EmotionalState
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test

class EmotionalCheckInTest {

    @Test
    fun `pickVerseRefForDate retourne un verset déterministe lié à l état émotionnel`() {
        val ref1 = EmotionalCheckIn.pickVerseRefForDate(EmotionalState.ANXIEUX, "2026-11-29")
        val ref2 = EmotionalCheckIn.pickVerseRefForDate(EmotionalState.ANXIEUX, "2026-11-29")
        assertEquals(ref1, ref2)
        val joined = "${ref1.bookCode}:${ref1.chapter}:${ref1.verse}"
        assertTrue(EmotionalState.ANXIEUX.verseRefs.contains(joined))
    }

    @Test
    fun `tous les états émotionnels ont des thèmes recommandés et une référence valide`() {
        EmotionalState.entries.forEach { state ->
            assertNotNull(EmotionalState.fromId(state.id))
            assertTrue(state.recommendedThemes.isNotEmpty())
            val picked = EmotionalCheckIn.pickVerseRefForDate(state, "2026-11-30")
            assertTrue(picked.chapter > 0 && picked.verse > 0)
        }
    }
}
