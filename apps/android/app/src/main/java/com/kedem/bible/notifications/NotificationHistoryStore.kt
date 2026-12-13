package com.kedem.bible.notifications

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

data class ReceivedNotificationItem(
    val id: String,
    val kind: String,
    val title: String,
    val body: String,
    val verseRef: String?,
    val bookName: String?,
    val chapterNumber: Int?,
    val verseNumber: Int?,
    val verseText: String?,
    val sentAtMs: Long,
) {
    fun displayReference(): String {
        if (!bookName.isNullOrBlank() && chapterNumber != null && verseNumber != null) {
            return "$bookName $chapterNumber, $verseNumber"
        }
        return title.replace(Regex("^Kédem\\s*[•—-]\\s*", RegexOption.IGNORE_CASE), "").trim()
            .ifBlank { "Parole du jour" }
    }

    fun displayVerseText(): String {
        return verseText?.takeIf { it.isNotBlank() } ?: body
    }
}

object NotificationHistoryStore {
    private const val PREFS_NAME = "kedem_notification_history_v1"
    private const val KEY_ITEMS = "items_json"
    private const val TTL_MS = 24L * 60L * 60L * 1000L

    fun load24h(context: Context): List<ReceivedNotificationItem> {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_ITEMS, null) ?: return emptyList()
        val now = System.currentTimeMillis()
        val valid = mutableListOf<ReceivedNotificationItem>()
        try {
            val arr = JSONArray(raw)
            for (i in 0 until arr.length()) {
                val obj = arr.optJSONObject(i) ?: continue
                val sentAt = obj.optLong("sentAtMs", 0L)
                if (now - sentAt > TTL_MS || sentAt <= 0L) continue
                valid.add(
                    ReceivedNotificationItem(
                        id = obj.optString("id"),
                        kind = obj.optString("kind", "verse"),
                        title = obj.optString("title"),
                        body = obj.optString("body"),
                        verseRef = obj.optString("verseRef").takeIf { it.isNotBlank() },
                        bookName = obj.optString("bookName").takeIf { it.isNotBlank() },
                        chapterNumber = if (obj.has("chapterNumber") && !obj.isNull("chapterNumber")) obj.optInt("chapterNumber") else null,
                        verseNumber = if (obj.has("verseNumber") && !obj.isNull("verseNumber")) obj.optInt("verseNumber") else null,
                        verseText = obj.optString("verseText").takeIf { it.isNotBlank() },
                        sentAtMs = sentAt,
                    ),
                )
            }
        } catch (_: Exception) {
            return emptyList()
        }
        val sorted = valid.sortedByDescending { it.sentAtMs }
        persist(context, sorted)
        return sorted
    }

    fun save(context: Context, item: ReceivedNotificationItem) {
        val existing = load24h(context)
        val deduped = (listOf(item) + existing.filterNot { it.id == item.id })
            .sortedByDescending { it.sentAtMs }
            .take(50)
        persist(context, deduped)
    }

    private fun persist(context: Context, items: List<ReceivedNotificationItem>) {
        val arr = JSONArray()
        items.forEach { item ->
            arr.put(
                JSONObject().apply {
                    put("id", item.id)
                    put("kind", item.kind)
                    put("title", item.title)
                    put("body", item.body)
                    put("verseRef", item.verseRef ?: JSONObject.NULL)
                    put("bookName", item.bookName ?: JSONObject.NULL)
                    put("chapterNumber", item.chapterNumber ?: JSONObject.NULL)
                    put("verseNumber", item.verseNumber ?: JSONObject.NULL)
                    put("verseText", item.verseText ?: JSONObject.NULL)
                    put("sentAtMs", item.sentAtMs)
                },
            )
        }
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_ITEMS, arr.toString())
            .apply()
    }
}
