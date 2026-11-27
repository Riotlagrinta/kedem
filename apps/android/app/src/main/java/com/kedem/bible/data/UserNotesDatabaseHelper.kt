package com.kedem.bible.data

import android.content.ContentValues
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper

enum class HighlightColor(val key: String, val hex: Long) {
    GOLD("gold", 0x38E8BE5A),
    LAPIS("lapis", 0x283B6FD8),
    OLIVE("olive", 0x2E4F8A4B),
    TERRACOTTA("terracotta", 0x2EC66B49),
}

data class UserVerseState(
    val bookmarked: Boolean = false,
    val highlight: HighlightColor? = null,
    val note: String? = null,
)

/**
 * Base locale séparée pour les favoris, surlignages et notes personnelles
 * afin de ne jamais être écrasée lors des mises à jour de la Bible.
 */
class UserNotesDatabaseHelper(context: Context) :
    SQLiteOpenHelper(context, "kedem_user.sqlite", null, 1) {

    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL(
            """
            CREATE TABLE IF NOT EXISTS user_items (
                key TEXT PRIMARY KEY,
                item_type TEXT NOT NULL,
                verse_ref TEXT NOT NULL,
                color TEXT,
                note_text TEXT,
                updated_at INTEGER NOT NULL
            )
            """.trimIndent(),
        )
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) = Unit

    fun getAllStates(): Map<String, UserVerseState> {
        val map = mutableMapOf<String, UserVerseState>()
        readableDatabase.rawQuery(
            "SELECT item_type, verse_ref, color, note_text FROM user_items",
            null,
        ).use { cursor ->
            while (cursor.moveToNext()) {
                val type = cursor.getString(0)
                val ref = cursor.getString(1)
                val color = cursor.getString(2)
                val note = cursor.getString(3)
                val prev = map[ref] ?: UserVerseState()
                map[ref] = when (type) {
                    "bookmark" -> prev.copy(bookmarked = true)
                    "highlight" -> prev.copy(highlight = HighlightColor.entries.find { it.key == color })
                    "note" -> prev.copy(note = note)
                    else -> prev
                }
            }
        }
        return map
    }

    fun toggleBookmark(verseRef: String) {
        val key = "bookmark:$verseRef"
        val db = writableDatabase
        val exists = db.rawQuery("SELECT 1 FROM user_items WHERE key = ?", arrayOf(key)).use { it.moveToFirst() }
        if (exists) {
            db.delete("user_items", "key = ?", arrayOf(key))
        } else {
            val values = ContentValues().apply {
                put("key", key)
                put("item_type", "bookmark")
                put("verse_ref", verseRef)
                put("updated_at", System.currentTimeMillis())
            }
            db.insertWithOnConflict("user_items", null, values, SQLiteDatabase.CONFLICT_REPLACE)
        }
    }

    fun setHighlight(verseRef: String, color: HighlightColor?) {
        val key = "highlight:$verseRef"
        val db = writableDatabase
        if (color == null) {
            db.delete("user_items", "key = ?", arrayOf(key))
            return
        }
        val values = ContentValues().apply {
            put("key", key)
            put("item_type", "highlight")
            put("verse_ref", verseRef)
            put("color", color.key)
            put("updated_at", System.currentTimeMillis())
        }
        db.insertWithOnConflict("user_items", null, values, SQLiteDatabase.CONFLICT_REPLACE)
    }

    fun saveNote(verseRef: String, noteText: String) {
        val key = "note:$verseRef"
        val db = writableDatabase
        val trimmed = noteText.trim()
        if (trimmed.isEmpty()) {
            db.delete("user_items", "key = ?", arrayOf(key))
            return
        }
        val values = ContentValues().apply {
            put("key", key)
            put("item_type", "note")
            put("verse_ref", verseRef)
            put("note_text", trimmed.take(4000))
            put("updated_at", System.currentTimeMillis())
        }
        db.insertWithOnConflict("user_items", null, values, SQLiteDatabase.CONFLICT_REPLACE)
    }
}
