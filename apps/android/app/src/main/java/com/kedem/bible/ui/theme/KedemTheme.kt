package com.kedem.bible.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

enum class AmbianceMode {
    AUTO,
    SOLEIL,
    ETOILES
}

private val SoleilLightColors = lightColorScheme(
    primary = Color(0xFF1D3F8F),
    onPrimary = Color(0xFFFFFDF5),
    secondary = Color(0xFF8F5C10),
    onSecondary = Color(0xFFFFFDF5),
    background = Color(0xFFF9F2DA),
    onBackground = Color(0xFF221B10),
    surface = Color(0xFFFFFDF5),
    onSurface = Color(0xFF221B10),
    surfaceVariant = Color(0xFFEFE5C4),
    onSurfaceVariant = Color(0xFF635640),
    outline = Color(0x22221B10),
)

private val EtoilesDarkColors = darkColorScheme(
    primary = Color(0xFFE8BE5A),
    onPrimary = Color(0xFF091024),
    secondary = Color(0xFFA8B7D8),
    onSecondary = Color(0xFF091024),
    background = Color(0xFF091024),
    onBackground = Color(0xFFF3EFE2),
    surface = Color(0xFF101A36),
    onSurface = Color(0xFFF3EFE2),
    surfaceVariant = Color(0xFF19274E),
    onSurfaceVariant = Color(0xFFA8B7D8),
    outline = Color(0x28F3EFE2),
)

private val KedemTypography = Typography(
    displayLarge = TextStyle(
        fontFamily = FontFamily.Serif,
        fontWeight = FontWeight.Bold,
        fontSize = 26.sp,
        lineHeight = 32.sp,
    ),
    titleMedium = TextStyle(
        fontFamily = FontFamily.Serif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 18.sp,
        lineHeight = 24.sp,
    ),
    bodyLarge = TextStyle(
        fontFamily = FontFamily.Serif,
        fontWeight = FontWeight.Normal,
        fontSize = 17.sp,
        lineHeight = 27.sp,
    ),
    bodyMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 14.sp,
        lineHeight = 20.sp,
    ),
    labelMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 12.sp,
        lineHeight = 16.sp,
    ),
)

@Composable
fun KedemTheme(
    ambiance: AmbianceMode = AmbianceMode.AUTO,
    content: @Composable () -> Unit,
) {
    val useDark = when (ambiance) {
        AmbianceMode.AUTO -> isSystemInDarkTheme()
        AmbianceMode.SOLEIL -> false
        AmbianceMode.ETOILES -> true
    }

    MaterialTheme(
        colorScheme = if (useDark) EtoilesDarkColors else SoleilLightColors,
        typography = KedemTypography,
        content = content,
    )
}
