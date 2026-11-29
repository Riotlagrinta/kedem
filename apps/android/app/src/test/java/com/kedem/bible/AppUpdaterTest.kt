package com.kedem.bible

import com.kedem.bible.update.AppUpdater
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class AppUpdaterTest {

    @Test
    fun `parseVersionJson extrait correctement le manifeste HTTPS valide`() {
        val raw = """
            {
              "versionCode": 3,
              "versionName": "0.3.0",
              "apkUrl": "https:\/\/kedem-virid.vercel.app\/downloads\/kedem-android.apk",
              "notes": "Widget Glance et corrections"
            }
        """.trimIndent()

        val parsed = AppUpdater.parseVersionJson(raw)
        assertNotNull(parsed)
        assertEquals(3, parsed?.versionCode)
        assertEquals("0.3.0", parsed?.versionName)
        assertEquals("https://kedem-virid.vercel.app/downloads/kedem-android.apk", parsed?.apkUrl)
        assertEquals("Widget Glance et corrections", parsed?.notes)
    }

    @Test
    fun `parseVersionJson rejette une URL non HTTPS ou un JSON incomplet`() {
        val insecure = """
            {"versionCode": 3, "versionName": "0.3.0", "apkUrl": "http://example.com/app.apk"}
        """.trimIndent()
        assertNull(AppUpdater.parseVersionJson(insecure))
        assertNull(AppUpdater.parseVersionJson("""{"versionName":"0.3.0"}"""))
    }

    @Test
    fun `isUpdateAvailable compare strictement versionCode`() {
        val remote = AppUpdater.parseVersionJson(
            """{"versionCode": 2, "versionName": "0.2.0", "apkUrl": "https://kedem-virid.vercel.app/downloads/kedem-android.apk"}""",
        )
        assertTrue(AppUpdater.isUpdateAvailable(1, remote))
        assertFalse(AppUpdater.isUpdateAvailable(2, remote))
        assertFalse(AppUpdater.isUpdateAvailable(3, remote))
        assertFalse(AppUpdater.isUpdateAvailable(1, null))
    }
}
