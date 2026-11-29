package com.kedem.bible

import com.kedem.bible.domain.ChristianTradition
import com.kedem.bible.domain.EmotionalCheckIn
import com.kedem.bible.domain.EmotionalState
import com.kedem.bible.domain.FaithVision
import com.kedem.bible.domain.GodRelation
import com.kedem.bible.domain.SpiritualGoal
import com.kedem.bible.domain.SpiritualThemeOption
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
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
    fun `les 12 objectifs et recommandations thématiques sont complets`() {
        assertEquals(12, SpiritualGoal.entries.size)
        assertEquals(12, SpiritualThemeOption.entries.size)
        assertTrue(ChristianTradition.CATHOLIQUE.liturgyPrimary)
        assertFalse(ChristianTradition.BAPTISTE.liturgyPrimary)

        val recommended = EmotionalCheckIn.computeRecommendedThemes(
            goals = setOf(SpiritualGoal.OVERCOME_TRIAL, SpiritualGoal.FIND_PEACE),
            godRelations = setOf(GodRelation.IN_STORM),
            faithVisions = setOf(FaithVision.INNER_PEACE),
        )
        assertTrue(recommended.contains("force"))
        assertTrue(recommended.contains("paix"))

        val ref = EmotionalCheckIn.pickVerseRefForThemes(recommended.toSet(), "2026-11-29")
        assertNotNull(ref.bookCode)
        assertTrue(ref.chapter > 0 && ref.verse > 0)
    }
}
