package com.kedem.bible.domain

import android.content.Context

const val OPENING_PRAYER_FR =
    "Seigneur, en ouvrant Kédem aujourd’hui, dépose Ta paix dans mon cœur, éclaire mon esprit par Ta Parole vivante et marche à mes côtés tout au long de cette journée. Amen."

enum class AgeRange(val id: String, val labelFr: String) {
    UNDER_18("under_18", "Moins de 18 ans"),
    AGE_18_25("18_25", "18 – 25 ans"),
    AGE_26_40("26_40", "26 – 40 ans"),
    AGE_41_59("41_59", "41 – 59 ans"),
    AGE_60_PLUS("60_plus", "60 ans et +");

    companion object {
        fun fromId(id: String?): AgeRange? = entries.firstOrNull { it.id == id }
    }
}

enum class SpiritualThemeOption(val id: String, val labelFr: String, val sampleRefs: List<String>) {
    PAIX("paix", "Paix", listOf("JHN:14:27", "PSA:23:1", "PHP:4:7", "MAT:11:28", "ISA:26:3")),
    FOI("foi", "Foi", listOf("HEB:11:1", "MRK:11:24", "ROM:10:17", "2CO:5:7", "MAT:17:20")),
    FORCE("force", "Force", listOf("ISA:40:31", "PHP:4:13", "JOS:1:9", "PSA:27:1", "ISA:41:10")),
    GRATITUDE("gratitude", "Gratitude", listOf("1TH:5:18", "PSA:118:1", "PSA:100:4", "COL:3:17")),
    AMOUR_PARDON("amour-pardon", "Amour & Pardon", listOf("1CO:13:4", "COL:3:13", "1JN:4:8", "EPH:4:32")),
    SAGESSE("sagesse", "Sagesse", listOf("PRO:3:5", "JAS:1:5", "WIS:7:7", "SIR:1:1")),
    PRIERE("priere", "Prière", listOf("MAT:6:6", "LUK:18:1", "PHP:4:6", "1TH:5:17")),
    FAMILLE("famille", "Famille", listOf("EPH:6:1", "COL:3:14", "TOB:8:7", "PSA:127:1")),
    ESPERANCE("esperance", "Espérance", listOf("JER:29:11", "ROM:15:13", "ROM:8:28", "PSA:42:6")),
    TRAVAIL("travail", "Travail", listOf("COL:3:23", "PSA:128:2", "PRO:16:3")),
    MISERICORDE("misericorde", "Miséricorde", listOf("LUK:6:36", "PSA:103:8", "PSA:51:3")),
    TEMPS_LITURGIQUES("temps-liturgiques", "Temps liturgiques", listOf("JHN:3:16", "ISA:9:5", "JHN:1:14"));

    companion object {
        fun fromId(id: String?): SpiritualThemeOption? = entries.firstOrNull { it.id == id }
    }
}

enum class SpiritualGoal(val id: String, val labelFr: String, val themes: List<String>) {
    OVERCOME_TRIAL("overcome_trial", "Surmonter une épreuve difficile", listOf("force", "esperance")),
    DISCOVER_BIBLE("discover_bible", "Découvrir ou relire la Bible", listOf("foi", "sagesse")),
    DAILY_PRAYER("daily_prayer", "Installer une routine de prière", listOf("priere")),
    FIND_PEACE("find_peace", "Apaiser mon anxiété et trouver la paix", listOf("paix")),
    STRENGTHEN_FAITH("strengthen_faith", "Affermir ma foi dans le doute", listOf("foi", "esperance")),
    DAILY_VERSE("daily_verse", "Méditer un verset chaque jour", listOf("priere", "sagesse")),
    FORGIVE_LOVE("forgive_love", "Pardonner et aimer davantage", listOf("amour-pardon", "misericorde")),
    SEEK_WISDOM("seek_wisdom", "Trouver sagesse et discernement", listOf("sagesse")),
    BLESS_FAMILY("bless_family", "Bénir ma famille et mon foyer", listOf("famille")),
    OFFER_WORK("offer_work", "Consacrer mon travail et mes projets", listOf("travail")),
    GROW_GRATITUDE("grow_gratitude", "Cultiver la gratitude au quotidien", listOf("gratitude")),
    FOLLOW_LITURGY("follow_liturgy", "Suivre les lectures et temps de l’année", listOf("temps-liturgiques"));

    companion object {
        fun fromId(id: String?): SpiritualGoal? = entries.firstOrNull { it.id == id }
    }
}

