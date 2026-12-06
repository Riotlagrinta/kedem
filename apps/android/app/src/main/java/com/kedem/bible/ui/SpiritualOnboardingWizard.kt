package com.kedem.bible.ui

import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.WbSunny
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import com.kedem.bible.domain.AgeRange
import com.kedem.bible.domain.ChristianTradition
import com.kedem.bible.domain.EmotionalCheckIn
import com.kedem.bible.domain.FaithVision
import com.kedem.bible.domain.GodRelation
import com.kedem.bible.domain.OPENING_PRAYER_FR
import com.kedem.bible.domain.SpiritualGoal
import com.kedem.bible.domain.SpiritualProfile
import com.kedem.bible.domain.SpiritualThemeOption
import com.kedem.bible.notifications.PrayerSlot
import com.kedem.bible.notifications.ReminderScheduler

private const val TOTAL_WIZARD_STEPS = 8

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SpiritualOnboardingWizard(
    initialProfile: SpiritualProfile,
    onComplete: (SpiritualProfile) -> Unit,
    onSkip: () -> Unit,
) {
    val context = LocalContext.current
    var step by remember { mutableIntStateOf(1) }
    var userName by remember { mutableStateOf(initialProfile.userName) }
    var ageRange by remember { mutableStateOf(initialProfile.ageRange) }
    var goals by remember { mutableStateOf(initialProfile.goals) }
    var godRelations by remember { mutableStateOf(initialProfile.godRelations) }
    var tradition by remember { mutableStateOf(initialProfile.tradition) }
    var faithVisions by remember { mutableStateOf(initialProfile.faithVisions) }
    var themes by remember { mutableStateOf(initialProfile.selectedThemes) }
    var themesTouched by remember { mutableStateOf(false) }
    var verseFrequency by remember { mutableIntStateOf(initialProfile.verseFrequency) }
    var notifMessage by remember { mutableStateOf("") }

    val permissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission(),
    ) { granted ->
        if (granted) {
            listOf(PrayerSlot.MORNING, PrayerSlot.ANGELUS_NOON, PrayerSlot.NIGHT)
                .forEach { ReminderScheduler.scheduleSlot(context, it) }
            notifMessage = "Rappels activés hors-ligne sur votre appareil."
        } else {
            notifMessage = "Autorisation refusée (modifiable plus tard dans Rappels)."
        }
    }

    fun goNext(fromStep: Int) {
        if (fromStep == 6 && !themesTouched) {
            themes = EmotionalCheckIn.computeRecommendedThemes(goals, godRelations, faithVisions).toSet()
        }
        step = fromStep + 1
    }

    AlertDialog(
        onDismissRequest = onSkip,
        title = {
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = if (step <= TOTAL_WIZARD_STEPS) "Carte $step / $TOTAL_WIZARD_STEPS" else "Sanctuaire prêt",
                        style = MaterialTheme.typography.labelLarge,
                        color = MaterialTheme.colorScheme.primary,
                    )
                    OutlinedButton(onClick = onSkip) { Text("Passer") }
                }
                LinearProgressIndicator(
                    progress = { (step.coerceAtMost(TOTAL_WIZARD_STEPS).toFloat() / TOTAL_WIZARD_STEPS) },
                    modifier = Modifier.fillMaxWidth(),
                )
            }
        },
        text = {
            Column(
                modifier = Modifier
                    .heightIn(max = 420.dp)
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                when (step) {
                    1 -> {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Icon(Icons.Filled.WbSunny, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                            Text("Bienvenue dans Kédem", style = MaterialTheme.typography.titleMedium)
                        }
                        Text(
                            "Un espace paisible pour ceux qui aiment Dieu.",
                            style = MaterialTheme.typography.bodySmall,
                        )
                        Card(
                            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                        ) {
                            Column(
                                modifier = Modifier.padding(12.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                Text("Petite prière d’ouverture", style = MaterialTheme.typography.labelLarge)
                                Text("« $OPENING_PRAYER_FR »", style = MaterialTheme.typography.bodyMedium)
                            }
                        }
                        Text(
                            "Toutes vos réponses restent 100 % privées sur votre téléphone.",
                            style = MaterialTheme.typography.bodySmall,
                        )
                    }

                    2 -> {
                        Text("Faisons connaissance", style = MaterialTheme.typography.titleMedium)
                        OutlinedTextField(
                            value = userName,
                            onValueChange = { userName = it.take(40) },
                            modifier = Modifier.fillMaxWidth(),
                            singleLine = true,
                            label = { Text("Votre prénom (ex : Kelvyn, Marie)") },
                        )
                        Text("Votre tranche d’âge :", style = MaterialTheme.typography.labelLarge)
                        FlowRow(
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            verticalArrangement = Arrangement.spacedBy(4.dp),
                        ) {
                            AgeRange.entries.forEach { range ->
                                FilterChip(
                                    selected = ageRange == range,
                                    onClick = { ageRange = range },
                                    label = { Text(range.labelFr) },
                                )
                            }
                        }
                    }

                    3 -> {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text("Objectifs (${goals.size}/12)", style = MaterialTheme.typography.titleMedium)
                            OutlinedButton(
                                onClick = {
                                    goals = if (goals.size == SpiritualGoal.entries.size) {
                                        emptySet()
                                    } else {
                                        SpiritualGoal.entries.toSet()
                                    }
                                },
                            ) {
                                Text(if (goals.size == SpiritualGoal.entries.size) "Tout décocher" else "Tout cocher")
                            }
                        }
                        SpiritualGoal.entries.forEach { goal ->
                            val checked = goals.contains(goal)
                            FilterChip(
                                selected = checked,
                                onClick = {
                                    goals = if (checked) goals - goal else goals + goal
                                },
                                label = { Text(goal.labelFr) },
                                modifier = Modifier.fillMaxWidth(),
                            )
                        }
                    }

                    4 -> {
                        Text("Votre relation avec Dieu (choix multiple)", style = MaterialTheme.typography.titleMedium)
                        GodRelation.entries.forEach { rel ->
                            val checked = godRelations.contains(rel)
                            FilterChip(
                                selected = checked,
                                onClick = {
                                    godRelations = if (checked) godRelations - rel else godRelations + rel
                                },
                                label = {
                                    Column(modifier = Modifier.padding(vertical = 4.dp)) {
                                        Text(rel.labelFr, style = MaterialTheme.typography.labelLarge)
                                        Text(rel.subtitleFr, style = MaterialTheme.typography.bodySmall)
                                    }
                                },
                                modifier = Modifier.fillMaxWidth(),
                            )
                        }
                    }

                    5 -> {
                        Text("Votre tradition chrétienne", style = MaterialTheme.typography.titleMedium)
                        Text(
                            "Adapte l’ordre d’affichage entre missel liturgique et parole du jour.",
                            style = MaterialTheme.typography.bodySmall,
                        )
                        ChristianTradition.entries.forEach { item ->
                            FilterChip(
                                selected = tradition == item,
                                onClick = { tradition = item },
                                label = { Text(item.labelFr) },
                                modifier = Modifier.fillMaxWidth(),
                            )
                        }
                    }

                    6 -> {
                        Text("Une vie de foi selon vous (choix multiple)", style = MaterialTheme.typography.titleMedium)
                        FaithVision.entries.forEach { vision ->
                            val checked = faithVisions.contains(vision)
                            FilterChip(
                                selected = checked,
                                onClick = {
                                    faithVisions = if (checked) faithVisions - vision else faithVisions + vision
                                },
                                label = {
                                    Column(modifier = Modifier.padding(vertical = 4.dp)) {
                                        Text(vision.labelFr, style = MaterialTheme.typography.labelLarge)
                                        Text(vision.subtitleFr, style = MaterialTheme.typography.bodySmall)
                                    }
                                },
                                modifier = Modifier.fillMaxWidth(),
                            )
                        }
                    }

                    7 -> {
                        Text("Thèmes qui vous parlent (${themes.size}/12)", style = MaterialTheme.typography.titleMedium)
                        Text(
                            "Pré-sélectionnés d’après vos objectifs :",
                            style = MaterialTheme.typography.bodySmall,
                        )
                        FlowRow(
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            verticalArrangement = Arrangement.spacedBy(4.dp),
                        ) {
                            SpiritualThemeOption.entries.forEach { theme ->
                                val active = themes.contains(theme.id)
                                FilterChip(
                                    selected = active,
                                    onClick = {
                                        themesTouched = true
                                        themes = if (active) themes - theme.id else themes + theme.id
                                    },
                                    label = { Text(theme.labelFr) },
                                )
                            }
                        }
                    }

                    8 -> {
                        Text("Vos rappels quotidiens", style = MaterialTheme.typography.titleMedium)
                        Text("Combien de fois par jour souhaitez-vous être encouragé ? (jusqu’à 12/j)", style = MaterialTheme.typography.bodySmall)
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            OutlinedButton(onClick = { verseFrequency = maxOf(0, verseFrequency - 1) }) { Text("−") }
                            Text("$verseFrequency / jour", style = MaterialTheme.typography.titleMedium)
                            OutlinedButton(onClick = { verseFrequency = minOf(12, verseFrequency + 1) }) { Text("+") }
                        }
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            listOf(3 to "3/j", 8 to "Toutes les 2h (8/j)", 12 to "12/j").forEach { (freq, label) ->
                                FilterChip(
                                    selected = verseFrequency == freq,
                                    onClick = { verseFrequency = freq },
                                    label = { Text(label) },
                                )
                            }
                        }
                        OutlinedButton(
                            onClick = {
                                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                                    ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
                                ) {
                                    permissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                                } else {
                                    listOf(PrayerSlot.MORNING, PrayerSlot.ANGELUS_NOON, PrayerSlot.NIGHT)
                                        .forEach { ReminderScheduler.scheduleSlot(context, it) }
                                    notifMessage = "Rappels quotidiens activés hors-ligne."
                                }
                            },
                        ) {
                            Icon(Icons.Filled.Notifications, contentDescription = null)
                            Text("Activer les notifications", modifier = Modifier.padding(start = 6.dp))
                        }
                        if (notifMessage.isNotBlank()) {
                            Text(notifMessage, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary)
                        }
                    }

                    else -> {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Icon(Icons.Filled.Favorite, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                            Text(
                                if (userName.isNotBlank()) "Tout est prêt, ${userName.trim()} !" else "Votre espace est prêt !",
                                style = MaterialTheme.typography.titleMedium,
                            )
                        }
                        Text("Tradition : ${tradition.labelFr}", style = MaterialTheme.typography.bodyMedium)
                        Text("Objectifs cochés : ${goals.size}/12", style = MaterialTheme.typography.bodyMedium)
                        Text("Thèmes actifs : ${themes.size}", style = MaterialTheme.typography.bodyMedium)
                        Text("Rappels : $verseFrequency / jour", style = MaterialTheme.typography.bodyMedium)
                    }
                }
            }
        },
        confirmButton = {
            when {
                step == 1 -> Button(onClick = { goNext(1) }) { Text("Amen, commencer") }
                step <= TOTAL_WIZARD_STEPS -> Button(onClick = { goNext(step) }) {
                    Text(if (step == TOTAL_WIZARD_STEPS) "Terminer" else "Continuer")
                }
                else -> Button(
                    onClick = {
                        onComplete(
                            SpiritualProfile(
                                onboardingCompleted = true,
                                userName = userName.trim(),
                                ageRange = ageRange,
                                goals = goals,
                                godRelations = godRelations,
                                tradition = tradition,
                                faithVisions = faithVisions,
                                selectedThemes = themes.ifEmpty { setOf("paix", "foi", "priere") },
                                verseFrequency = verseFrequency,
                            ),
                        )
                    },
                ) { Text("Entrer dans Kédem") }
            }
        },
        dismissButton = {
            if (step > 1) {
                OutlinedButton(onClick = { step = maxOf(1, step - 1) }) { Text("Retour") }
            }
        },
    )
}
