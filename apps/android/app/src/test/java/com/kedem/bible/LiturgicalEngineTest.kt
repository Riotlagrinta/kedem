package com.kedem.bible

import com.kedem.bible.domain.CatholicCanon
import com.kedem.bible.domain.LiturgicalEngine
import com.kedem.bible.domain.LiturgicalSeason
import com.kedem.bible.domain.Testament
import org.junit.Assert.assertEquals
import org.junit.Test
import java.time.LocalDate

class LiturgicalEngineTest {
    @Test
    fun canonHas73BooksAnd7Deuterocanonicals() {
        assertEquals(73, CatholicCanon.books.size)
        assertEquals(46, CatholicCanon.books.count { it.testament == Testament.ANCIEN })
        assertEquals(27, CatholicCanon.books.count { it.testament == Testament.NOUVEAU })
        assertEquals(7, CatholicCanon.books.count { it.isDeuterocanonical })
        assertEquals(22, CatholicCanon.hebrewToVulgatePsalm(23))
    }

    @Test
    fun easterAndAdventAreAccurate() {
        assertEquals(LocalDate.of(2026, 4, 5), LiturgicalEngine.getEasterDate(2026))
        val advent = LiturgicalEngine.getLiturgicalDay(LocalDate.of(2026, 11, 29))
        assertEquals(LiturgicalSeason.AVENT, advent.season)
        assertEquals('B', advent.sundayCycle)
    }
}