enum class GodRelation(
    val id: String,
    val labelFr: String,
    val subtitleFr: String,
    val themes: List<String>,
) {
    CLOSE_DAILY("close_daily", "Très proche au quotidien", "Je prie régulièrement et je veux aller plus loin", listOf("priere", "gratitude")),
    SEEKING_MORE("seeking_more", "En quête de le connaître davantage", "Je souhaite mieux comprendre sa Parole", listOf("foi", "sagesse")),
    SILENCE_DOUBT("silence_doubt", "En période de silence ou de doute", "J’ai besoin de lumière et de réassurance", listOf("esperance", "foi")),
    RETURNING("returning", "De retour après une pause", "Je reprends doucement un chemin spirituel", listOf("misericorde", "paix")),
    IN_STORM("in_storm", "Je traverse une tempête", "J’ai besoin de force et de consolation", listOf("force", "paix", "misericorde"));

    companion object {
        fun fromId(id: String?): GodRelation? = entries.firstOrNull { it.id == id }
    }
}

enum class ChristianTradition(
    val id: String,
    val labelFr: String,
    val liturgyPrimary: Boolean,
) {
    CATHOLIQUE("catholique", "Catholique", true),
    PROTESTANTE("protestante", "Protestante", false),
    BAPTISTE("baptiste", "Baptiste", false),
    EVANGELIQUE("evangelique", "Évangélique / Pentecôtiste", false),
    ORTHODOXE("orthodoxe", "Orthodoxe", true),
    EN_CHEMIN("en_chemin", "En chemin / Autre", false);

    companion object {
        fun fromId(id: String?): ChristianTradition? = entries.firstOrNull { it.id == id }
    }
}

enum class FaithVision(
    val id: String,
    val labelFr: String,
    val subtitleFr: String,
    val themes: List<String>,
) {
    DAILY_PRAYER("daily_prayer", "Une prière quotidienne fidèle", "Parler à Dieu matin, midi et soir", listOf("priere")),
    SCRIPTURE_LISTENING("scripture_listening", "L’écoute régulière des Écritures", "Laisser la Bible guider mes décisions", listOf("sagesse", "foi")),
    LOVE_SERVICE("love_service", "L’amour concret et le service", "Pardonner, aider et bénir autour de moi", listOf("amour-pardon", "misericorde", "travail")),
    INNER_PEACE("inner_peace", "La paix intérieure malgré l’épreuve", "Garder confiance même dans l’incertitude", listOf("paix", "force", "esperance")),
    PRAISE_GRATITUDE("praise_gratitude", "La louange et l’action de grâce", "Reconnaître chaque bénédiction du jour", listOf("gratitude")),
    CHURCH_COMMUNITY("church_community", "La vie fraternelle et la famille", "Partager la foi en Église et à la maison", listOf("famille", "temps-liturgiques"));

    companion object {
        fun fromId(id: String?): FaithVision? = entries.firstOrNull { it.id == id }
    }
}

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

data class SpiritualProfile(
    val onboardingCompleted: Boolean = false,
    val userName: String = "",
    val ageRange: AgeRange? = null,
    val goals: Set<SpiritualGoal> = emptySet(),
    val godRelations: Set<GodRelation> = emptySet(),
    val tradition: ChristianTradition = ChristianTradition.CATHOLIQUE,
    val faithVisions: Set<FaithVision> = emptySet(),
    val selectedThemes: Set<String> = setOf("paix", "foi", "priere"),
    val verseFrequency: Int = 3,
    val windowStart: String = "06:00",
    val windowEnd: String = "21:00",
)

object EmotionalCheckIn {
    data class ParsedRef(val bookCode: String, val chapter: Int, val verse: Int)

    fun computeRecommendedThemes(
        goals: Set<SpiritualGoal>,
        godRelations: Set<GodRelation>,
        faithVisions: Set<FaithVision>,
    ): List<String> {
        val counts = linkedMapOf<String, Int>()
        goals.forEach { goal ->
            goal.themes.forEach { t -> counts[t] = (counts[t] ?: 0) + 2 }
        }
        godRelations.forEach { rel ->
            rel.themes.forEach { t -> counts[t] = (counts[t] ?: 0) + 2 }
        }
        faithVisions.forEach { vis ->
            vis.themes.forEach { t -> counts[t] = (counts[t] ?: 0) + 1 }
        }
        if (counts.isEmpty()) {
            return listOf("paix", "foi", "priere")
        }
        return counts.entries
            .sortedByDescending { it.value }
            .take(6)
            .map { it.key }
    }

    fun pickVerseRefForThemes(themeIds: Set<String>, isoDate: String): ParsedRef {
        val refs = themeIds
            .mapNotNull { SpiritualThemeOption.fromId(it) }
            .flatMap { it.sampleRefs }
            .ifEmpty { listOf("JHN:14:27", "PSA:23:1", "ROM:15:13") }

        val seed = "$isoDate:${themeIds.sorted().joinToString(",")}"
        var hash = 0
        for (ch in seed) {
            hash = hash * 31 + ch.code
        }
        val index = ((hash % refs.size) + refs.size) % refs.size
        return parseRef(refs[index])
    }

