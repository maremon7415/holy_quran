import AppIntents

/// Noor Quran's Siri / Shortcuts / Spotlight phrases. Phrases are compiled into the app; every phrase
/// must contain \(.applicationName); at most 10 App Shortcuts per app.
struct AppShortcuts: AppShortcutsProvider {
  static var appShortcuts: [AppShortcut] {
    AppShortcut(
      intent: NextPrayerIntent(),
      phrases: [
        "Next prayer time in \(.applicationName)",
        "When is the next prayer in \(.applicationName)",
        "Prayer time with \(.applicationName)",
      ],
      shortTitle: "Next Prayer",
      systemImageName: "moon.stars"
    )
    AppShortcut(
      intent: ContinueReadingIntent(),
      phrases: [
        "Continue reading in \(.applicationName)",
        "Continue reading the Quran in \(.applicationName)",
        "Resume \(.applicationName)",
      ],
      shortTitle: "Continue Reading",
      systemImageName: "book"
    )
    AppShortcut(
      intent: PlaySurahIntent(),
      phrases: [
        "Play a surah in \(.applicationName)",
        "Play \(\.$surah) in \(.applicationName)",
        "Recite \(\.$surah) with \(.applicationName)",
        "Play Surah \(\.$surah) in \(.applicationName)",
      ],
      shortTitle: "Play Surah",
      systemImageName: "play.circle"
    )
    AppShortcut(
      intent: OpenQiblaIntent(),
      phrases: [
        "Open Qibla in \(.applicationName)",
        "Find the Qibla with \(.applicationName)",
        "Show the Qibla in \(.applicationName)",
      ],
      shortTitle: "Qibla",
      systemImageName: "location.north.circle"
    )
    AppShortcut(
      intent: OpenTasbihIntent(),
      phrases: [
        "Open Tasbih in \(.applicationName)",
        "Start dhikr in \(.applicationName)",
      ],
      shortTitle: "Tasbih",
      systemImageName: "circle.dotted"
    )
  }
}
