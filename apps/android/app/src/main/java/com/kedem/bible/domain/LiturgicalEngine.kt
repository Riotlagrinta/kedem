package com.kedem.bible.domain

import java.time.DayOfWeek
import java.time.LocalDate
import java.time.temporal.ChronoUnit

enum class LiturgicalColor(val labelFr: String) {
    VERT("Vert"),
    BLANC("Blanc"),
    VIOLET("Violet"),
    ROUGE("Rouge"),
}

enum class LiturgicalSeason(val labelFr: String) {
    AVENT("Avent"),
    NOEL("Noël"),
    CAREME("Carême"),
    PAQUES("Pâques"),
    ORDINAIRE("Ordinaire"),
}

data class LiturgicalDay(
    val date: LocalDate,
    val sundayCycle: Char,
    val weekdayCycle: String,
    val season: LiturgicalSeason,
    val color: LiturgicalColor,
    val weekNumber: Int,
    val titleFr: String,
    val cycleKey: String,
)

object LiturgicalEngine {
    /** Algorithme de Meeus/Butcher pour le dimanche de Pâques grégorien. */
    fun getEasterDate(year: Int): LocalDate {
        val a = year % 19
        val b = year / 100
        val c = year % 100
        val d = b / 4
        val e = b % 4
        val f = (b + 8) / 25
        val g = (b - f + 1) / 3
        val h = (19 * a + b - d - g + 15) % 30
        val i = c / 4
        val k = c % 4
        val l = (32 + 2 * e + 2 * i - h - k) % 7
        val m = (a + 11 * h + 22 * l) / 451
        val month = (h + l - 7 * m + 114) / 31
        val day = ((h + l - 7 * m + 114) % 31) + 1
        return LocalDate.of(year, month, day)
    }

    fun getFirstSundayOfAdvent(year: Int): LocalDate {
        val nov30 = LocalDate.of(year, 11, 30)
        val dow = nov30.dayOfWeek.value % 7 // 0 = dimanche
        val offset = if (dow <= 3) -dow.toLong() else (7 - dow).toLong()
        return nov30.plusDays(offset)
    }

    fun getBaptismOfTheLord(year: Int): LocalDate {
        val jan6 = LocalDate.of(year, 1, 6)
        val dow = jan6.dayOfWeek.value % 7
        val daysUntilSunday = if (dow == 0) 7L else (7 - dow).toLong()
        return jan6.plusDays(daysUntilSunday)
    }

