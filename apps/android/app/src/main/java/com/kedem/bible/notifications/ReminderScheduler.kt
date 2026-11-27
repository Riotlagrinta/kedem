package com.kedem.bible.notifications

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import android.provider.Settings
import androidx.core.app.NotificationCompat
import com.kedem.bible.MainActivity
import java.util.Calendar

enum class PrayerSlot(val requestCode: Int, val hour: Int, val minute: Int, val labelFr: String, val defaultBody: String) {
    MORNING(1001, 6, 0, "Prière du matin", "« Je vous laisse la paix, je vous donne ma paix. » (Jn 14, 27)"),
    ANGELUS_NOON(1002, 12, 0, "Angélus de midi", "« Et le Verbe s’est fait chair, et il a habité parmi nous. » (Jn 1, 14)"),
    ANGELUS_EVENING(1003, 18, 0, "Angélus du soir", "Prenez un instant d’action de grâce en cette fin de journée."),
    NIGHT(1004, 21, 0, "Prière du soir", "« En paix je me couche et m’endors aussitôt. » (Ps 4, 9)"),
}

object ReminderScheduler {
    const val CHANNEL_ID = "kedem_daily_reminders"
    private const val EXTRA_TITLE = "extra_title"
    private const val EXTRA_BODY = "extra_body"
    private const val EXTRA_SLOT_ORDINAL = "extra_slot"

    fun ensureNotificationChannel(context: Context) {
        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val channel = NotificationChannel(
            CHANNEL_ID,
            "Versets & Prières Kédem",
            NotificationManager.IMPORTANCE_DEFAULT,
        ).apply {
            description = "Rappels quotidiens de prière et versets bibliques hors-ligne"
        }
        manager.createNotificationChannel(channel)
    }

    fun scheduleSlot(context: Context, slot: PrayerSlot) {
        ensureNotificationChannel(context)
        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

        val intent = Intent(context, ReminderReceiver::class.java).apply {
            putExtra(EXTRA_TITLE, "Kédem — ${slot.labelFr}")
            putExtra(EXTRA_BODY, slot.defaultBody)
            putExtra(EXTRA_SLOT_ORDINAL, slot.ordinal)
        }

        val pendingIntent = PendingIntent.getBroadcast(
            context,
            slot.requestCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )

        val triggerAt = Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, slot.hour)
            set(Calendar.MINUTE, slot.minute)
            set(Calendar.SECOND, 0)
            if (timeInMillis <= System.currentTimeMillis()) {
                add(Calendar.DAY_OF_YEAR, 1)
            }
        }.timeInMillis

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !alarmManager.canScheduleExactAlarms()) {
            alarmManager.setWindow(AlarmManager.RTC_WAKEUP, triggerAt, 15 * 60 * 1000L, pendingIntent)
        } else {
            alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pendingIntent)
        }
    }

    fun cancelSlot(context: Context, slot: PrayerSlot) {
        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val intent = Intent(context, ReminderReceiver::class.java)
        val pendingIntent = PendingIntent.getBroadcast(
            context,
            slot.requestCode,
            intent,
            PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE,
        )
        if (pendingIntent != null) {
            alarmManager.cancel(pendingIntent)
            pendingIntent.cancel()
        }
    }

    fun scheduleDailyDefaults(context: Context) {
        scheduleSlot(context, PrayerSlot.MORNING)
        scheduleSlot(context, PrayerSlot.ANGELUS_NOON)
        scheduleSlot(context, PrayerSlot.NIGHT)
    }

    fun openBatteryOptimizationGuide(context: Context) {
        val intent = Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
    }
}

class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        ReminderScheduler.ensureNotificationChannel(context)
        val title = intent.getStringExtra("extra_title") ?: "Kédem — Parole du jour"
        val body = intent.getStringExtra("extra_body") ?: "Ouvrez Kédem pour méditer l’Évangile du jour."
        val slotOrdinal = intent.getIntExtra("extra_slot", 0)
        val slot = PrayerSlot.entries.getOrElse(slotOrdinal) { PrayerSlot.MORNING }

        val openAppIntent = Intent(context, MainActivity::class.java)
        val contentIntent = PendingIntent.getActivity(
            context,
            slot.requestCode,
            openAppIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )

        val notification = NotificationCompat.Builder(context, ReminderScheduler.CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_menu_compass)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setContentIntent(contentIntent)
            .setAutoCancel(true)
            .build()

        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        manager.notify(2000 + slot.requestCode, notification)

        ReminderScheduler.scheduleSlot(context, slot)
    }
}
