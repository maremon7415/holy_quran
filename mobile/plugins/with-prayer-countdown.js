/**
 * Registers the alarm receiver of the Android prayer countdown (native-modules/PrayerCountdownModule.kt)
 * in AndroidManifest.xml. Inline modules compile Kotlin into the app but cannot add manifest entries.
 */
const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins')

const RECEIVER = 'io.noorquran.app.countdown.PrayerCountdownReceiver'

module.exports = function withPrayerCountdown(config) {
  return withAndroidManifest(config, (cfg) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(cfg.modResults)
    app.receiver = (app.receiver ?? []).filter((r) => r.$?.['android:name'] !== RECEIVER)
    app.receiver.push({ $: { 'android:name': RECEIVER, 'android:exported': 'false' } })
    return cfg
  })
}