    fun getLiturgicalDay(date: LocalDate = LocalDate.now()): LiturgicalDay {
        val year = date.year
        val isSunday = date.dayOfWeek == DayOfWeek.SUNDAY
        val advent = getFirstSundayOfAdvent(year)
        val liturgicalYear = if (!date.isBefore(advent)) year + 1 else year

        val sundayCycle = when (liturgicalYear % 3) {
            1 -> 'A'
            2 -> 'B'
            else -> 'C'
        }
        val weekdayCycle = if (liturgicalYear % 2 == 1) "I" else "II"

        val easter = getEasterDate(year)
        val ashWednesday = easter.minusDays(46)
        val palmSunday = easter.minusDays(7)
        val goodFriday = easter.minusDays(2)
        val pentecost = easter.plusDays(49)
        val christmas = LocalDate.of(year, 12, 25)
        val baptism = getBaptismOfTheLord(year)

        return when {
            !date.isBefore(advent) && date.isBefore(christmas) -> {
                val week = (ChronoUnit.DAYS.between(advent, date) / 7).toInt() + 1
                val title = if (isSunday) {
                    "${week}${if (week == 1) "er" else "e"} Dimanche de l'Avent"
                } else {
                    "Férie de l'Avent (${week}e semaine)"
                }
                LiturgicalDay(
                    date = date,
                    sundayCycle = sundayCycle,
                    weekdayCycle = weekdayCycle,
                    season = LiturgicalSeason.AVENT,
                    color = LiturgicalColor.VIOLET,
                    weekNumber = week,
                    titleFr = title,
                    cycleKey = if (isSunday) "SUNDAY_${sundayCycle}_ADV_$week" else "WEEKDAY_ADV_$week",
                )
            }

            !date.isBefore(christmas) || !date.isAfter(baptism) -> {
                val (title, key) = when {
                    date.monthValue == 12 && date.dayOfMonth == 25 -> "Nativité du Seigneur (Noël)" to "FIXED_12_25"
                    date.monthValue == 1 && date.dayOfMonth == 1 -> "Sainte Marie, Mère de Dieu" to "FIXED_01_01"
                    date.monthValue == 1 && date.dayOfMonth == 6 -> "Épiphanie du Seigneur" to "FIXED_01_06"
                    date == baptism -> "Baptême du Seigneur" to "BAPTISM_$sundayCycle"
                    else -> "Temps de Noël" to "CHRISTMAS_${date.monthValue}_${date.dayOfMonth}"
                }
                LiturgicalDay(date, sundayCycle, weekdayCycle, LiturgicalSeason.NOEL, LiturgicalColor.BLANC, 1, title, key)
            }

            !date.isBefore(ashWednesday) && date.isBefore(easter) -> {
                when (date) {
                    ashWednesday -> LiturgicalDay(date, sundayCycle, weekdayCycle, LiturgicalSeason.CAREME, LiturgicalColor.VIOLET, 0, "Mercredi des Cendres", "ASH_WEDNESDAY")
                    palmSunday -> LiturgicalDay(date, sundayCycle, weekdayCycle, LiturgicalSeason.CAREME, LiturgicalColor.ROUGE, 6, "Dimanche des Rameaux et de la Passion", "PALM_SUNDAY_$sundayCycle")
                    goodFriday -> LiturgicalDay(date, sundayCycle, weekdayCycle, LiturgicalSeason.CAREME, LiturgicalColor.ROUGE, 6, "Vendredi Saint — Passion du Seigneur", "GOOD_FRIDAY")
                    else -> {
                        val firstSunday = easter.minusDays(42)
                        val week = if (date.isBefore(firstSunday)) 0 else (ChronoUnit.DAYS.between(firstSunday, date) / 7).toInt() + 1
                        val title = when {
                            isSunday -> "${week}${if (week == 1) "er" else "e"} Dimanche de Carême"
                            week == 6 -> "Semaine Sainte"
                            else -> "Férie de Carême (${week}e semaine)"
                        }
                        LiturgicalDay(date, sundayCycle, weekdayCycle, LiturgicalSeason.CAREME, LiturgicalColor.VIOLET, week, title, "LENT_$week")
                    }
                }
            }

            !date.isBefore(easter) && !date.isAfter(pentecost) -> {
                val week = (ChronoUnit.DAYS.between(easter, date) / 7).toInt() + 1
                when (date) {
                    easter -> LiturgicalDay(date, sundayCycle, weekdayCycle, LiturgicalSeason.PAQUES, LiturgicalColor.BLANC, 1, "Dimanche de Pâques — Résurrection", "EASTER_SUNDAY")
                    pentecost -> LiturgicalDay(date, sundayCycle, weekdayCycle, LiturgicalSeason.PAQUES, LiturgicalColor.ROUGE, week, "Dimanche de la Pentecôte", "PENTECOST_$sundayCycle")
                    else -> {
                        val title = if (isSunday) "${week}e Dimanche de Pâques" else "Temps Pascal (${week}e semaine)"
                        LiturgicalDay(date, sundayCycle, weekdayCycle, LiturgicalSeason.PAQUES, LiturgicalColor.BLANC, week, title, "EASTER_$week")
                    }
                }
            }

            else -> {
                val christKing = advent.minusDays(7)
                val week = if (date.isBefore(ashWednesday)) {
                    (ChronoUnit.DAYS.between(baptism.plusDays(1), date) / 7).toInt() + 1
                } else {
                    val daysUntil = ChronoUnit.DAYS.between(date, christKing)
                    val weeksBefore = kotlin.math.ceil(daysUntil / 7.0).toInt()
                    maxOf(1, 34 - weeksBefore)
                }
                val isChristKing = isSunday && date == christKing
                val color = if (isChristKing) LiturgicalColor.BLANC else LiturgicalColor.VERT
                val title = when {
                    isChristKing -> "Le Christ, Roi de l’Univers"
                    isSunday -> "${week}e Dimanche du Temps Ordinaire"
                    else -> "Temps Ordinaire (${week}e semaine)"
                }
                LiturgicalDay(date, sundayCycle, weekdayCycle, LiturgicalSeason.ORDINAIRE, color, week, title, "ORD_$week")
            }
        }
    }
}
