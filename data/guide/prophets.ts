import { l, li } from './build'
import type { L, Prophet, Ref, StoryPart } from './types'

/** One scene. `quran` lists the ayahs shown in full; `refs` everything the scene is told from. */
const p = (id: string, en: string, bn: string, bodyEn: string, bodyBn: string, refs: Ref[], quran?: string[]): StoryPart =>
  ({ id, title: l(en, bn), body: l(bodyEn, bodyBn), refs, ...(quran ? { quran } : {}) })
const name = (en: string, bn: string, ar: string) => ({ en, bn, ar }) as L & { ar: string }

/**
 * The prophets named in the Quran, told only from Quran passages and a few authentic hadith.
 * Details known only from other traditions (ages, extra names, places) are left out on purpose.
 */
export const prophets: Prophet[] = [
  {
    slug: 'adam', n: 1, name: name('Adam', 'আদম', 'آدم'), aka: 'Adam',
    blurb: l('The first human, and the first to be forgiven.', 'প্রথম মানুষ, এবং প্রথম ক্ষমাপ্রাপ্ত।'),
    parts: [
      p('created', 'A steward on earth', 'পৃথিবীতে প্রতিনিধি', 'Allah told the angels He would place a steward on earth. They wondered why, since people would shed blood. Allah taught Adam the names of all things, and when the angels could not name them, Adam did.', 'আল্লাহ ফেরেশতাদের জানালেন, পৃথিবীতে একজন প্রতিনিধি বানাবেন। মানুষ তো রক্তপাত করবে, তাঁরা অবাক হলেন। আল্লাহ আদমকে সব কিছুর নাম শেখালেন; ফেরেশতারা বলতে না পারলে আদম বলে দিলেন।', ['q:2:30-33'], ['2:30']),
      p('iblis', 'The refusal of Iblis', 'ইবলিসের অহংকার', 'Commanded to bow, the angels bowed. Iblis refused: “I am better than him; You created me from fire and him from clay.” He was expelled, and swore to lead people astray.', 'সিজদার আদেশে ফেরেশতারা সিজদা করলেন। ইবলিস অস্বীকার করল: “আমি তার চেয়ে উত্তম; আমাকে আগুন থেকে আর তাকে মাটি থেকে সৃষ্টি করেছেন।” সে বিতাড়িত হলো এবং মানুষকে পথভ্রষ্ট করার শপথ করল।', ['q:7:11-18', 'q:38:71-85'], ['7:12']),
      p('tree', 'The tree', 'সেই গাছ', 'Adam and his wife lived in the garden, free to eat of everything but one tree. Shaytan whispered to both of them and they ate.', 'আদম ও তাঁর স্ত্রী জান্নাতে থাকতেন; একটি গাছ ছাড়া সব খাওয়ার অনুমতি ছিল। শয়তান দুজনকেই কুমন্ত্রণা দিল এবং তাঁরা খেয়ে ফেললেন।', ['q:7:19-22', 'q:20:115-121'], ['20:120']),
      p('forgiven', 'The first repentance', 'প্রথম তওবা', 'They did not make excuses. They said, “Our Lord, we have wronged ourselves”, and Allah turned to them in mercy. Then they were sent to earth, with the promise that guidance would come.', 'তাঁরা অজুহাত দেননি। বললেন, “হে আমাদের রব, আমরা নিজেদের ওপর জুলুম করেছি”, আর আল্লাহ দয়া করে তাঁদের তওবা কবুল করলেন। এরপর তাঁদের পৃথিবীতে পাঠানো হলো, হেদায়াত আসার প্রতিশ্রুতিসহ।', ['q:7:23-25', 'q:2:37-39', 'q:20:122-123'], ['7:23']),
    ],
    lessons: [li('Iblis defended himself; Adam admitted his fault. That is the difference between falling and being raised.', 'ইবলিস নিজের পক্ষে যুক্তি দিয়েছিল; আদম ভুল স্বীকার করেছিলেন। পতন ও উত্থানের পার্থক্য এখানেই।', ['q:7:12', 'q:7:23']), li('Pride in race or origin was the first sin.', 'বংশ বা উৎস নিয়ে অহংকারই ছিল প্রথম পাপ।', ['q:7:12-13'])],
    keywords: ['adam', 'hawwa', 'eve', 'iblis', 'আদম', 'হাওয়া', 'ইবলিস'],
  },
  {
    slug: 'idris', n: 2, name: name('Idris', 'ইদরিস', 'إدريس'), aka: 'often identified with Enoch',
    blurb: l('A man of truth, raised to a high place.', 'সত্যবাদী নবী, যাঁকে উচ্চ মর্যাদায় তোলা হয়েছে।'),
    parts: [p('truth', 'Truthful and patient', 'সত্যবাদী ও ধৈর্যশীল', 'The Quran says little about Idris, but what it says is an honour: he was a man of truth, a prophet, and Allah raised him to a high station. He is named among the patient.', 'ইদরিস আ. সম্পর্কে কুরআন অল্পই বলেছে, কিন্তু যা বলেছে তা সম্মানের: তিনি ছিলেন সত্যবাদী নবী, আল্লাহ তাঁকে উচ্চ মর্যাদায় উন্নীত করেছেন। ধৈর্যশীলদের মধ্যে তাঁর নাম আছে।', ['q:19:56-57', 'q:21:85-86'], ['19:56-57']),
      p('miraj', 'Met on the Ascension', 'মিরাজের সাক্ষাৎ', 'On the night of the Ascension the Prophet ﷺ met him in the fourth heaven.', 'মিরাজের রাতে রাসূল ﷺ চতুর্থ আসমানে তাঁর সাক্ষাৎ পান।', ['bukhari:3887'])],
    lessons: [li('Truthfulness and patience are enough to raise a person.', 'সত্যবাদিতা ও ধৈর্যই মানুষকে ওপরে তোলার জন্য যথেষ্ট।', ['q:19:56-57', 'q:21:85'])],
    keywords: ['idris', 'enoch', 'ইদরিস', 'ইদ্রিস'],
  },
  {
    slug: 'nuh', n: 3, name: name('Nuh', 'নূহ', 'نوح'), aka: 'Noah', people: l('His own people, who worshipped idols', 'তাঁর নিজ জাতি, যারা মূর্তিপূজা করত'),
    blurb: l('Nine hundred and fifty years of calling, and an ark.', 'সাড়ে নয়শ বছরের দাওয়াত ও একটি নৌকা।'),
    parts: [
      p('call', 'Night and day', 'রাত-দিন দাওয়াত', 'He lived among his people a thousand years less fifty, calling them by night and by day, in public and in private. They put their fingers in their ears.', 'তিনি পঞ্চাশ কম এক হাজার বছর তাঁর জাতির মধ্যে ছিলেন; রাতে-দিনে, প্রকাশ্যে-গোপনে ডেকেছেন। তারা কানে আঙুল দিত।', ['q:29:14', 'q:71:1-12', 'q:71:23'], ['71:5-7']),
      p('ark', 'The ark', 'নৌকা', 'Allah told him to build a ship. The leaders laughed as they passed. When the water gushed from the earth and poured from the sky, he took on board a pair of every kind and the few who believed.', 'আল্লাহ তাঁকে নৌকা বানাতে বললেন। নেতারা পাশ দিয়ে যেতে যেতে হাসত। যখন জমিন থেকে পানি উঠল ও আসমান থেকে ঝরল, তিনি প্রত্যেক প্রাণীর জোড়া ও অল্প কয়েকজন মুমিনকে তুললেন।', ['q:11:36-41', 'q:54:9-15'], ['11:41']),
      p('son', 'The son who would not come', 'যে ছেলে আসেনি', 'He called his son: “Come aboard with us.” The son trusted a mountain instead, and a wave came between them. When Nuh asked about him, Allah taught him that kinship does not save someone who refuses faith.', 'তিনি ছেলেকে ডাকলেন: “আমাদের সঙ্গে ওঠো।” ছেলে পাহাড়ের ওপর ভরসা করল; ঢেউ এসে দুজনকে আলাদা করে দিল। নূহ আ. তার কথা বললে আল্লাহ শেখালেন, ঈমান প্রত্যাখ্যানকারীকে আত্মীয়তা বাঁচায় না।', ['q:11:42-47'], ['11:42-43']),
      p('peace', 'Peace after the flood', 'প্লাবনের পর', 'The earth was told to swallow its water, the ship rested on al-Judi, and Nuh came down with peace and blessings.', 'জমিনকে পানি গিলে নিতে বলা হলো, নৌকা জুদী পাহাড়ে থামল এবং নূহ আ. শান্তি ও বরকতসহ নামলেন।', ['q:11:44', 'q:11:48'], ['11:44']),
    ],
    lessons: [li('Success is measured by effort, not by numbers.', 'সফলতা মাপা হয় চেষ্টায়, সংখ্যায় নয়।', ['q:11:40', 'q:71:5-9']), li('Seeking forgiveness opens rain, wealth and children.', 'ক্ষমা চাইলে বৃষ্টি, সম্পদ ও সন্তান আসে।', ['q:71:10-12'])],
    keywords: ['nuh', 'noah', 'ark', 'flood', 'নূহ', 'নৌকা', 'মহাপ্লাবন'],
  },
  {
    slug: 'hud', n: 4, name: name('Hud', 'হূদ', 'هود'), people: l('‘Ad, a powerful people of the sand dunes', 'আদ জাতি, বালুময় অঞ্চলের শক্তিশালী জাতি'),
    blurb: l('Sent to a people who asked, “Who is stronger than us?”', 'এমন জাতির কাছে প্রেরিত, যারা বলত, “আমাদের চেয়ে শক্তিশালী কে?”'),
    parts: [
      p('ad', 'The strength of ‘Ad', 'আদ জাতির শক্তি', '‘Ad built monuments on every height and struck like tyrants. Hud reminded them who had given them cattle, children, gardens and springs.', 'আদ জাতি প্রতিটি উঁচু জায়গায় স্থাপনা বানাত ও স্বৈরাচারীর মতো আঘাত করত। হূদ আ. মনে করিয়ে দিলেন, পশু, সন্তান, বাগান ও ঝরনা কে দিয়েছেন।', ['q:26:123-135', 'q:41:15'], ['26:128-130']),
      p('answer', '“You are a fool”', '“তুমি নির্বোধ”', 'They called him foolish and demanded the punishment he warned of. He answered without insult: “I trust in Allah, my Lord and yours.”', 'তারা তাঁকে নির্বোধ বলল এবং আযাব নিয়ে আসতে বলল। তিনি গালি না দিয়ে বললেন: “আমি আল্লাহর ওপর ভরসা করি, যিনি আমার ও তোমাদের রব।”', ['q:7:65-71', 'q:11:50-57'], ['11:56']),
      p('wind', 'The wind', 'ঝড়', 'They saw a cloud and thought it was rain. It was a furious wind that blew seven nights and eight days. Hud and the believers were saved.', 'তারা মেঘ দেখে ভাবল বৃষ্টি। তা ছিল প্রচণ্ড ঝড়, সাত রাত আট দিন বইল। হূদ আ. ও মুমিনরা রক্ষা পেলেন।', ['q:46:21-25', 'q:69:6-8', 'q:11:58'], ['46:24']),
    ],
    lessons: [li('Power without gratitude destroys itself.', 'কৃতজ্ঞতাহীন শক্তি নিজেকেই ধ্বংস করে।', ['q:41:15-16']), li('Answer an insult with dignity.', 'অপমানের জবাব মর্যাদার সঙ্গে দিন।', ['q:7:66-67'])],
    keywords: ['hud', 'ad', 'হূদ', 'হুদ', 'আদ জাতি'],
  },
  {
    slug: 'salih', n: 5, name: name('Salih', 'সালিহ', 'صالح'), people: l('Thamud, who carved homes in mountains', 'সামূদ জাতি, যারা পাহাড় কেটে ঘর বানাত'),
    blurb: l('A she-camel, a day for the water, and a promise broken.', 'একটি উটনী, পানির ভাগ এবং ভাঙা অঙ্গীকার।'),
    parts: [
      p('sign', 'The camel of Allah', 'আল্লাহর উটনী', 'Thamud asked for a sign. A she-camel was given: she would drink one day and they the next, and no one was to harm her.', 'সামূদ জাতি নিদর্শন চাইল। একটি উটনী দেওয়া হলো: একদিন সে পানি খাবে, একদিন তারা; কেউ তার ক্ষতি করবে না।', ['q:7:73-74', 'q:26:141-156', 'q:54:27-28'], ['7:73']),
      p('crime', 'Nine men and a crime', 'নয়জনের অপরাধ', 'The proud among them mocked the poor who believed. The most wretched of them hamstrung the camel, and nine men plotted to kill Salih at night.', 'তাদের অহংকারীরা গরিব মুমিনদের উপহাস করত। তাদের সবচেয়ে হতভাগা লোকটি উটনীকে হত্যা করল এবং নয়জন রাতে সালিহ আ.-কে হত্যার ষড়যন্ত্র করল।', ['q:7:75-77', 'q:91:11-15', 'q:27:48-50'], ['91:13-14']),
      p('blast', 'Three days', 'তিন দিন', '“Enjoy your homes for three days,” he told them. Then the blast came and they lay lifeless, while Salih and the believers were saved.', '“তিন দিন ঘরে ভোগ করে নাও,” তিনি বললেন। এরপর বিকট আওয়াজ এলো, তারা নিথর হয়ে পড়ে রইল; সালিহ আ. ও মুমিনরা রক্ষা পেলেন।', ['q:11:64-68', 'q:7:78-79'], ['11:65']),
    ],
    lessons: [li('One person committed the crime, but all who approved it shared it.', 'অপরাধ করেছিল একজন, কিন্তু যারা সমর্থন করেছিল সবাই ভাগীদার হলো।', ['q:91:12-14', 'q:54:29'])],
    keywords: ['salih', 'saleh', 'thamud', 'camel', 'সালিহ', 'সালেহ', 'সামূদ', 'উটনী'],
  },
  {
    slug: 'ibrahim', n: 6, name: name('Ibrahim', 'ইবরাহীম', 'إبراهيم'), aka: 'Abraham', people: l('His father’s people, who worshipped idols and stars', 'তাঁর পিতার জাতি, যারা মূর্তি ও নক্ষত্রের পূজা করত'),
    blurb: l('The friend of Allah, who built the Ka‘bah.', 'আল্লাহর বন্ধু, যিনি কাবা নির্মাণ করেছেন।'),
    parts: [
      p('stars', 'The star, the moon and the sun', 'তারা, চাঁদ ও সূর্য', 'He showed his people that what sets cannot be a god. “I have turned my face to the One who created the heavens and the earth.”', 'তিনি জাতিকে দেখালেন, যা অস্ত যায় তা উপাস্য হতে পারে না। “আমি মুখ ফিরিয়েছি তাঁর দিকে, যিনি আসমান ও জমিন সৃষ্টি করেছেন।”', ['q:6:74-79'], ['6:79']),
      p('father', 'Gentle with his father', 'বাবার সঙ্গে কোমল', '“O my father,” he said again and again. When threatened with stoning, he answered: “Peace be upon you.”', 'বারবার বললেন, “হে আমার পিতা”। পাথর মারার হুমকিতে বললেন: “আপনার ওপর শান্তি হোক।”', ['q:19:41-48'], ['19:47']),
      p('fire', 'The idols and the fire', 'মূর্তি ও আগুন', 'He broke the idols and left the largest: “Ask it.” They threw him in a fire, and Allah said: “O fire, be coolness and safety for Ibrahim.”', 'তিনি মূর্তিগুলো ভেঙে বড়টি রেখে দিলেন: “একে জিজ্ঞাসা করো।” তারা তাঁকে আগুনে ফেলল; আল্লাহ বললেন: “হে আগুন, ইবরাহীমের জন্য শীতল ও নিরাপদ হয়ে যাও।”', ['q:21:51-70'], ['21:69']),
      p('valley', 'A family in a barren valley', 'অনুর্বর উপত্যকায় পরিবার', 'He settled his wife and baby Ismail near the site of the House. She ran between Safa and Marwah looking for water until Zamzam sprang up.', 'তিনি স্ত্রী ও শিশু ইসমাঈলকে কাবার জায়গার কাছে রেখে গেলেন। মা পানির খোঁজে সাফা-মারওয়ায় দৌড়ালেন; শেষে যমযম বের হলো।', ['q:14:35-41', 'bukhari:3364'], ['14:37']),
      p('sacrifice', 'The great test', 'মহা পরীক্ষা', 'He saw in a dream that he was sacrificing his son. The son said: “Do as you are commanded.” When both had submitted, Allah called out to him and gave a great sacrifice in place of the boy.', 'স্বপ্নে দেখলেন ছেলেকে কোরবানি করছেন। ছেলে বললেন: “যা আদেশ পেয়েছেন করুন।” দুজন আত্মসমর্পণ করলে আল্লাহ তাঁকে ডাকলেন এবং ছেলের বদলে এক মহান কোরবানি দিলেন।', ['q:37:100-111'], ['37:102']),
      p('kabah', 'Raising the House', 'কাবা নির্মাণ', 'Father and son raised the foundations of the Ka‘bah, asking: “Our Lord, accept this from us.” Then he was told to call people to Hajj.', 'পিতা-পুত্র কাবার ভিত্তি তুললেন এবং দোয়া করলেন: “হে আমাদের রব, আমাদের থেকে কবুল করুন।” এরপর মানুষকে হজের ডাক দিতে বলা হলো।', ['q:2:124-129', 'q:22:26-27'], ['2:127']),
    ],
    lessons: [li('Truth can be told with courage and with courtesy at the same time.', 'সত্য একই সঙ্গে সাহস ও ভদ্রতা নিয়ে বলা যায়।', ['q:19:42-47']), li('He asked for his children what he asked for himself: prayer.', 'নিজের জন্য যা চেয়েছেন সন্তানদের জন্যও তাই চেয়েছেন: নামাজ।', ['q:14:40'])],
    keywords: ['ibrahim', 'abraham', 'kaaba', 'fire', 'sacrifice', 'ইবরাহীম', 'ইব্রাহিম', 'কাবা', 'কোরবানি', 'নমরুদ'],
  },
  {
    slug: 'lut', n: 7, name: name('Lut', 'লূত', 'لوط'), aka: 'Lot', people: l('A town known for its open indecency', 'প্রকাশ্য অশ্লীলতার জন্য পরিচিত এক জনপদ'),
    blurb: l('He believed with Ibrahim, and stood alone in his town.', 'ইবরাহীমের সঙ্গে ঈমান এনেছিলেন, নিজের শহরে ছিলেন একা।'),
    parts: [
      p('warn', 'A warning to his town', 'শহরবাসীকে সতর্কতা', 'His people did an indecency no one had done before them, robbed travellers, and did evil in their gatherings. He called them to what is pure; they said, “Drive them out: they want to be pure.”', 'তাঁর জাতি এমন অশ্লীলতা করত যা আগে কেউ করেনি; পথে ডাকাতি করত, মজলিসে মন্দ কাজ করত। তিনি পবিত্রতার দিকে ডাকলেন; তারা বলল, “এদের বের করে দাও, এরা পবিত্র থাকতে চায়।”', ['q:29:26-30', 'q:7:80-82'], ['7:82']),
      p('guests', 'The guests', 'মেহমান', 'Angels came to him as guests and his people rushed to his door. In distress he wished for support; the angels told him who they were and to leave before dawn.', 'ফেরেশতারা মেহমান হয়ে এলেন, আর লোকেরা তাঁর দরজায় ছুটে এলো। তিনি কষ্টে সাহায্য কামনা করলেন; ফেরেশতারা পরিচয় দিয়ে ভোরের আগে চলে যেতে বললেন।', ['q:11:77-81', 'q:15:61-72'], ['11:81']),
      p('end', 'Before sunrise', 'সূর্যোদয়ের আগে', 'The town was overturned and stones of clay rained on it. His family was saved, except his wife, who stayed with the wrongdoers.', 'শহরটি উল্টে দেওয়া হলো এবং পোড়া মাটির পাথর বর্ষিত হলো। তাঁর পরিবার রক্ষা পেল, স্ত্রী ছাড়া; সে জালিমদের সঙ্গেই রয়ে গেল।', ['q:11:82-83', 'q:26:170-173', 'q:66:10'], ['11:82']),
    ],
    lessons: [li('Living beside a prophet does not save someone who sides with wrong.', 'নবীর পাশে থাকাও তাকে বাঁচায় না যে অন্যায়ের পক্ষে থাকে।', ['q:66:10'])],
    keywords: ['lut', 'lot', 'sodom', 'লূত', 'লুত'],
  },
  {
    slug: 'ismail', n: 8, name: name('Ismail', 'ইসমাঈল', 'إسماعيل'), aka: 'Ishmael',
    blurb: l('True to his promise.', 'ওয়াদা রক্ষায় সত্যবাদী।'),
    parts: [
      p('makkah', 'Growing up in Makkah', 'মক্কায় বেড়ে ওঠা', 'He was left as a baby with his mother in a valley without crops, by the Sacred House. Zamzam sprang up there, people of Jurhum settled around it, and he grew up among them.', 'শিশু অবস্থায় মায়ের সঙ্গে পবিত্র ঘরের পাশে অনুর্বর উপত্যকায় রাখা হয়। সেখানে যমযম বের হলো, জুরহুম গোত্র বসতি গড়ল এবং তিনি তাদের মাঝে বড় হলেন।', ['q:14:37', 'bukhari:3364']),
      p('test', 'The son who said yes', 'যে ছেলে রাজি হলেন', '“You will find me, if Allah wills, among the patient.” Most scholars hold that the son in this story was Ismail, since the good news of Ishaq comes after it.', '“ইনশাআল্লাহ আপনি আমাকে ধৈর্যশীল পাবেন।” অধিকাংশ আলেমের মতে এ ঘটনার ছেলে ইসমাঈল, কারণ ইসহাকের সুসংবাদ এর পরে এসেছে।', ['q:37:101-107', 'q:37:112'], ['37:102']),
      p('house', 'Building and teaching', 'নির্মাণ ও শিক্ষা', 'He raised the walls of the Ka‘bah with his father, and used to tell his family to pray and give zakat.', 'বাবার সঙ্গে কাবার দেয়াল তুললেন এবং পরিবারকে নামাজ ও যাকাতের আদেশ দিতেন।', ['q:2:125-127', 'q:19:54-55'], ['19:54-55']),
    ],
    lessons: [li('Keep your word: it is the first thing Allah praises in him.', 'কথা রাখুন: আল্লাহ তাঁর প্রশংসায় প্রথমে এটিই বলেছেন।', ['q:19:54'])],
    keywords: ['ismail', 'ishmael', 'zamzam', 'ইসমাঈল', 'ইসমাইল', 'যমযম'],
  },
  {
    slug: 'ishaq', n: 9, name: name('Ishaq', 'ইসহাক', 'إسحاق'), aka: 'Isaac',
    blurb: l('Good news in old age.', 'বৃদ্ধ বয়সের সুসংবাদ।'),
    parts: [
      p('news', 'Three guests and a roasted calf', 'মেহমান ও ভুনা বাছুর', 'Ibrahim served his guests a roasted calf, but they did not eat: they were angels. His wife laughed when they gave news of Ishaq, and after him Yaqub. “Shall I bear a child when I am old?” “Do you wonder at the decree of Allah?”', 'ইবরাহীম আ. মেহমানদের ভুনা বাছুর দিলেন, তাঁরা খেলেন না: তাঁরা ফেরেশতা। ইসহাক ও তাঁর পরে ইয়াকুবের সুসংবাদে স্ত্রী হাসলেন। “আমি বৃদ্ধা, সন্তান হবে?” “আল্লাহর ফয়সালায় অবাক হচ্ছেন?”', ['q:11:69-73', 'q:51:24-30'], ['11:71-73']),
      p('blessed', 'Blessed', 'বরকতময়', 'Allah blessed him, made him a prophet among the righteous, and gave him strength and vision.', 'আল্লাহ তাঁকে বরকত দিলেন, নেককারদের মধ্যে নবী বানালেন এবং শক্তি ও দূরদৃষ্টি দিলেন।', ['q:37:112-113', 'q:38:45-47'], ['37:112-113']),
    ],
    lessons: [li('No door is too late for Allah to open.', 'আল্লাহর জন্য কোনো দরজা খুলতে দেরি হয়ে যায় না।', ['q:11:73', 'q:14:39'])],
    keywords: ['ishaq', 'isaac', 'sarah', 'ইসহাক', 'সারা'],
  },
  {
    slug: 'yaqub', n: 10, name: name('Yaqub', 'ইয়াকুব', 'يعقوب'), aka: 'Jacob, Israel',
    blurb: l('Beautiful patience, and grief told only to Allah.', 'সুন্দর ধৈর্য, আর দুঃখ শুধু আল্লাহকে বলা।'),
    parts: [
      p('loss', 'Beautiful patience', 'সুন্দর ধৈর্য', 'His sons brought Yusuf’s shirt with false blood on it. He knew they were hiding something, and said: “Beautiful patience, then; Allah is the One whose help is sought.”', 'ছেলেরা ইউসুফের জামায় মিথ্যা রক্ত মেখে আনল। তিনি বুঝলেন কিছু লুকানো হচ্ছে; বললেন: “সুন্দর ধৈর্যই উত্তম; আল্লাহর কাছেই সাহায্য চাই।”', ['q:12:16-18'], ['12:18']),
      p('grief', 'Grief, not despair', 'দুঃখ, হতাশা নয়', 'He lost his sight from sorrow but never hope: “I complain of my grief only to Allah… do not despair of the mercy of Allah.” His sight came back with Yusuf’s shirt.', 'দুঃখে তিনি দৃষ্টি হারালেন, আশা নয়: “আমার দুঃখ শুধু আল্লাহকেই বলি… আল্লাহর রহমত থেকে নিরাশ হয়ো না।” ইউসুফের জামা পেয়ে দৃষ্টি ফিরে এলো।', ['q:12:84-87', 'q:12:93-96'], ['12:86']),
      p('will', 'His last question', 'শেষ প্রশ্ন', 'On his deathbed he asked his sons: “What will you worship after me?”', 'মৃত্যুশয্যায় ছেলেদের জিজ্ঞাসা করলেন: “আমার পরে তোমরা কার ইবাদত করবে?”', ['q:2:132-133'], ['2:133']),
    ],
    lessons: [li('Crying does not cancel patience; complaining against Allah does.', 'কান্না ধৈর্য নষ্ট করে না; আল্লাহর বিরুদ্ধে অভিযোগ করে।', ['q:12:84-86'])],
    keywords: ['yaqub', 'jacob', 'israel', 'ইয়াকুব', 'ইয়াকুব'],
  },
  {
    slug: 'yusuf', n: 11, name: name('Yusuf', 'ইউসুফ', 'يوسف'), aka: 'Joseph', people: l('Egypt, where he was sold and then given authority', 'মিসর, যেখানে তাঁকে বিক্রি করা হয় এবং পরে ক্ষমতা দেওয়া হয়'),
    blurb: l('From a well to a palace: the most beautiful of stories.', 'কূপ থেকে প্রাসাদ: সবচেয়ে সুন্দর কাহিনী।'),
    parts: [
      p('dream', 'Eleven stars', 'এগারোটি তারা', 'He dreamt that eleven stars, the sun and the moon bowed to him. His father told him to keep it from his brothers. Jealous, they threw him in a well, and travellers sold him in Egypt.', 'স্বপ্নে দেখলেন এগারোটি তারা, সূর্য ও চাঁদ তাঁকে সিজদা করছে। বাবা ভাইদের না বলতে বললেন। হিংসায় তারা তাঁকে কূপে ফেলল; কাফেলার লোকেরা মিসরে বিক্রি করল।', ['q:12:4-20'], ['12:4']),
      p('house', 'The locked doors', 'বন্ধ দরজা', 'The wife of his master locked the doors and called him. “I seek refuge in Allah,” he said, and ran. His shirt was torn from behind, which proved him innocent, yet he was sent to prison.', 'মনিবের স্ত্রী দরজা বন্ধ করে ডাকলেন। তিনি বললেন, “আল্লাহর আশ্রয় চাই,” এবং ছুটলেন। জামা পেছন থেকে ছেঁড়া, এতে নির্দোষ প্রমাণিত হলেন, তবু কারাগারে গেলেন।', ['q:12:23-35'], ['12:23']),
      p('prison', 'Calling from prison', 'কারাগার থেকে দাওয়াত', 'Before explaining two prisoners’ dreams he called them to the One God. Years later he read the king’s dream, seven fat cows eaten by seven lean, as seven good years and seven hard ones.', 'দুই বন্দির স্বপ্নের ব্যাখ্যার আগে তাদের এক আল্লাহর দিকে ডাকলেন। বহু বছর পর রাজার স্বপ্ন, সাত মোটা গাভিকে সাত শীর্ণ গাভি খাচ্ছে, ব্যাখ্যা করলেন: সাত বছর ফলন, সাত বছর দুর্ভিক্ষ।', ['q:12:36-49'], ['12:39-40']),
      p('power', 'Keeper of the storehouses', 'ভাণ্ডারের দায়িত্ব', 'He asked that his name be cleared first, then took charge of Egypt’s grain. When famine came, his brothers stood before him and did not know him.', 'আগে নিজের নাম নির্দোষ প্রমাণ করালেন, তারপর মিসরের শস্যভাণ্ডারের দায়িত্ব নিলেন। দুর্ভিক্ষে ভাইয়েরা তাঁর সামনে এলো, চিনতে পারল না।', ['q:12:50-58'], ['12:55']),
      p('forgive', '“No blame on you today”', '“আজ তোমাদের কোনো দোষ নেই”', 'He told them who he was and forgave them at once. His parents and brothers came to Egypt and the dream came true. He thanked Allah and asked to die a Muslim.', 'পরিচয় দিলেন এবং সঙ্গে সঙ্গে ক্ষমা করলেন। মা-বাবা ও ভাইয়েরা মিসরে এলেন, স্বপ্ন সত্য হলো। তিনি আল্লাহর শোকর করলেন এবং মুসলিম হয়ে মৃত্যু চাইলেন।', ['q:12:88-101'], ['12:92', '12:101']),
    ],
    lessons: [li('Allah’s plan was moving forward in the well, the house and the prison.', 'কূপে, ঘরে ও কারাগারে, সবখানে আল্লাহর পরিকল্পনা এগোচ্ছিল।', ['q:12:21', 'q:12:100']), li('Forgive while you have the power to punish.', 'শাস্তি দেওয়ার ক্ষমতা থাকতেও ক্ষমা করুন।', ['q:12:92'])],
    keywords: ['yusuf', 'joseph', 'zulaikha', 'egypt', 'dream', 'ইউসুফ', 'জুলেখা', 'মিসর', 'স্বপ্ন'],
  },
  {
    slug: 'ayyub', n: 12, name: name('Ayyub', 'আইয়ুব', 'أيوب'), aka: 'Job',
    blurb: l('Patience through long illness.', 'দীর্ঘ রোগে ধৈর্য।'),
    parts: [
      p('dua', 'The quiet dua', 'নীরব দোয়া', 'Illness and loss touched him. He did not demand; he only said: “Harm has touched me, and You are the Most Merciful of the merciful.”', 'রোগ ও ক্ষতি তাঁকে স্পর্শ করল। তিনি দাবি করেননি; শুধু বললেন: “আমাকে কষ্ট স্পর্শ করেছে, আর আপনি দয়ালুদের মধ্যে শ্রেষ্ঠ দয়ালু।”', ['q:21:83-84', 'q:38:41'], ['21:83-84']),
      p('water', 'A spring at his feet', 'পায়ের নিচে ঝরনা', '“Strike with your foot: here is cool water to wash and to drink.” His family was given back to him, and as many again. Allah said: “We found him patient. What an excellent servant!”', '“পা দিয়ে আঘাত করো: এই ঠান্ডা পানি গোসল ও পানের জন্য।” তাঁর পরিবার ফিরিয়ে দেওয়া হলো, সঙ্গে আরও তত। আল্লাহ বলেন: “আমি তাকে ধৈর্যশীল পেয়েছি। কত উত্তম বান্দা!”', ['q:38:42-44'], ['38:42-44']),
    ],
    lessons: [li('Asking Allah for relief is part of patience, not against it.', 'আল্লাহর কাছে কষ্ট দূর করার দোয়া ধৈর্যেরই অংশ, বিপরীত নয়।', ['q:21:83', 'q:38:44'])],
    keywords: ['ayyub', 'job', 'patience', 'illness', 'আইয়ুব', 'আইয়ুব', 'ধৈর্য'],
  },
  {
    slug: 'shuayb', n: 13, name: name('Shu‘ayb', 'শুআইব', 'شعيب'), people: l('Madyan, a people of trade', 'মাদইয়ান, ব্যবসায়ী জাতি'),
    blurb: l('Honest measure is part of faith.', 'মাপে সততা ঈমানের অংশ।'),
    parts: [
      p('trade', 'Give full measure', 'মাপে পূর্ণ দাও', 'His people cheated in weights and threatened travellers. He told them to worship Allah and give full measure: “What Allah leaves you is better for you.”', 'তাঁর জাতি মাপে কম দিত ও পথে মানুষকে ভয় দেখাত। তিনি আল্লাহর ইবাদত ও পূর্ণ মাপ দিতে বললেন: “আল্লাহ যা বাকি রাখেন তা-ই তোমাদের জন্য উত্তম।”', ['q:7:85-86', 'q:11:84-86', 'q:26:181-183'], ['11:85-86']),
      p('reply', '“Does your prayer tell you this?”', '“তোমার নামাজ কি এটা বলে?”', 'They mocked him: does your prayer tell us what to do with our money? He said: “I only want to set things right as far as I can.”', 'তারা উপহাস করল: তোমার নামাজ কি আমাদের টাকায় কী করব তা বলে দেবে? তিনি বললেন: “আমি শুধু সাধ্যমতো সংশোধন চাই।”', ['q:11:87-88'], ['11:88']),
      p('end', 'The blast', 'বিকট আওয়াজ', 'They threatened to stone him or drive him out. When punishment came, it was as if they had never lived there.', 'তারা পাথর মারার ও বের করে দেওয়ার হুমকি দিল। শাস্তি এলে মনে হলো তারা কখনো সেখানে বাসই করেনি।', ['q:11:91-95', 'q:7:88-92'], ['11:94-95']),
    ],
    lessons: [li('Worship that does not reach the marketplace is not complete.', 'যে ইবাদত বাজারে পৌঁছায় না তা পূর্ণ নয়।', ['q:11:87-88'])],
    keywords: ['shuayb', 'shoaib', 'madyan', 'midian', 'শুআইব', 'শোয়াইব', 'মাদইয়ান'],
  },
  {
    slug: 'musa', n: 14, name: name('Musa', 'মূসা', 'موسى'), aka: 'Moses', people: l('Pharaoh and the Children of Israel', 'ফেরাউন ও বনী ইসরাঈল'),
    blurb: l('The prophet named most often in the Quran.', 'কুরআনে যাঁর নাম সবচেয়ে বেশি এসেছে।'),
    parts: [
      p('river', 'A basket on the river', 'নদীতে ঝুড়ি', 'Pharaoh was killing the sons of the Children of Israel. Allah inspired Musa’s mother to place him in the river. Pharaoh’s household picked him up, and he was given back to his own mother to nurse.', 'ফেরাউন বনী ইসরাঈলের ছেলেদের হত্যা করত। আল্লাহ মূসার মাকে তাঁকে নদীতে ভাসাতে বললেন। ফেরাউনের পরিবার তুলে নিল এবং দুধ খাওয়াতে নিজের মায়ের কাছেই ফিরিয়ে দেওয়া হলো।', ['q:28:3-13', 'q:20:37-40'], ['28:7']),
      p('madyan', 'Madyan', 'মাদইয়ান', 'After he struck a man who then died, he asked forgiveness and fled. In Madyan he watered the flocks of two women, sat in the shade and prayed. He was given work, a home and a wife.', 'এক ব্যক্তি তাঁর আঘাতে মারা গেলে তিনি ক্ষমা চেয়ে চলে যান। মাদইয়ানে দুই নারীর পশুকে পানি খাইয়ে ছায়ায় বসে দোয়া করলেন। কাজ, ঘর ও স্ত্রী পেলেন।', ['q:28:15-28'], ['28:24']),
      p('fire', 'The voice at the valley', 'উপত্যকার ডাক', 'He saw a fire and went for a flame. Allah spoke to him at Tuwa, gave him the signs of the staff and the shining hand, and sent him to Pharaoh. He asked for an open heart, a clear tongue and his brother Harun.', 'আগুন দেখে তিনি শিখা আনতে গেলেন। তুওয়া উপত্যকায় আল্লাহ কথা বললেন, লাঠি ও উজ্জ্বল হাতের নিদর্শন দিয়ে ফেরাউনের কাছে পাঠালেন। তিনি প্রশস্ত বুক, স্পষ্ট জিহ্বা ও ভাই হারুনকে চাইলেন।', ['q:20:9-36'], ['20:25-28']),
      p('magic', 'The staff and the magicians', 'লাঠি ও জাদুকর', 'On the day of the festival his staff swallowed what the magicians had made. They fell down in prostration and would not give up their faith for any threat.', 'উৎসবের দিন তাঁর লাঠি জাদুকরদের তৈরি সব গিলে ফেলল। তারা সিজদায় পড়ে গেল এবং কোনো হুমকিতেই ঈমান ছাড়ল না।', ['q:20:57-73', 'q:7:103-126'], ['20:70']),
      p('sea', 'The sea', 'সমুদ্র', 'With the sea in front and the army behind, his people cried that they were caught. “No! My Lord is with me; He will guide me.” The sea parted, and Pharaoh drowned.', 'সামনে সমুদ্র, পেছনে সৈন্য; লোকেরা বলল, ধরা পড়ে গেলাম। “কখনো না! আমার রব আমার সঙ্গে আছেন, তিনি পথ দেখাবেন।” সমুদ্র ভাগ হয়ে গেল, ফেরাউন ডুবল।', ['q:26:52-68', 'q:10:90-92'], ['26:61-63']),
      p('mount', 'The mountain and the calf', 'পাহাড় ও বাছুর', 'He went to the mountain for forty nights and received the Tablets. While he was away, his people made a calf and worshipped it. He was angry and grieved, then prayed for forgiveness for himself and his brother.', 'চল্লিশ রাতের জন্য পাহাড়ে গিয়ে ফলক পেলেন। এর মধ্যে জাতি বাছুর বানিয়ে পূজা করল। তিনি রাগে-দুঃখে ফিরলেন, তারপর নিজের ও ভাইয়ের জন্য ক্ষমা চাইলেন।', ['q:7:142-156', 'q:20:83-98'], ['7:151']),
      p('khidr', 'The journey to learn', 'শেখার সফর', 'He travelled to a servant whom Allah had given knowledge. A damaged boat, a boy and a wall each hid a mercy he could not see.', 'আল্লাহ যাঁকে জ্ঞান দিয়েছিলেন এমন এক বান্দার কাছে তিনি শিখতে গেলেন। ফুটো নৌকা, এক বালক ও এক দেয়াল, প্রতিটির পেছনে ছিল অদেখা রহমত।', ['q:18:60-82', 'bukhari:4725'], ['18:66']),
    ],
    lessons: [li('Speak gently even to Pharaoh.', 'ফেরাউনের সঙ্গেও নরম কথা বলুন।', ['q:20:43-44']), li('When the way is closed on every side, trust still opens one.', 'সব দিক বন্ধ হলেও ভরসা পথ খুলে দেয়।', ['q:26:61-63'])],
    keywords: ['musa', 'moses', 'pharaoh', 'khidr', 'red sea', 'মূসা', 'মুসা', 'ফেরাউন', 'খিজির', 'লাঠি'],
  },
  {
    slug: 'harun', n: 15, name: name('Harun', 'হারুন', 'هارون'), aka: 'Aaron', people: l('Pharaoh and the Children of Israel, with Musa', 'মূসার সঙ্গে ফেরাউন ও বনী ইসরাঈল'),
    blurb: l('The brother who shared the burden.', 'যে ভাই দায়িত্ব ভাগ করে নিয়েছিলেন।'),
    parts: [
      p('asked', 'An answered prayer', 'কবুল হওয়া দোয়া', 'Musa asked for him by name: he was more eloquent, and would confirm him. Allah strengthened Musa through his brother and made Harun a prophet.', 'মূসা আ. নাম ধরে তাঁকে চাইলেন: তিনি বেশি সুভাষী, তাঁকে সমর্থন দেবেন। আল্লাহ ভাইয়ের মাধ্যমে মূসাকে শক্তি দিলেন এবং হারুনকে নবী করলেন।', ['q:20:29-36', 'q:28:34-35', 'q:19:53'], ['28:34-35']),
      p('calf', 'While Musa was away', 'মূসার অনুপস্থিতিতে', 'He warned the people against the calf: “You are only being tested by it.” They overpowered him and nearly killed him. He held back so that they would not split into two camps.', 'তিনি বাছুর নিয়ে সতর্ক করলেন: “এর মাধ্যমে তোমাদের পরীক্ষা করা হচ্ছে।” তারা তাঁকে দুর্বল ভেবে প্রায় মেরেই ফেলছিল। জাতি যেন দুই ভাগ না হয়, তাই তিনি সংযত থাকলেন।', ['q:20:90-94', 'q:7:150'], ['20:90']),
    ],
    lessons: [li('Ask Allah for good company in good work.', 'ভালো কাজে ভালো সঙ্গী আল্লাহর কাছে চান।', ['q:20:29-34'])],
    keywords: ['harun', 'aaron', 'calf', 'হারুন', 'বাছুর'],
  },
  {
    slug: 'dhul-kifl', n: 16, name: name('Dhul-Kifl', 'যুলকিফল', 'ذو الكفل'),
    blurb: l('Named among the patient and the best.', 'ধৈর্যশীল ও উত্তমদের মধ্যে যাঁর নাম।'),
    parts: [p('named', 'Two short mentions', 'দুটি সংক্ষিপ্ত উল্লেখ', 'The Quran names him twice: with Ismail and Idris among the patient, whom Allah took into His mercy, and with Ismail and al-Yasa‘ among the best. Most scholars count him a prophet. Longer stories about him have no firm source.', 'কুরআনে দুবার তাঁর নাম এসেছে: ইসমাঈল ও ইদরিসের সঙ্গে ধৈর্যশীলদের মধ্যে, যাঁদের আল্লাহ নিজের রহমতে নিয়েছেন; আর ইসমাঈল ও আল-ইয়াসার সঙ্গে উত্তমদের মধ্যে। অধিকাংশ আলেম তাঁকে নবী গণ্য করেন। তাঁর বিস্তারিত কাহিনীগুলোর মজবুত সূত্র নেই।', ['q:21:85-86', 'q:38:48'], ['21:85-86'])],
    lessons: [li('Allah remembers those whom history has forgotten.', 'ইতিহাস যাঁদের ভুলে যায় আল্লাহ তাঁদের মনে রাখেন।', ['q:38:48'])],
    keywords: ['dhul kifl', 'zulkifl', 'যুলকিফল', 'জুলকিফল'],
  },
  {
    slug: 'dawud', n: 17, name: name('Dawud', 'দাউদ', 'داود'), aka: 'David', people: l('The Children of Israel', 'বনী ইসরাঈল'),
    blurb: l('A king who fasted every other day and worked with his hands.', 'যে রাজা একদিন পর পর রোজা রাখতেন ও নিজ হাতে কাজ করতেন।'),
    parts: [
      p('jalut', 'The young man and Jalut', 'তরুণ ও জালুত', 'In the small army of Talut, Dawud killed Jalut (Goliath), and Allah gave him kingship and wisdom.', 'তালুতের ছোট বাহিনীতে দাউদ আ. জালুতকে হত্যা করলেন; আল্লাহ তাঁকে রাজত্ব ও প্রজ্ঞা দিলেন।', ['q:2:246-251'], ['2:251']),
      p('praise', 'The mountains answered', 'পাহাড়ও সাড়া দিত', 'He was given the Zabur (Psalms). Mountains and birds glorified Allah with him, and iron was made soft for him so that he made coats of mail.', 'তাঁকে যাবূর দেওয়া হয়। পাহাড় ও পাখি তাঁর সঙ্গে তাসবীহ পড়ত; লোহা তাঁর জন্য নরম করা হয়, তিনি বর্ম বানাতেন।', ['q:34:10-11', 'q:17:55', 'q:21:79-80'], ['34:10-11']),
      p('judge', 'The two who climbed the wall', 'দেয়াল টপকে আসা দুজন', 'Two disputants startled him in his prayer room. Judging between them, he realised he was being tested, asked forgiveness and fell in prostration.', 'দুই বিবাদী হঠাৎ তাঁর ইবাদতখানায় এসে পড়ল। বিচার করতে গিয়ে বুঝলেন তাঁকে পরীক্ষা করা হচ্ছে; ক্ষমা চেয়ে সিজদায় পড়লেন।', ['q:38:21-26'], ['38:24']),
      p('worship', 'His fast and his prayer', 'তাঁর রোজা ও নামাজ', 'The dearest fast to Allah is his: one day on, one day off. The dearest prayer is his: he slept half the night, prayed a third and slept a sixth. And he ate only from the work of his hands.', 'আল্লাহর কাছে সবচেয়ে প্রিয় রোজা তাঁর রোজা: একদিন রাখা, একদিন না রাখা। সবচেয়ে প্রিয় নামাজ তাঁর নামাজ: অর্ধেক রাত ঘুম, এক-তৃতীয়াংশ নামাজ, এক-ষষ্ঠাংশ ঘুম। আর তিনি নিজ হাতের উপার্জন খেতেন।', ['bukhari:1131', 'bukhari:3417', 'bukhari:2072']),
    ],
    lessons: [li('Judge with truth and do not follow desire.', 'ন্যায়ের সঙ্গে বিচার করুন, খেয়ালের অনুসরণ নয়।', ['q:38:26'])],
    keywords: ['dawud', 'david', 'goliath', 'jalut', 'zabur', 'psalms', 'দাউদ', 'জালুত', 'যাবূর'],
  },
  {
    slug: 'sulayman', n: 18, name: name('Sulayman', 'সুলাইমান', 'سليمان'), aka: 'Solomon', people: l('The Children of Israel', 'বনী ইসরাঈল'),
    blurb: l('Wind, jinn and birds served him, and he smiled at an ant.', 'বাতাস, জিন ও পাখি তাঁর অধীনে ছিল, আর তিনি পিঁপড়ার কথায় হেসেছিলেন।'),
    parts: [
      p('ant', 'The valley of the ants', 'পিঁপড়ার উপত্যকা', 'He heard an ant warn the others to go home before his army crushed them unknowingly. He smiled and asked Allah to let him be grateful.', 'তিনি শুনলেন এক পিঁপড়া অন্যদের ঘরে ঢুকতে বলছে, যেন তাঁর বাহিনী অজান্তে পিষে না ফেলে। তিনি হাসলেন এবং কৃতজ্ঞ হওয়ার তাওফিক চাইলেন।', ['q:27:16-19'], ['27:18-19']),
      p('queen', 'The queen of Saba’', 'সাবার রানী', 'The hoopoe brought news of a queen whose people bowed to the sun. He wrote to her in the name of Allah. She came, saw, and submitted with him to the Lord of the worlds.', 'হুদহুদ পাখি এমন এক রানীর খবর আনল যাঁর জাতি সূর্যকে সিজদা করত। তিনি আল্লাহর নামে চিঠি লিখলেন। রানী এসে সব দেখে তাঁর সঙ্গে রাব্বুল আলামীনের কাছে আত্মসমর্পণ করলেন।', ['q:27:20-44'], ['27:30', '27:44']),
      p('gifts', 'A kingdom like no other', 'অতুলনীয় রাজত্ব', 'He asked for a kingdom no one after him would have. The wind carried him and jinn built for him. The Quran clears his name: he was no sorcerer and never disbelieved.', 'তিনি এমন রাজত্ব চাইলেন যা তাঁর পরে কেউ পাবে না। বাতাস তাঁকে বহন করত, জিন নির্মাণ করত। কুরআন তাঁকে মুক্ত ঘোষণা করেছে: তিনি জাদুকর ছিলেন না, কুফরি করেননি।', ['q:38:35-40', 'q:34:12-13', 'q:2:102'], ['38:35']),
      p('death', 'The staff', 'লাঠি', 'He died leaning on his staff, and the jinn worked on until a creature of the earth ate through it. They did not know the unseen.', 'লাঠিতে ভর দেওয়া অবস্থায় তাঁর মৃত্যু হয়; একটি পোকা লাঠি খেয়ে ফেলা পর্যন্ত জিনরা কাজ করতেই থাকে। তারা গায়েব জানত না।', ['q:34:14'], ['34:14']),
    ],
    lessons: [li('The more you are given, the more often you say “this is from the favour of my Lord”.', 'যত বেশি পাবেন তত বেশি বলুন, “এ আমার রবের অনুগ্রহ”।', ['q:27:40'])],
    keywords: ['sulayman', 'solomon', 'ant', 'queen of sheba', 'bilqis', 'hoopoe', 'সুলাইমান', 'সোলায়মান', 'বিলকিস', 'হুদহুদ', 'পিঁপড়া'],
  },
  {
    slug: 'ilyas', n: 19, name: name('Ilyas', 'ইলিয়াস', 'إلياس'), aka: 'Elijah', people: l('A people who called on an idol named Ba‘l', 'বাআল নামের মূর্তির পূজারী এক জাতি'),
    blurb: l('“Do you call on Ba‘l and leave the best of creators?”', '“তোমরা কি বাআলকে ডাকো আর সর্বোত্তম স্রষ্টাকে ছেড়ে দাও?”'),
    parts: [p('baal', 'Against the idol', 'মূর্তির বিরুদ্ধে', 'He asked his people how they could call on Ba‘l and leave Allah, their Lord and the Lord of their forefathers. They denied him, except the sincere. “Peace be upon Ilyas.”', 'তিনি জাতিকে বললেন, কীভাবে বাআলকে ডাকো আর আল্লাহকে ছাড়ো, যিনি তোমাদের ও পূর্বপুরুষদের রব? একনিষ্ঠরা ছাড়া সবাই তাঁকে অস্বীকার করল। “ইলিয়াসের ওপর শান্তি।”', ['q:37:123-132', 'q:6:85'], ['37:125-126'])],
    lessons: [li('A good question can shake a false belief.', 'একটি ভালো প্রশ্ন ভুল বিশ্বাসকে নাড়িয়ে দিতে পারে।', ['q:37:125'])],
    keywords: ['ilyas', 'elijah', 'baal', 'ইলিয়াস', 'ইলিয়াস'],
  },
  {
    slug: 'al-yasa', n: 20, name: name('Al-Yasa‘', 'আল-ইয়াসা', 'اليسع'), aka: 'Elisha',
    blurb: l('Favoured above the worlds.', 'বিশ্ববাসীর ওপর মর্যাদাপ্রাপ্ত।'),
    parts: [p('named', 'Among the chosen', 'মনোনীতদের একজন', 'He is named twice, with Ismail, Yunus and Lut among those Allah favoured, and with Ismail and Dhul-Kifl among the best. The Quran tells no story of him.', 'তাঁর নাম দুবার এসেছে: ইসমাঈল, ইউনুস ও লূতের সঙ্গে মর্যাদাপ্রাপ্তদের মধ্যে এবং ইসমাঈল ও যুলকিফলের সঙ্গে উত্তমদের মধ্যে। কুরআন তাঁর কোনো কাহিনী বলেনি।', ['q:6:86', 'q:38:48'], ['6:86'])],
    lessons: [li('We believe in every prophet, those whose stories we know and those we do not.', 'সব নবীর ওপর আমরা ঈমান রাখি, যাঁদের কাহিনী জানি ও যাঁদের জানি না।', ['q:4:164', 'q:2:285'])],
    keywords: ['al-yasa', 'elisha', 'ইয়াসা', 'আল ইয়াসা'],
  },
  {
    slug: 'yunus', n: 21, name: name('Yunus', 'ইউনুস', 'يونس'), aka: 'Jonah', people: l('A town of a hundred thousand or more', 'এক লাখ বা তার বেশি মানুষের এক জনপদ'),
    blurb: l('A prayer from inside the whale.', 'মাছের পেট থেকে দোয়া।'),
    parts: [
      p('left', 'He left in anger', 'রাগ করে চলে যাওয়া', 'He left his people before Allah permitted him. On a laden ship lots were drawn, he lost, and a great fish swallowed him.', 'আল্লাহর অনুমতির আগেই তিনি জাতিকে ছেড়ে গেলেন। বোঝাই নৌকায় লটারিতে তাঁর নাম উঠল এবং একটি বড় মাছ তাঁকে গিলে ফেলল।', ['q:37:139-142', 'q:21:87', 'q:68:48'], ['37:139-142']),
      p('dark', 'In the darkness', 'অন্ধকারে', 'From layer upon layer of darkness he called: “There is no god but You; glory be to You; I was among the wrongdoers.” Allah answered and saved him, and “so do We save the believers”.', 'স্তরে স্তরে অন্ধকার থেকে ডাকলেন: “আপনি ছাড়া কোনো ইলাহ নেই, আপনি পবিত্র, আমি জালিমদের একজন ছিলাম।” আল্লাহ সাড়া দিয়ে বাঁচালেন, “এভাবেই আমি মুমিনদের বাঁচাই”।', ['q:21:87-88', 'q:37:143-144', 'tirmidhi:3505'], ['21:87-88']),
      p('back', 'A whole town believes', 'পুরো জনপদের ঈমান', 'He was cast on the shore, ill, and a gourd plant grew over him. He was sent back, and his people believed: the only town the Quran names whose faith turned punishment away.', 'অসুস্থ অবস্থায় তীরে ফেলা হলো, ওপরে লাউজাতীয় গাছ গজাল। আবার পাঠানো হলে তাঁর জাতি ঈমান আনল: কুরআনে উল্লেখিত একমাত্র জনপদ, যাদের ঈমান আযাব সরিয়ে দিয়েছে।', ['q:37:145-148', 'q:10:98'], ['10:98']),
    ],
    lessons: [li('Remember Allah in ease, and He will know you in hardship.', 'সুখের সময় আল্লাহকে স্মরণ করুন, কষ্টে তিনি আপনাকে মনে রাখবেন।', ['q:37:143-144']), li('Do not give up on people too early.', 'মানুষের ব্যাপারে তাড়াতাড়ি হাল ছাড়বেন না।', ['q:68:48', 'q:10:98'])],
    keywords: ['yunus', 'jonah', 'whale', 'fish', 'ইউনুস', 'মাছের পেট', 'দোয়া ইউনুস'],
  },
  {
    slug: 'zakariya', n: 22, name: name('Zakariya', 'যাকারিয়া', 'زكريا'), aka: 'Zechariah', people: l('The Children of Israel', 'বনী ইসরাঈল'),
    blurb: l('A whispered prayer for a child.', 'সন্তানের জন্য চুপিচুপি দোয়া।'),
    parts: [
      p('maryam', 'Guardian of Maryam', 'মারইয়ামের অভিভাবক', 'He cared for Maryam. Whenever he entered her prayer room he found provision with her. “It is from Allah,” she said, and there he prayed for a child.', 'তিনি মারইয়াম আ.-এর দেখাশোনা করতেন। তাঁর ইবাদতের ঘরে গেলেই খাবার দেখতেন। মারইয়াম বলতেন, “এ আল্লাহর পক্ষ থেকে।” সেখানেই তিনি সন্তানের দোয়া করলেন।', ['q:3:37-38'], ['3:37-38']),
      p('dua', 'His bones had grown weak', 'দুর্বল হাড়, সাদা চুল', 'Old, white-haired, his wife barren, he called on his Lord in secret: “I have never been disappointed in my prayer to You.” He was given news of Yahya, a name no one had before.', 'বৃদ্ধ, সাদা চুল, স্ত্রী বন্ধ্যা; গোপনে রবকে ডাকলেন: “আপনাকে ডেকে আমি কখনো ব্যর্থ হইনি।” ইয়াহইয়ার সুসংবাদ পেলেন, যে নাম আগে কারও ছিল না।', ['q:19:2-11', 'q:21:89-90'], ['19:3-6']),
    ],
    lessons: [li('Never think a dua is too late or too much.', 'কোনো দোয়াকে দেরি বা বেশি ভাববেন না।', ['q:19:4', 'q:19:8-9'])],
    keywords: ['zakariya', 'zechariah', 'zakaria', 'যাকারিয়া', 'জাকারিয়া'],
  },
  {
    slug: 'yahya', n: 23, name: name('Yahya', 'ইয়াহইয়া', 'يحيى'), aka: 'John the Baptist', people: l('The Children of Israel', 'বনী ইসরাঈল'),
    blurb: l('Wisdom in childhood, tenderness and purity.', 'শৈশবে প্রজ্ঞা, কোমলতা ও পবিত্রতা।'),
    parts: [p('child', '“Hold to the Book firmly”', '“কিতাব শক্ত করে ধরো”', 'He was given judgement while still a child, tenderness from Allah, and purity. He was dutiful to his parents, never harsh. “Peace on him the day he was born, the day he dies and the day he is raised alive.”', 'শিশু অবস্থাতেই তাঁকে প্রজ্ঞা, আল্লাহর পক্ষ থেকে কোমলতা ও পবিত্রতা দেওয়া হয়। মা-বাবার অনুগত ছিলেন, কঠোর নন। “তাঁর ওপর শান্তি যেদিন জন্মেছেন, যেদিন মারা যাবেন ও যেদিন জীবিত উঠবেন।”', ['q:19:12-15', 'q:3:39'], ['19:12-15'])],
    lessons: [li('Teach children serious things; they can carry them.', 'শিশুদের গভীর কথা শেখান; তারা তা বহন করতে পারে।', ['q:19:12'])],
    keywords: ['yahya', 'john', 'baptist', 'ইয়াহইয়া', 'ইয়াহিয়া'],
  },
  {
    slug: 'isa', n: 24, name: name('Isa', 'ঈসা', 'عيسى'), aka: 'Jesus', people: l('The Children of Israel', 'বনী ইসরাঈল'),
    blurb: l('Son of Maryam, the Messiah, a servant and messenger of Allah.', 'মারইয়ামের পুত্র, মাসীহ, আল্লাহর বান্দা ও রাসূল।'),
    parts: [
      p('maryam', 'Maryam alone', 'একা মারইয়াম', 'An angel came to Maryam in human form with news of a pure son. “How, when no man has touched me?” “It is easy for Me, says your Lord.” In the pain of birth she was given water and fresh dates.', 'মানুষের রূপে ফেরেশতা এসে মারইয়ামকে পবিত্র পুত্রের সুসংবাদ দিলেন। “কীভাবে, কোনো পুরুষ তো আমাকে স্পর্শ করেনি?” “তোমার রব বলেন, এ আমার জন্য সহজ।” প্রসববেদনায় তাঁকে পানি ও তাজা খেজুর দেওয়া হলো।', ['q:19:16-26', 'q:3:45-47'], ['19:20-21']),
      p('cradle', 'The baby speaks', 'দোলনায় কথা', 'When her people accused her, she pointed to the child. He said: “I am the servant of Allah. He has given me the Book and made me a prophet.”', 'লোকেরা দোষ দিলে মারইয়াম শিশুর দিকে ইশারা করলেন। তিনি বললেন: “আমি আল্লাহর বান্দা। তিনি আমাকে কিতাব দিয়েছেন ও নবী বানিয়েছেন।”', ['q:19:27-33'], ['19:30-33']),
      p('signs', 'Signs by Allah’s leave', 'আল্লাহর অনুমতিতে নিদর্শন', 'By Allah’s leave he healed the blind and the leper and gave life to the dead, and he confirmed the Torah. The disciples said, “We are helpers of Allah,” and asked through him for a table from heaven.', 'আল্লাহর অনুমতিতে অন্ধ ও কুষ্ঠরোগী ভালো করতেন, মৃতকে জীবিত করতেন এবং তাওরাতের সত্যতা জানাতেন। হাওয়ারীরা বললেন, “আমরা আল্লাহর সাহায্যকারী”; তাঁর মাধ্যমে তাঁরা আসমানি খাবারের দস্তরখান চাইলেন।', ['q:3:49-52', 'q:5:110-115'], ['3:49']),
      p('raised', 'Raised to Allah', 'আল্লাহর কাছে তুলে নেওয়া', 'They did not kill him or crucify him, though it was made to appear so: Allah raised him to Himself. He will come down before the Last Day and rule with justice.', 'তারা তাঁকে হত্যা করেনি, ক্রুশবিদ্ধও করেনি, তাদের কাছে তেমন মনে হয়েছে মাত্র: আল্লাহ তাঁকে নিজের কাছে তুলে নিয়েছেন। কিয়ামতের আগে তিনি নামবেন এবং ন্যায়ের সঙ্গে শাসন করবেন।', ['q:4:157-159', 'bukhari:3448'], ['4:157-158']),
      p('servant', 'What he taught', 'তাঁর শিক্ষা', 'He never told people to worship him. He said: “Allah is my Lord and your Lord, so worship Him.”', 'তিনি কখনো নিজের ইবাদত করতে বলেননি। বলেছেন: “আল্লাহ আমার ও তোমাদের রব, তাঁরই ইবাদত করো।”', ['q:5:116-117', 'q:3:51', 'bukhari:3435'], ['5:117']),
    ],
    lessons: [li('Muslims love Isa and honour his mother; a whole surah carries her name.', 'মুসলিমরা ঈসা আ.-কে ভালোবাসে ও তাঁর মাকে সম্মান করে; একটি পুরো সূরা তাঁর নামে।', ['q:3:42', 'q:19:16'])],
    keywords: ['isa', 'jesus', 'maryam', 'mary', 'messiah', 'ঈসা', 'মারইয়াম', 'মরিয়ম', 'মাসীহ'],
  },
  {
    slug: 'muhammad', n: 25, name: name('Muhammad ﷺ', 'মুহাম্মদ ﷺ', 'محمد ﷺ'), people: l('All of humanity', 'সমগ্র মানবজাতি'),
    blurb: l('The last of the prophets, a mercy to the worlds.', 'শেষ নবী, বিশ্বজগতের জন্য রহমত।'),
    parts: [
      p('foretold', 'Prayed for and foretold', 'যাঁর জন্য দোয়া ও সুসংবাদ', 'Ibrahim and Ismail prayed for a messenger from among the people of Makkah, and Isa gave good news of a messenger after him named Ahmad.', 'ইবরাহীম ও ইসমাঈল আ. মক্কাবাসীর মধ্য থেকে একজন রাসূলের দোয়া করেছিলেন, আর ঈসা আ. তাঁর পরে আহমাদ নামে এক রাসূলের সুসংবাদ দিয়েছিলেন।', ['q:2:129', 'q:61:6'], ['61:6']),
      p('orphan', 'He found you an orphan', 'তিনি তোমাকে এতিম পেয়েছিলেন', 'Allah reminded him: He found you an orphan and gave you shelter, unaware and guided you, in need and enriched you.', 'আল্লাহ তাঁকে মনে করিয়ে দেন: তিনি তোমাকে এতিম পেয়ে আশ্রয় দিয়েছেন, পথ না জানা পেয়ে পথ দেখিয়েছেন, অভাবী পেয়ে অভাবমুক্ত করেছেন।', ['q:93:1-11'], ['93:6-8']),
      p('mercy', 'Mercy to the worlds', 'বিশ্বজগতের রহমত', 'He was sent as a mercy to all people, gentle with those around him, grieving over those who turned away.', 'তিনি সব মানুষের জন্য রহমত হয়ে এসেছেন; আশপাশের মানুষের প্রতি কোমল ছিলেন, যারা মুখ ফেরাত তাদের জন্য ব্যথিত হতেন।', ['q:21:107', 'q:3:159', 'q:9:128', 'q:34:28'], ['21:107', '9:128']),
      p('seal', 'The seal of the prophets', 'নবীদের সমাপ্তি', 'There is no prophet after him. He compared the prophets to a beautiful house missing one brick: “I am that brick, and I am the last of the prophets.”', 'তাঁর পরে কোনো নবী নেই। তিনি নবীদের তুলনা করেছেন এক সুন্দর ঘরের সঙ্গে, যাতে একটি ইট বাকি: “আমিই সেই ইট, আমিই শেষ নবী।”', ['q:33:40', 'bukhari:3535'], ['33:40']),
    ],
    lessons: [li('Loving him means following him.', 'তাঁকে ভালোবাসার অর্থ তাঁকে অনুসরণ করা।', ['q:3:31', 'q:33:21'])],
    keywords: ['muhammad', 'mohammed', 'last prophet', 'seerah', 'মুহাম্মদ', 'মোহাম্মদ', 'শেষ নবী', 'মহানবী'],
  },
]
