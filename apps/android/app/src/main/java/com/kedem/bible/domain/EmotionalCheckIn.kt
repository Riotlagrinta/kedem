package com.kedem.bible.domain

import android.content.Context

enum class EmotionalState(
    val id: String,
    val labelFr: String,
    val subtitleFr: String,
    val recommendedThemes: List<String>,
    val defaultFrequency: Int,
    val verseRefs: List<String>,
) {
    ANXIEUX(
        id = "anxieux",
        labelFr = "Anxieux ou inquiet",
        subtitleFr = "Retrouver le calme intérieur et la paix du Christ",
        recommendedThemes = listOf("paix", "esperance", "priere"),
        defaultFrequency = 3,
        verseRefs = listOf("JHN:14:27", "PSA:23:1", "PHP:4:7", "MAT:11:28", "ISA:26:3", "JER:29:11"),
    ),
    EPROUVE(
        id = "eprouve",
        labelFr = "Fatigué ou éprouvé",
        subtitleFr = "Puiser force, courage et réconfort",
        recommendedThemes = listOf("force", "esperance", "misericorde"),
        defaultFrequency = 3,
        verseRefs = listOf("ISA:40:31", "PHP:4:13", "JOS:1:9", "PSA:27:1", "ISA:41:10", "ROM:8:28"),
    ),
    RECONNAISSANT(
        id = "reconnaissant",
        labelFr = "Reconnaissant & joyeux",
        subtitleFr = "Rendre grâce et louer le Seigneur chaque jour",
        recommendedThemes = listOf("gratitude", "amour-pardon", "famille"),
        defaultFrequency = 2,
        verseRefs = listOf("1TH:5:18", "PSA:118:1", "PSA:100:4", "COL:3:17", "EPH:4:32"),
    ),
    DOUTE(
        id = "doute",
        labelFr = "Dans le doute ou un choix",
        subtitleFr = "Chercher la sagesse, la lumière et la foi",
        recommendedThemes = listOf("foi", "sagesse", "temps-liturgiques"),
        defaultFrequency = 3,
        verseRefs = listOf("PRO:3:5", "JAS:1:5", "HEB:11:1", "WIS:7:7", "SIR:1:1", "JHN:3:16"),
    ),
    SEUL(
        id = "seul",
        labelFr = "Seul ou cœur blessé",
        subtitleFr = "Accueillir la tendresse, le pardon et la présence",
        recommendedThemes = listOf("misericorde", "amour-pardon", "famille"),
        defaultFrequency = 4,
        verseRefs = listOf("PSA:103:8", "LUK:6:36", "1JN:4:8", "1CO:13:4", "MAT:11:28", "PSA:127:1"),
    ),
    TRAVAIL(
        id = "travail",
        labelFr = "Tourné vers mes projets",
        subtitleFr = "Offrir son effort et agir avec droiture",
        recommendedThemes = listOf("travail", "sagesse", "foi"),
        defaultFrequency = 2,
        verseRefs = listOf("COL:3:23", "PRO:16:3", "PSA:128:2", "PRO:3:5", "PHP:4:13"),
    );

    companion object {
        fun fromId(id: String?): EmotionalState? = entries.firstOrNull { it.id == id }
    }
}

object EmotionalCheckIn {
    data class ParsedRef(val bookCode: String, val chapter: Int, val verse: Int)

    fun pickVerseRefForDate(state: EmotionalState?, isoDate: String): ParsedRef {
        val pool = state?.verseRefs ?: listOf("JHN:14:27", "PSA:23:1", "ROM:15:13")
        val seed = "$isoDate:${state?.id ?: "default"}"
        var hash = 0
        for (ch in seed) {
            hash = hash * 31 + ch.code
        }
        val index = ((hash % pool.size) + pool.size) % pool.size
        val parts = pool[index].split(":")
        val book = parts.getOrNull(0) ?: "JHN"
        val chapter = parts.getOrNull(1)?.toIntOrNull() ?: 14
        val verse = parts.getOrNull(2)?.toIntOrNull() ?: 27
        return ParsedRef(book, chapter, verse)
    }
}

class EmotionalPrefsStore(context: Context) {
    private val prefs = context.getSharedPreferences("kedem_emotional_prefs", Context.MODE_PRIVATE)

    fun isOnboardingCompleted(): Boolean = prefs.getBoolean(KEY_ONBOARDING_COMPLETED, false)

    fun getSelectedEmotion(): EmotionalState? =
        EmotionalState.fromId(prefs.getString(KEY_EMOTION_ID, null))

    fun getVerseFrequency(): Int = prefs.getInt(KEY_FREQUENCY, 3)

    fun saveSelection(state: EmotionalState, frequency: Int) {
        prefs.edit()
            .putBoolean(KEY_ONBOARDING_COMPLETED, true)
            .putString(KEY_EMOTION_ID, state.id)
            .putInt(KEY_FREQUENCY, frequency.coerceIn(1, 6))
            .apply()
    }

    fun markSkipped() {
        prefs.edit()
            .putBoolean(KEY_ONBOARDING_COMPLETED, true)
            .apply()
    }

    private companion object {
        const val KEY_ONBOARDING_COMPLETED = "onboarding_completed"
        const val KEY_EMOTION_ID = "emotional_state_id"
        const val KEY_FREQUENCY = "verse_frequency"
    }
}
