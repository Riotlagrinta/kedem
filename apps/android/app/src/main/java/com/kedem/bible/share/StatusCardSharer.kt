package com.kedem.bible.share

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Shader
import android.graphics.Typeface
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import androidx.core.content.FileProvider
import java.io.File
import java.io.FileOutputStream

object StatusCardSharer {
    fun shareStatusCard(context: Context, verseText: String, referenceLabel: String) {
        val width = 1080
        val height = 1350
        val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)

        // Dégradé Soleil d'Orient / Lapis nocturne
        val bgPaint = Paint().apply {
            shader = LinearGradient(
                0f,
                0f,
                width.toFloat(),
                height.toFloat(),
                intArrayOf(
                    Color.rgb(18, 28, 52),
                    Color.rgb(28, 43, 82),
                    Color.rgb(14, 21, 38),
                ),
                floatArrayOf(0f, 0.55f, 1f),
                Shader.TileMode.CLAMP,
            )
        }
        canvas.drawRect(0f, 0f, width.toFloat(), height.toFloat(), bgPaint)

        // Halo doré discret
        val glowPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.argb(38, 232, 190, 90)
        }
        canvas.drawCircle(width * 0.82f, height * 0.16f, 240f, glowPaint)

        // Bordure dorée intérieure
        val borderPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            strokeWidth = 3f
            color = Color.argb(120, 232, 190, 90)
        }
        canvas.drawRoundRect(54f, 54f, width - 54f, height - 54f, 36f, 36f, borderPaint)

        // Marque Kédem en haut
        val brandPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.rgb(232, 190, 90)
            textSize = 40f
            typeface = Typeface.create(Typeface.SERIF, Typeface.BOLD)
            textAlign = Paint.Align.CENTER
        }
        canvas.drawText("ק  KÉDEM • PAROLE DU JOUR", width / 2f, 160f, brandPaint)

        // Verset centré
        val cleanText = verseText.trim().removePrefix("«").removeSuffix("»").trim()
        val fontSize = when {
            cleanText.length > 260 -> 40f
            cleanText.length > 160 -> 46f
            else -> 54f
        }
        val bodyPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.rgb(248, 244, 232)
            textSize = fontSize
            typeface = Typeface.create(Typeface.SERIF, Typeface.NORMAL)
        }
        val textWidth = width - 192
        val staticLayout = StaticLayout.Builder
            .obtain("« $cleanText »", 0, cleanText.length + 4, bodyPaint, textWidth)
            .setAlignment(Layout.Alignment.ALIGN_CENTER)
            .setLineSpacing(14f, 1.15f)
            .build()

        val textTop = ((height - staticLayout.height) / 2f) - 20f
        canvas.save()
        canvas.translate(96f, maxOf(240f, textTop))
        staticLayout.draw(canvas)
        canvas.restore()

        // Référence biblique en bas
        val refPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.rgb(232, 190, 90)
            textSize = 42f
            typeface = Typeface.create(Typeface.SERIF, Typeface.BOLD_ITALIC)
            textAlign = Paint.Align.CENTER
        }
        canvas.drawText("— $referenceLabel", width / 2f, height - 180f, refPaint)

        val footerPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.argb(180, 220, 230, 245)
            textSize = 28f
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.NORMAL)
            textAlign = Paint.Align.CENTER
        }
        canvas.drawText("Kédem • Bible & Prière", width / 2f, height - 115f, footerPaint)

        val dir = File(context.cacheDir, "status_cards").apply { mkdirs() }
        dir.listFiles()?.forEach { old ->
            if (System.currentTimeMillis() - old.lastModified() > 3600_000L) {
                old.delete()
            }
        }
        val outFile = File(dir, "kedem_status_${System.currentTimeMillis()}.png")
        FileOutputStream(outFile).use { stream ->
            bitmap.compress(Bitmap.CompressFormat.PNG, 96, stream)
        }
        bitmap.recycle()

        val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", outFile)
        val shareIntent = Intent(Intent.ACTION_SEND).apply {
            type = "image/png"
            putExtra(Intent.EXTRA_STREAM, uri)
            putExtra(Intent.EXTRA_TEXT, "« $cleanText » — $referenceLabel (Kédem)")
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        context.startActivity(Intent.createChooser(shareIntent, "Publier en statut — Kédem"))
    }
}
