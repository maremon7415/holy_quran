import AppIntents
import Foundation
internal import ExpoAppIntents

// Noor Quran App Intents. The app publishes two catalogs from JavaScript
// (src/features/native/app-intents.ts):
//   "surah"  — the 114 surahs with English / Arabic / Bangla names as synonyms (Play Surah)
//   "prayer" — the next ~3 days of prayer times, already localised, with metadata { at, time, city, lang }
// Navigation intents open the app and hand off to JavaScript through AppIntentDispatcher; the
// "Next prayer" intent answers on its own, without opening the app.

// MARK: - Next prayer (spoken answer)

struct NextPrayerIntent: AppIntent {
  static let title: LocalizedStringResource = "Next Prayer Time"
  static let description = IntentDescription("Says which prayer is next and how long until it starts.")
  static let openAppWhenRun: Bool = false

  func perform() async throws -> some IntentResult & ProvidesDialog {
    let records = (try? await AppIntentEntityStore.shared.entities(ofKind: "prayer")) ?? []
    let nowMs = Date().timeIntervalSince1970 * 1000
    let upcoming = records
      .compactMap { record -> (AppIntentEntityRecord, Double)? in
        guard let raw = record.metadata["at"], let at = Double(raw), at > nowMs else { return nil }
        return (record, at)
      }
      .sorted { $0.1 < $1.1 }

    guard let (record, at) = upcoming.first else {
      return .result(dialog: "Open Noor Quran once and set your location, then I can tell you the next prayer time.")
    }
    let lang = record.metadata["lang"] ?? "en"
    let time = record.metadata["time"] ?? ""
    let minutes = max(1, Int(((at - nowMs) / 60_000).rounded(.up)))
    let answer = NoorSpeech.nextPrayer(name: record.title, time: time, minutes: minutes, lang: lang)
    return .result(dialog: "\(answer)")
  }
}

enum NoorSpeech {
  static func digits(_ s: String, _ lang: String) -> String {
    let table: [Character]
    switch lang {
    case "bn": table = Array("০১২৩৪৫৬৭৮৯")
    case "ar": table = Array("٠١٢٣٤٥٦٧٨٩")
    default: return s
    }
    return String(s.map { ch in
      if let d = ch.wholeNumberValue, ch.isASCII { return table[d] }
      return ch
    })
  }

  static func duration(_ minutes: Int, _ lang: String) -> String {
    let h = minutes / 60
    let m = minutes % 60
    switch lang {
    case "bn":
      let parts = [h > 0 ? "\(h) ঘণ্টা" : nil, m > 0 ? "\(m) মিনিট" : nil].compactMap { $0 }
      return digits(parts.joined(separator: " "), lang)
    case "ar":
      let hours = h == 0 ? nil : (h == 1 ? "ساعة" : (h == 2 ? "ساعتين" : "\(h) ساعات"))
      let mins = m == 0 ? nil : (m == 1 ? "دقيقة" : (m == 2 ? "دقيقتين" : (m <= 10 ? "\(m) دقائق" : "\(m) دقيقة")))
      return digits([hours, mins].compactMap { $0 }.joined(separator: " و"), lang)
    default:
      let hours = h == 0 ? nil : (h == 1 ? "1 hour" : "\(h) hours")
      let mins = m == 0 ? nil : (m == 1 ? "1 minute" : "\(m) minutes")
      return [hours, mins].compactMap { $0 }.joined(separator: " and ")
    }
  }

  static func nextPrayer(name: String, time: String, minutes: Int, lang: String) -> String {
    let left = duration(minutes, lang)
    switch lang {
    case "bn": return "পরবর্তী নামাজ \(name), \(time)-এ — আর \(left) বাকি।"
    case "ar": return "الصلاة القادمة \(name) الساعة \(time)، بعد \(left)."
    default: return "The next prayer is \(name) at \(time), in \(left)."
    }
  }
}

// MARK: - Open the app somewhere

struct OpenQiblaIntent: AppIntent {
  static let title: LocalizedStringResource = "Open Qibla"
  static let description = IntentDescription("Opens the Qibla compass.")
  static let openAppWhenRun: Bool = true

