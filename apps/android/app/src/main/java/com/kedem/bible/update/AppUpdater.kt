package com.kedem.bible.update

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL

data class RemoteAppVersion(
    val versionCode: Int,
    val versionName: String,
    val apkUrl: String,
    val notes: String,
)

sealed interface UpdateUiState {
    data object Idle : UpdateUiState
    data object Checking : UpdateUiState
    data object UpToDate : UpdateUiState
    data class Available(val remote: RemoteAppVersion) : UpdateUiState
    data class Downloading(val percent: Int) : UpdateUiState
    data class NeedsPermission(val remote: RemoteAppVersion) : UpdateUiState
    data class Error(val message: String) : UpdateUiState
}

/**
 * Gestionnaire de mise à jour In-App (Option A) : vérifie /api/app-version,
 * télécharge l'APK signé via HTTPS et déclenche l'installeur Android via FileProvider.
 */
object AppUpdater {
    const val DEFAULT_MANIFEST_URL = "https://kedem-virid.vercel.app/api/app-version"

    private val INT_FIELD_REGEX = { key: String ->
        Regex(""""${Regex.escape(key)}"\s*:\s*(\d+)""")
    }
    private val STRING_FIELD_REGEX = { key: String ->
        Regex(""""${Regex.escape(key)}"\s*:\s*"((?:\\.|[^"\\])*)"""")
    }

    internal fun parseVersionJson(jsonText: String): RemoteAppVersion? {
        val codeMatch = INT_FIELD_REGEX("versionCode").find(jsonText) ?: return null
        val nameMatch = STRING_FIELD_REGEX("versionName").find(jsonText) ?: return null
        val urlMatch = STRING_FIELD_REGEX("apkUrl").find(jsonText) ?: return null
        val notesMatch = STRING_FIELD_REGEX("notes").find(jsonText)

        val versionCode = codeMatch.groupValues[1].toIntOrNull() ?: return null
        val versionName = unescapeJson(nameMatch.groupValues[1]).trim()
        val apkUrl = unescapeJson(urlMatch.groupValues[1]).trim()
        val notes = notesMatch?.groupValues?.getOrNull(1)?.let(::unescapeJson)?.trim().orEmpty()

        if (versionCode <= 0 || versionName.isEmpty() || !apkUrl.startsWith("https://")) {
            return null
        }
        return RemoteAppVersion(
            versionCode = versionCode,
            versionName = versionName,
            apkUrl = apkUrl,
            notes = notes,
        )
    }

    internal fun isUpdateAvailable(currentVersionCode: Int, remote: RemoteAppVersion?): Boolean {
        return remote != null && remote.versionCode > currentVersionCode
    }

    private fun unescapeJson(raw: String): String {
        return raw
            .replace("\\/", "/")
            .replace("\\\"", "\"")
            .replace("\\\\", "\\")
            .replace("\\n", "\n")
    }

    suspend fun fetchRemoteVersion(manifestUrl: String = DEFAULT_MANIFEST_URL): RemoteAppVersion? =
        withContext(Dispatchers.IO) {
            var connection: HttpURLConnection? = null
            try {
                connection = (URL(manifestUrl).openConnection() as HttpURLConnection).apply {
                    requestMethod = "GET"
                    connectTimeout = 4_500
                    readTimeout = 4_500
                    setRequestProperty("Accept", "application/json")
                }
                if (connection.responseCode !in 200..299) {
                    return@withContext null
                }
                val body = connection.inputStream.bufferedReader().use { it.readText() }
                parseVersionJson(body)
            } catch (_: Exception) {
                null
            } finally {
                connection?.disconnect()
            }
        }

    fun canInstallPackages(context: Context): Boolean {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.O ||
            context.packageManager.canRequestPackageInstalls()
    }

    fun openInstallPermissionSettings(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val intent = Intent(
                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:${context.packageName}"),
            ).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
        }
    }

    suspend fun downloadAndLaunchInstaller(
        context: Context,
        remote: RemoteAppVersion,
        onProgress: (Int) -> Unit,
    ): Result<Unit> = withContext(Dispatchers.IO) {
        if (!remote.apkUrl.startsWith("https://")) {
            return@withContext Result.failure(IllegalArgumentException("URL APK non sécurisée."))
        }
        if (!canInstallPackages(context)) {
            return@withContext Result.failure(SecurityException("Permission d'installation requise."))
        }

        val updatesDir = File(context.cacheDir, "updates").apply { mkdirs() }
        val apkFile = File(updatesDir, "kedem-update.apk")
        if (apkFile.exists()) {
            apkFile.delete()
        }

        var connection: HttpURLConnection? = null
        try {
            connection = (URL(remote.apkUrl).openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                instanceFollowRedirects = true
                connectTimeout = 8_000
                readTimeout = 20_000
            }
            if (connection.responseCode !in 200..299) {
                return@withContext Result.failure(
                    IllegalStateException("Téléchargement impossible (HTTP ${connection.responseCode})."),
                )
            }

            val totalBytes = connection.contentLengthLong
            var downloadedBytes = 0L
            var lastPercent = -1

            connection.inputStream.use { input ->
                FileOutputStream(apkFile).use { output ->
                    val buffer = ByteArray(8192)
                    while (true) {
                        val read = input.read(buffer)
                        if (read <= 0) break
                        output.write(buffer, 0, read)
                        downloadedBytes += read
                        if (totalBytes > 0) {
                            val percent = ((downloadedBytes * 100L) / totalBytes).toInt().coerceIn(0, 100)
                            if (percent != lastPercent) {
                                lastPercent = percent
                                withContext(Dispatchers.Main) { onProgress(percent) }
                            }
                        }
                    }
                    output.flush()
                }
            }

            if (apkFile.length() < 1024 || !hasZipMagicHeader(apkFile)) {
                apkFile.delete()
                return@withContext Result.failure(IllegalStateException("Fichier APK invalide ou incomplet."))
            }

            val apkUri = FileProvider.getUriForFile(
                context,
                "${context.packageName}.fileprovider",
                apkFile,
            )

            withContext(Dispatchers.Main) {
                val installIntent = Intent(Intent.ACTION_VIEW).apply {
                    setDataAndType(apkUri, "application/vnd.android.package-archive")
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }
                context.startActivity(installIntent)
            }
            Result.success(Unit)
        } catch (e: Exception) {
            apkFile.delete()
            Result.failure(e)
        } finally {
            connection?.disconnect()
        }
    }

    private fun hasZipMagicHeader(file: File): Boolean {
        val header = ByteArray(2)
        file.inputStream().use { stream ->
            if (stream.read(header) < 2) return false
        }
        return header[0] == 0x50.toByte() && header[1] == 0x4B.toByte()
    }
}
