// Android counterpart of the iOS prayer Live Activity: an ongoing notification whose chronometer counts
// down to the next prayer (Notification.Builder#setChronometerCountDown), promoted to a status-bar
// "Live Update" chip on Android 16+. expo-notifications cannot set a chronometer, hence this small
// Expo inline module (watched directory: native-modules/, see app.json experiments.inlineModules).
//
// - show / hide: start or stop the countdown now (the Prayer screen toggle).
// - schedule / clearSchedule: AlarmManager alarms that post the countdown ~30 min before each prayer,
//   even when the app is closed (PrayerCountdownReceiver is added to the manifest by
//   plugins/with-prayer-countdown.js). Alarms are rebuilt by the app on launch / foreground / settings
//   change and by the periodic background refresh; they do not survive a reboot until then.
//
// Framework APIs only (no androidx), every newer API is version-gated or called reflectively.
package io.noorquran.app.countdown

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONArray

private const val CHANNEL_ID = "prayer-countdown"
private const val NOTIFICATION_ID = 7860
private const val PREFS = "noor.prayer.countdown"
private const val PREF_COUNT = "alarms"
private const val ACTION = "io.noorquran.app.PRAYER_COUNTDOWN"
/** the countdown stays this long after the prayer time ("It's time for Asr"), then removes itself */
private const val LINGER_MS = 10 * 60 * 1000L

internal object PrayerCountdown {
  fun ensureChannel(ctx: Context, name: String) {
    if (Build.VERSION.SDK_INT < 26) return
    val nm = ctx.getSystemService(NotificationManager::class.java) ?: return
    val channel = NotificationChannel(CHANNEL_ID, name, NotificationManager.IMPORTANCE_LOW)
    channel.setShowBadge(false)
    channel.enableVibration(false)
    channel.setSound(null, null)
    channel.lockscreenVisibility = Notification.VISIBILITY_PUBLIC
    nm.createNotificationChannel(channel)
  }

  private fun smallIcon(ctx: Context): Int {
    val id = ctx.resources.getIdentifier("notification_icon", "drawable", ctx.packageName)
    return if (id != 0) id else ctx.applicationInfo.icon
  }

  private fun openIntent(ctx: Context, url: String): PendingIntent {
    val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url)).setPackage(ctx.packageName).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    return PendingIntent.getActivity(ctx, NOTIFICATION_ID, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
  }

  fun show(ctx: Context, at: Long, title: String, body: String, chip: String, url: String, channelName: String) {
    val now = System.currentTimeMillis()
    if (at + LINGER_MS <= now) return
    ensureChannel(ctx, channelName)
    val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    @Suppress("DEPRECATION")
    val b = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(ctx, CHANNEL_ID) else Notification.Builder(ctx)
    b.setSmallIcon(smallIcon(ctx))
      .setContentTitle(title)
      .setContentText(body)
      .setStyle(Notification.BigTextStyle().bigText(body))
      .setColor(0xFF0C6149.toInt())
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setShowWhen(true)
      .setWhen(at)
      .setUsesChronometer(true)
      .setCategory(Notification.CATEGORY_REMINDER)
      .setVisibility(Notification.VISIBILITY_PUBLIC)
      .setContentIntent(openIntent(ctx, url))
    if (Build.VERSION.SDK_INT >= 24) b.setChronometerCountDown(true)
    if (Build.VERSION.SDK_INT >= 26) b.setTimeoutAfter(at + LINGER_MS - now)
    if (Build.VERSION.SDK_INT >= 36) {
      // Android 16 Live Updates: status-bar chip + always-expanded on the lock screen
      runCatching { b.javaClass.getMethod("setRequestPromotedOngoing", Boolean::class.javaPrimitiveType).invoke(b, true) }
      runCatching { b.javaClass.getMethod("setShortCriticalText", String::class.java).invoke(b, chip) }
    }
    nm.notify(NOTIFICATION_ID, b.build())
  }

  fun hide(ctx: Context) {
    (ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).cancel(NOTIFICATION_ID)
  }

  private fun alarmIntent(ctx: Context, index: Int, extras: Intent?): PendingIntent? {
    val intent = Intent(ctx, PrayerCountdownReceiver::class.java).setAction(ACTION)
    if (extras != null) intent.putExtras(extras)
    val flags = PendingIntent.FLAG_IMMUTABLE or (if (extras != null) PendingIntent.FLAG_UPDATE_CURRENT else PendingIntent.FLAG_NO_CREATE)
    return PendingIntent.getBroadcast(ctx, 9000 + index, intent, flags)
  }

  fun clearSchedule(ctx: Context) {
    val prefs = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val count = prefs.getInt(PREF_COUNT, 0)
    for (i in 0 until maxOf(count, 16)) {
      alarmIntent(ctx, i, null)?.let {
        am.cancel(it)
        it.cancel()
      }
    }
    prefs.edit().putInt(PREF_COUNT, 0).apply()
  }

  /** items: [{ fireAt, at, title, body, chip }] (JSON), url: deep link opened by a tap */
  fun schedule(ctx: Context, json: String, url: String, channelName: String): Int {
    clearSchedule(ctx)
    val items = JSONArray(json)
    val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()
    val now = System.currentTimeMillis()
    var n = 0
    for (i in 0 until minOf(items.length(), 16)) {
      val o = items.getJSONObject(i)
      val fireAt = o.getLong("fireAt")
      if (fireAt <= now) continue
      val extras = Intent()
        .putExtra("at", o.getLong("at"))
        .putExtra("title", o.getString("title"))
        .putExtra("body", o.getString("body"))
        .putExtra("chip", o.optString("chip", o.getString("title")))
        .putExtra("url", url)
        .putExtra("channel", channelName)
      val pi = alarmIntent(ctx, n, extras) ?: continue
      if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, fireAt, pi)
      else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, fireAt, pi)
      n++
    }
    ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putInt(PREF_COUNT, n).apply()
    return n
  }
}

/** Posts the countdown when a scheduled alarm fires (app process may be cold — no JS involved). */
class PrayerCountdownReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != ACTION) return
    val at = intent.getLongExtra("at", 0L)
    if (at <= 0L) return
    PrayerCountdown.show(
      context,
      at,
      intent.getStringExtra("title") ?: return,
      intent.getStringExtra("body") ?: "",
      intent.getStringExtra("chip") ?: "",
      intent.getStringExtra("url") ?: "noorquran://prayer",
      intent.getStringExtra("channel") ?: "Prayer countdown",
    )
  }
}

class PrayerCountdownModule : Module() {
  private val ctx: Context
    get() = appContext.reactContext?.applicationContext ?: throw IllegalStateException("No Android context")

  override fun definition() = ModuleDefinition {
    Name("PrayerCountdownModule")

    Function("show") { at: Double, title: String, body: String, chip: String, url: String, channelName: String ->
      PrayerCountdown.show(ctx, at.toLong(), title, body, chip, url, channelName)
    }

    Function("hide") {
      PrayerCountdown.hide(ctx)
    }

    Function("schedule") { json: String, url: String, channelName: String ->
      PrayerCountdown.schedule(ctx, json, url, channelName)
    }

    Function("clearSchedule") {
      PrayerCountdown.clearSchedule(ctx)
    }
  }
}
