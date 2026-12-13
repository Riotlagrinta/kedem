package com.kedem.bible.data

import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import com.kedem.bible.domain.CatholicCanon
import com.kedem.bible.domain.LiturgicalSeason
import java.io.File
import java.io.FileOutputStream

data class BibleVerseRow(
    val id: String,
    val bookCode: String,
    val bookName: String,
    val chapter: Int,
    val verse: Int,
    val text: String,
)

data class LectionaryBlock(
    val readingType: String,
    val refDisplayFr: String,
    val verses: List<BibleVerseRow>,
)

class BibleDatabaseHelper(private val context: Context) :
    SQLiteOpenHelper(context, DB_NAME, null, DB_VERSION) {

    companion object {
        private const val DB_NAME = "kedem_bible_fr.sqlite"
        private const val ASSET_NAME = "kedem_bible_fr.sqlite"
        private const val DB_VERSION = 4
    }

    init {
        ensurePrepackagedDatabase()
    }

    private fun ensurePrepackagedDatabase() {
        val dbFile = context.getDatabasePath(DB_NAME)
        val markerFile = File(dbFile.parentFile, "$DB_NAME.ver")
        val currentMarker = if (markerFile.exists()) markerFile.readText().trim() else ""
        if (dbFile.exists() && dbFile.length() > 100_000L && currentMarker == DB_VERSION.toString()) return

        dbFile.parentFile?.mkdirs()
        try {
            context.assets.open(ASSET_NAME).use { input ->
                FileOutputStream(File(dbFile.absolutePath)).use { output ->
                    input.copyTo(output)
                }
            }
            markerFile.writeText(DB_VERSION.toString())
        } catch (_: Exception) {
            // Repli sûr si l'asset n'est pas encore empaqueté
        }
    }

    override fun onCreate(db: SQLiteDatabase) = Unit
    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) = Unit

    fun getVersesByBook(bookCode: String): List<BibleVerseRow> {
        val db = readableDatabase
        val results = mutableListOf<BibleVerseRow>()
        val sql = """
            SELECT v.id, v.book_code, COALESCE(b.name_fr, v.book_code), v.chapter, v.verse, v.text
            FROM verses v
            LEFT JOIN books b ON b.code = v.book_code
            WHERE v.book_code = ?
            ORDER BY v.chapter ASC, v.verse ASC
        """.trimIndent()

        try {
            db.rawQuery(sql, arrayOf(bookCode)).use { cursor ->
                while (cursor.moveToNext()) {
                    results.add(
                        BibleVerseRow(
                            id = cursor.getString(0),
                            bookCode = cursor.getString(1),
                            bookName = cursor.getString(2),
                            chapter = cursor.getInt(3),
                            verse = cursor.getInt(4),
                            text = cursor.getString(5),
                        ),
                    )
                }
            }
        } catch (_: Exception) {
            return fallbackVerses(bookCode)
        }
        return if (results.isEmpty() && bookCode == "JHN") fallbackVerses(bookCode) else results
    }

    fun getVerseByRef(bookCode: String, chapter: Int, verse: Int): BibleVerseRow? {
        val db = readableDatabase
        val sql = """
            SELECT v.id, v.book_code, COALESCE(b.name_fr, v.book_code), v.chapter, v.verse, v.text
            FROM verses v
            LEFT JOIN books b ON b.code = v.book_code
            WHERE v.book_code = ? AND v.chapter = ? AND v.verse = ?
            LIMIT 1
        """.trimIndent()
        try {
            db.rawQuery(sql, arrayOf(bookCode, chapter.toString(), verse.toString())).use { cursor ->
                if (cursor.moveToFirst()) {
                    return BibleVerseRow(
                        id = cursor.getString(0),
                        bookCode = cursor.getString(1),
                        bookName = cursor.getString(2),
                        chapter = cursor.getInt(3),
                        verse = cursor.getInt(4),
                        text = cursor.getString(5),
                    )
                }
            }
        } catch (_: Exception) {
            // Repli ci-dessous
        }
        return fallbackVerses("JHN").firstOrNull()
    }

    /** Sélectionne un verset du jour parmi la table verse_themes (600+ versets SQLite). */
    fun getThemedVerseForDate(themeIds: Set<String>, isoDate: String): BibleVerseRow? {
        val db = readableDatabase
        val refs = mutableListOf<String>()
        try {
            if (themeIds.isNotEmpty()) {
                val placeholders = themeIds.joinToString(",") { "?" }
                val sql = "SELECT DISTINCT verse_ref FROM verse_themes WHERE theme_id IN ($placeholders) ORDER BY verse_ref ASC"
                db.rawQuery(sql, themeIds.toTypedArray()).use { cursor ->
                    while (cursor.moveToNext()) {
                        refs.add(cursor.getString(0))
                    }
                }
            }
            if (refs.isEmpty()) {
                db.rawQuery("SELECT DISTINCT verse_ref FROM verse_themes ORDER BY verse_ref ASC", null).use { cursor ->
                    while (cursor.moveToNext()) {
                        refs.add(cursor.getString(0))
                    }
                }
            }
        } catch (_: Exception) {
            // Repli vers sélection fixe si la table est absente
        }

        if (refs.isNotEmpty()) {
            val seed = "$isoDate:${themeIds.sorted().joinToString(",")}"
            var hash = 0
            for (ch in seed) {
                hash = hash * 31 + ch.code
            }
            val index = ((hash % refs.size) + refs.size) % refs.size
            val parts = refs[index].split(":")
            val book = parts.getOrNull(0)
            val chap = parts.getOrNull(1)?.toIntOrNull()
            val verseNum = parts.getOrNull(2)?.toIntOrNull()
            if (book != null && chap != null && verseNum != null) {
                return getVerseByRef(book, chap, verseNum)
            }
        }
        return null
    }

    fun getLectionaryForDay(
        cycleKey: String,
        season: LiturgicalSeason,
        isoDate: String = "",
    ): List<LectionaryBlock> {
        val db = readableDatabase
        val fallbackPrefix = when (season) {
            LiturgicalSeason.AVENT -> "SEASON_AVENT"
            LiturgicalSeason.NOEL -> "SEASON_NOEL"
            LiturgicalSeason.CAREME -> "SEASON_CAREME"
            LiturgicalSeason.PAQUES -> "SEASON_PAQUES"
            LiturgicalSeason.ORDINAIRE -> "SEASON_ORDINAIRE"
        }
        val ultimateFallbackKey = when (season) {
            LiturgicalSeason.AVENT -> "SEASON_AVENT"
            LiturgicalSeason.NOEL -> "FIXED_12_25"
            LiturgicalSeason.CAREME -> "SEASON_CAREME"
            LiturgicalSeason.PAQUES -> "SEASON_PAQUES"
            LiturgicalSeason.ORDINAIRE -> "SEASON_ORDINAIRE"
        }

        val blocks = mutableListOf<LectionaryBlock>()
        try {
            val specs = mutableListOf<Triple<String, String, List<Int>>>()
            val bookCodes = mutableListOf<String>()

            fun loadSpecs(key: String) {
                db.rawQuery(
                    "SELECT reading_type, ref_display_fr, book_code, chapter_start, verse_start, chapter_end, verse_end FROM lectionary_readings WHERE cycle_key = ?",
                    arrayOf(key),
                ).use { cursor ->
                    while (cursor.moveToNext()) {
                        specs.add(
                            Triple(
                                cursor.getString(0),
                                cursor.getString(1),
                                listOf(cursor.getInt(3), cursor.getInt(4), cursor.getInt(5), cursor.getInt(6)),
                            ),
                        )
                        bookCodes.add(cursor.getString(2))
                    }
                }
            }

            loadSpecs(cycleKey)
            if (specs.isEmpty()) {
                val seasonPool = mutableListOf<String>()
                db.rawQuery(
                    "SELECT DISTINCT cycle_key FROM lectionary_readings WHERE cycle_key LIKE ? ORDER BY cycle_key ASC",
                    arrayOf("$fallbackPrefix%"),
                ).use { cursor ->
                    while (cursor.moveToNext()) {
                        seasonPool.add(cursor.getString(0))
                    }
                }
                val chosenKey = if (seasonPool.isNotEmpty()) {
                    var hash = 0
                    val seed = if (isoDate.isNotBlank()) isoDate else cycleKey
                    for (ch in seed) {
                        hash = (hash * 31 + ch.code) and 0x7fffffff
                    }
                    seasonPool[hash % seasonPool.size]
                } else {
                    ultimateFallbackKey
                }
                loadSpecs(chosenKey)
            }

            specs.forEachIndexed { idx, (type, refDisplay, bounds) ->
                val book = bookCodes[idx]
                val excerpt = getVersesByBook(book).filter { v ->
                    val afterStart = v.chapter > bounds[0] || (v.chapter == bounds[0] && v.verse >= bounds[1])
                    val beforeEnd = v.chapter < bounds[2] || (v.chapter == bounds[2] && v.verse <= bounds[3])
                    afterStart && beforeEnd
                }
                blocks.add(LectionaryBlock(type, refDisplay, excerpt))
            }
        } catch (_: Exception) {
            return emptyList()
        }
        return blocks
    }

    fun searchFts(rawQuery: String): List<BibleVerseRow> {
        val sanitized = rawQuery
            .replace(Regex("[^\\p{L}\\p{N}\\s]"), " ")
            .trim()
        if (sanitized.isBlank()) return emptyList()

        val ftsTerm = sanitized
            .split(Regex("\\s+"))
            .filter { it.isNotBlank() }
            .joinToString(" AND ") { "${it}*" }

        val db = readableDatabase
        val results = mutableListOf<BibleVerseRow>()
        val sql = """
            SELECT v.id, v.book_code, COALESCE(b.name_fr, v.book_code), v.chapter, v.verse, v.text
            FROM verses_fts
            JOIN verses v ON v.rowid = verses_fts.rowid
            LEFT JOIN books b ON b.code = v.book_code
            WHERE verses_fts MATCH ?
            LIMIT 40
        """.trimIndent()

        try {
            db.rawQuery(sql, arrayOf(ftsTerm)).use { cursor ->
                while (cursor.moveToNext()) {
                    results.add(
                        BibleVerseRow(
                            id = cursor.getString(0),
                            bookCode = cursor.getString(1),
                            bookName = cursor.getString(2),
                            chapter = cursor.getInt(3),
                            verse = cursor.getInt(4),
                            text = cursor.getString(5),
                        ),
                    )
                }
            }
        } catch (_: Exception) {
            return emptyList()
        }
        return results
    }

    private fun fallbackVerses(bookCode: String): List<BibleVerseRow> {
        val name = CatholicCanon.byCode[bookCode]?.nameFr ?: bookCode
        return if (bookCode == "JHN") {
            listOf(
                BibleVerseRow(
                    id = "fr_crampon:JHN:14:27",
                    bookCode = "JHN",
                    bookName = name,
                    chapter = 14,
                    verse = 27,
                    text = "Je vous laisse la paix, je vous donne ma paix ; je ne vous la donne pas comme le monde la donne.",
                ),
            )
        } else {
            emptyList()
        }
    }
}