    fun pickVerseRefForDate(state: EmotionalState?, isoDate: String): ParsedRef {
        val pool = state?.verseRefs ?: listOf("JHN:14:27", "PSA:23:1", "ROM:15:13")
        val seed = "$isoDate:${state?.id ?: "default"}"
        var hash = 0
        for (ch in seed) {
            hash = hash * 31 + ch.code
        }
        val index = ((hash % pool.size) + pool.size) % pool.size
        return parseRef(pool[index])
    }

    private fun parseRef(raw: String): ParsedRef {
        val parts = raw.split(":")
        return ParsedRef(
            bookCode = parts.getOrNull(0) ?: "JHN",
            chapter = parts.getOrNull(1)?.toIntOrNull() ?: 14,
            verse = parts.getOrNull(2)?.toIntOrNull() ?: 27,
        )
    }
}

class EmotionalPrefsStore(context: Context) {
    private val prefs = context.getSharedPreferences("kedem_emotional_prefs", Context.MODE_PRIVATE)

    fun loadProfile(): SpiritualProfile {
        val goalSet = prefs.getStringSet(KEY_GOALS, emptySet()).orEmpty()
            .mapNotNull { SpiritualGoal.fromId(it) }.toSet()
        val relSet = prefs.getStringSet(KEY_RELATIONS, emptySet()).orEmpty()
            .mapNotNull { GodRelation.fromId(it) }.toSet()
        val visSet = prefs.getStringSet(KEY_VISIONS, emptySet()).orEmpty()
            .mapNotNull { FaithVision.fromId(it) }.toSet()
        val themeSet = prefs.getStringSet(KEY_THEMES, setOf("paix", "foi", "priere"))
            .orEmpty().ifEmpty { setOf("paix", "foi", "priere") }

        return SpiritualProfile(
            onboardingCompleted = prefs.getBoolean(KEY_ONBOARDING_COMPLETED, false),
            userName = prefs.getString(KEY_USER_NAME, "") ?: "",
            ageRange = AgeRange.fromId(prefs.getString(KEY_AGE_RANGE, null)),
            goals = goalSet,
            godRelations = relSet,
            tradition = ChristianTradition.fromId(prefs.getString(KEY_TRADITION, null))
                ?: ChristianTradition.CATHOLIQUE,
            faithVisions = visSet,
            selectedThemes = themeSet,
            verseFrequency = prefs.getInt(KEY_FREQUENCY, 3),
            windowStart = prefs.getString(KEY_WINDOW_START, "06:00") ?: "06:00",
            windowEnd = prefs.getString(KEY_WINDOW_END, "21:00") ?: "21:00",
        )
    }

    fun saveProfile(profile: SpiritualProfile) {
        prefs.edit()
            .putBoolean(KEY_ONBOARDING_COMPLETED, true)
            .putString(KEY_USER_NAME, profile.userName.trim())
            .putString(KEY_AGE_RANGE, profile.ageRange?.id)
            .putStringSet(KEY_GOALS, profile.goals.map { it.id }.toSet())
            .putStringSet(KEY_RELATIONS, profile.godRelations.map { it.id }.toSet())
            .putString(KEY_TRADITION, profile.tradition.id)
            .putStringSet(KEY_VISIONS, profile.faithVisions.map { it.id }.toSet())
            .putStringSet(KEY_THEMES, profile.selectedThemes.ifEmpty { setOf("paix", "foi", "priere") })
            .putInt(KEY_FREQUENCY, profile.verseFrequency.coerceIn(0, 12))
            .putString(KEY_WINDOW_START, profile.windowStart)
            .putString(KEY_WINDOW_END, profile.windowEnd)
            .apply()
    }

    fun markSkipped() {
        prefs.edit()
            .putBoolean(KEY_ONBOARDING_COMPLETED, true)
            .apply()
    }

    private companion object {
        const val KEY_ONBOARDING_COMPLETED = "onboarding_completed"
        const val KEY_USER_NAME = "user_name"
        const val KEY_AGE_RANGE = "age_range"
        const val KEY_GOALS = "spiritual_goals"
        const val KEY_RELATIONS = "god_relations"
        const val KEY_TRADITION = "christian_tradition"
        const val KEY_VISIONS = "faith_visions"
        const val KEY_THEMES = "selected_themes"
        const val KEY_FREQUENCY = "verse_frequency"
        const val KEY_WINDOW_START = "window_start"
        const val KEY_WINDOW_END = "window_end"
    }
}
