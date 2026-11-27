package com.kedem.bible.domain

enum class Testament {
    ANCIEN,
    NOUVEAU,
}

data class CanonBook(
    val code: String,
    val order: Int,
    val nameFr: String,
    val abbrFr: String,
    val testament: Testament,
    val isDeuterocanonical: Boolean = false,
)

object CatholicCanon {
    val books: List<CanonBook> = listOf(
        // Pentateuque (5)
        CanonBook("GEN", 1, "Genèse", "Gn", Testament.ANCIEN),
        CanonBook("EXO", 2, "Exode", "Ex", Testament.ANCIEN),
        CanonBook("LEV", 3, "Lévitique", "Lv", Testament.ANCIEN),
        CanonBook("NUM", 4, "Nombres", "Nb", Testament.ANCIEN),
        CanonBook("DEU", 5, "Deutéronome", "Dt", Testament.ANCIEN),
        // Historiques (16)
        CanonBook("JOS", 6, "Josué", "Jos", Testament.ANCIEN),
        CanonBook("JDG", 7, "Juges", "Jg", Testament.ANCIEN),
        CanonBook("RUT", 8, "Ruth", "Rt", Testament.ANCIEN),
        CanonBook("1SA", 9, "1 Samuel", "1 S", Testament.ANCIEN),
        CanonBook("2SA", 10, "2 Samuel", "2 S", Testament.ANCIEN),
        CanonBook("1KI", 11, "1 Rois", "1 R", Testament.ANCIEN),
        CanonBook("2KI", 12, "2 Rois", "2 R", Testament.ANCIEN),
        CanonBook("1CH", 13, "1 Chroniques", "1 Ch", Testament.ANCIEN),
        CanonBook("2CH", 14, "2 Chroniques", "2 Ch", Testament.ANCIEN),
        CanonBook("EZR", 15, "Esdras", "Esd", Testament.ANCIEN),
        CanonBook("NEH", 16, "Néhémie", "Ne", Testament.ANCIEN),
        CanonBook("TOB", 17, "Tobie", "Tb", Testament.ANCIEN, isDeuterocanonical = true),
        CanonBook("JDT", 18, "Judith", "Jdt", Testament.ANCIEN, isDeuterocanonical = true),
        CanonBook("EST", 19, "Esther", "Est", Testament.ANCIEN),
        CanonBook("1MA", 20, "1 Maccabées", "1 M", Testament.ANCIEN, isDeuterocanonical = true),
        CanonBook("2MA", 21, "2 Maccabées", "2 M", Testament.ANCIEN, isDeuterocanonical = true),
        // Poétiques & Sapientiaux (7)
        CanonBook("JOB", 22, "Job", "Jb", Testament.ANCIEN),
        CanonBook("PSA", 23, "Psaumes", "Ps", Testament.ANCIEN),
        CanonBook("PRO", 24, "Proverbes", "Pr", Testament.ANCIEN),
        CanonBook("ECC", 25, "Ecclésiaste", "Qo", Testament.ANCIEN),
        CanonBook("SNG", 26, "Cantique", "Ct", Testament.ANCIEN),
        CanonBook("WIS", 27, "Sagesse", "Sg", Testament.ANCIEN, isDeuterocanonical = true),
        CanonBook("SIR", 28, "Siracide", "Si", Testament.ANCIEN, isDeuterocanonical = true),
        // Prophétiques (18)
        CanonBook("ISA", 29, "Isaïe", "Is", Testament.ANCIEN),
        CanonBook("JER", 30, "Jérémie", "Jr", Testament.ANCIEN),
        CanonBook("LAM", 31, "Lamentations", "Lm", Testament.ANCIEN),
        CanonBook("BAR", 32, "Baruch", "Ba", Testament.ANCIEN, isDeuterocanonical = true),
        CanonBook("EZK", 33, "Ézéchiel", "Ez", Testament.ANCIEN),
        CanonBook("DAN", 34, "Daniel", "Dn", Testament.ANCIEN),
        CanonBook("HOS", 35, "Osée", "Os", Testament.ANCIEN),
        CanonBook("JOL", 36, "Joël", "Jl", Testament.ANCIEN),
        CanonBook("AMO", 37, "Amos", "Am", Testament.ANCIEN),
        CanonBook("OBA", 38, "Abdias", "Ab", Testament.ANCIEN),
        CanonBook("JON", 39, "Jonas", "Jon", Testament.ANCIEN),
        CanonBook("MIC", 40, "Michée", "Mi", Testament.ANCIEN),
        CanonBook("NAM", 41, "Nahum", "Na", Testament.ANCIEN),
        CanonBook("HAB", 42, "Habacuc", "Ha", Testament.ANCIEN),
        CanonBook("ZEP", 43, "Sophonie", "So", Testament.ANCIEN),
        CanonBook("HAG", 44, "Aggée", "Ag", Testament.ANCIEN),
        CanonBook("ZEC", 45, "Zacharie", "Za", Testament.ANCIEN),
        CanonBook("MAL", 46, "Malachie", "Ml", Testament.ANCIEN),
        // Nouveau Testament (27)
        CanonBook("MAT", 47, "Matthieu", "Mt", Testament.NOUVEAU),
        CanonBook("MRK", 48, "Marc", "Mc", Testament.NOUVEAU),
        CanonBook("LUK", 49, "Luc", "Lc", Testament.NOUVEAU),
        CanonBook("JHN", 50, "Jean", "Jn", Testament.NOUVEAU),
        CanonBook("ACT", 51, "Actes", "Ac", Testament.NOUVEAU),
        CanonBook("ROM", 52, "Romains", "Rm", Testament.NOUVEAU),
        CanonBook("1CO", 53, "1 Corinthiens", "1 Co", Testament.NOUVEAU),
        CanonBook("2CO", 54, "2 Corinthiens", "2 Co", Testament.NOUVEAU),
        CanonBook("GAL", 55, "Galates", "Ga", Testament.NOUVEAU),
        CanonBook("EPH", 56, "Éphésiens", "Ep", Testament.NOUVEAU),
        CanonBook("PHP", 57, "Philippiens", "Ph", Testament.NOUVEAU),
        CanonBook("COL", 58, "Colossiens", "Col", Testament.NOUVEAU),
        CanonBook("1TH", 59, "1 Thessaloniciens", "1 Th", Testament.NOUVEAU),
        CanonBook("2TH", 60, "2 Thessaloniciens", "2 Th", Testament.NOUVEAU),
        CanonBook("1TI", 61, "1 Timothée", "1 Tm", Testament.NOUVEAU),
        CanonBook("2TI", 62, "2 Timothée", "2 Tm", Testament.NOUVEAU),
        CanonBook("TIT", 63, "Tite", "Tt", Testament.NOUVEAU),
        CanonBook("PHM", 64, "Philémon", "Phm", Testament.NOUVEAU),
        CanonBook("HEB", 65, "Hébreux", "He", Testament.NOUVEAU),
        CanonBook("JAS", 66, "Jacques", "Jc", Testament.NOUVEAU),
        CanonBook("1PE", 67, "1 Pierre", "1 P", Testament.NOUVEAU),
        CanonBook("2PE", 68, "2 Pierre", "2 P", Testament.NOUVEAU),
        CanonBook("1JN", 69, "1 Jean", "1 Jn", Testament.NOUVEAU),
        CanonBook("2JN", 70, "2 Jean", "2 Jn", Testament.NOUVEAU),
        CanonBook("3JN", 71, "3 Jean", "3 Jn", Testament.NOUVEAU),
        CanonBook("JUD", 72, "Jude", "Jude", Testament.NOUVEAU),
        CanonBook("REV", 73, "Apocalypse", "Ap", Testament.NOUVEAU),
    )

    val byCode: Map<String, CanonBook> = books.associateBy { it.code }

    fun hebrewToVulgatePsalm(hebrewNum: Int): Int = when {
        hebrewNum in 11..113 -> hebrewNum - 1
        hebrewNum == 114 || hebrewNum == 115 -> 113
        hebrewNum == 116 -> 114
        hebrewNum in 117..146 -> hebrewNum - 1
        hebrewNum == 147 -> 146
        else -> hebrewNum
    }
}