  @MainActor
  func perform() async throws -> some IntentResult {
    await AppIntentDispatcher.shared.dispatch(name: "openQibla", params: [:])
    return .result()
  }
}

struct OpenTasbihIntent: AppIntent {
  static let title: LocalizedStringResource = "Open Tasbih"
  static let description = IntentDescription("Opens the tasbih counter.")
  static let openAppWhenRun: Bool = true

  @MainActor
  func perform() async throws -> some IntentResult {
    await AppIntentDispatcher.shared.dispatch(name: "openTasbih", params: [:])
    return .result()
  }
}

struct ContinueReadingIntent: AppIntent {
  static let title: LocalizedStringResource = "Continue Reading"
  static let description = IntentDescription("Opens the Quran where you last stopped reading.")
  static let openAppWhenRun: Bool = true

  @MainActor
  func perform() async throws -> some IntentResult {
    await AppIntentDispatcher.shared.dispatch(name: "continueReading", params: [:])
    return .result()
  }
}

// MARK: - Play a surah

private func normalizeSurahText(_ value: String) -> String {
  return value
    .folding(options: [.caseInsensitive, .diacriticInsensitive, .widthInsensitive], locale: .current)
    .replacingOccurrences(of: "-", with: " ")
    .replacingOccurrences(of: "’", with: "")
    .replacingOccurrences(of: "'", with: "")
    .trimmingCharacters(in: .whitespacesAndNewlines)
}

struct SurahEntity: AppEntity {
  static let typeDisplayRepresentation: TypeDisplayRepresentation = "Surah"
  static let defaultQuery = SurahQuery()

  var id: String
  @Property(title: "Name")
  var name: String
  var subtitle: String?
  var synonyms: [String]

  var displayRepresentation: DisplayRepresentation {
    let sub: LocalizedStringResource? = subtitle.map { LocalizedStringResource(stringLiteral: $0) }
    if #available(iOS 17.0, *) {
      return DisplayRepresentation(title: "\(name)", subtitle: sub, synonyms: synonyms.map { LocalizedStringResource(stringLiteral: $0) })
    }
    return DisplayRepresentation(title: "\(name)", subtitle: sub)
  }

  init(record: AppIntentEntityRecord) {
    self.id = record.id
    self.subtitle = record.subtitle
    self.synonyms = record.synonyms
    self.name = record.title
  }

  func matches(_ searchText: String) -> Bool {
    let q = normalizeSurahText(searchText)
    guard !q.isEmpty else { return false }
    if q == id { return true }
    let stripped = q.hasPrefix("surah ") ? String(q.dropFirst(6)) : q
    return ([name] + synonyms).map(normalizeSurahText).contains { term in
      term == q || term == stripped || (stripped.count >= 4 && (term.contains(stripped) || stripped.contains(term)))
    }
  }
}

struct SurahQuery: EntityStringQuery {
  func entities(for identifiers: [String]) async throws -> [SurahEntity] {
    return try await AppIntentEntityStore.shared.entities(ofKind: "surah", matching: identifiers)
      .map(SurahEntity.init(record:))
  }

  func suggestedEntities() async throws -> [SurahEntity] {
    return try await AppIntentEntityStore.shared.entities(ofKind: "surah")
      .map(SurahEntity.init(record:))
  }

  func entities(matching string: String) async throws -> [SurahEntity] {
    return try await suggestedEntities().filter { $0.matches(string) }
  }
}

struct PlaySurahIntent: AppIntent {
  static let title: LocalizedStringResource = "Play Surah"
  static let description = IntentDescription("Plays a surah with your chosen reciter.")
  static let openAppWhenRun: Bool = true

  @Parameter(title: "Surah", requestValueDialog: "Which surah would you like to hear?")
  var surah: SurahEntity

  static var parameterSummary: some ParameterSummary {
    Summary("Play \(\.$surah)")
  }

  @MainActor
  func perform() async throws -> some IntentResult & ProvidesDialog {
    await AppIntentDispatcher.shared.dispatch(
      name: "playSurah",
      params: ["surah": .string(surah.id), "name": .string(surah.name)]
    )
    return .result(dialog: "Playing \(surah.name).")
  }
}
