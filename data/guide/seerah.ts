import { l, li, links, list, note, quran, sec, text, tool } from './build'
import type { Block, Guide, L, Ref } from './types'

type T = Extract<Block, { t: 'timeline' }>['items'][number]
const at = (id: string, when: L, title: L, en: string, bn: string, refs: Ref[]): T => ({ id, when, title, body: l(en, bn), refs })
const timeline = (...items: T[]): Block => ({ t: 'timeline', items })

export const seerah: Guide[] = [
  {
    slug: 'seerah', cat: 'stories', icon: 'lantern', name: l('The life of the Prophet ﷺ', 'রাসূল ﷺ-এর জীবনী', 'السيرة النبوية'),
    blurb: l('A concise timeline from his birth to his passing, each event with its source.', 'জন্ম থেকে ইন্তেকাল পর্যন্ত সংক্ষিপ্ত ধারাক্রম, প্রতিটি ঘটনার সূত্রসহ।'),
    summary: l('Muhammad ﷺ was born in Makkah around 570 CE, received revelation at forty, called to Allah for thirteen years in Makkah and ten in Madinah, and passed away in 11 AH.', 'মুহাম্মদ ﷺ আনুমানিক ৫৭০ খ্রিস্টাব্দে মক্কায় জন্মগ্রহণ করেন, চল্লিশ বছর বয়সে ওহী পান, মক্কায় তেরো ও মদীনায় দশ বছর আল্লাহর দিকে ডাকেন এবং ১১ হিজরিতে ইন্তেকাল করেন।'),
    meta: {
      en: { title: 'Seerah Timeline: The Life of Prophet Muhammad ﷺ in Order', description: 'A clear timeline of the life of Prophet Muhammad ﷺ: birth, first revelation, Makkah, the Hijrah, Badr, Uhud, Hudaybiyah, the conquest of Makkah, the farewell Hajj, with sources.' },
      bn: { title: 'মহানবী ﷺ-এর জীবনী সংক্ষেপে: জন্ম থেকে ইন্তেকাল, সালভিত্তিক সীরাত', description: 'রাসূল ﷺ-এর জীবনের ধারাক্রম: জন্ম, প্রথম ওহী, মক্কার জীবন, হিজরত, বদর, উহুদ, খন্দক, হুদাইবিয়া, মক্কা বিজয়, বিদায় হজ ও ইন্তেকাল, কুরআন ও সহীহ হাদিসের সূত্রসহ।' },
    },
    keywords: ['seerah', 'prophet muhammad biography', 'hijrah', 'badr', 'uhud', 'সীরাত', 'নবীজির জীবনী', 'মহানবীর জীবনী', 'হিজরত', 'বদর', 'উহুদ', 'বিদায় হজ', 'السيرة'],
    sections: [
      sec('early', l('Before prophethood', 'নবুওয়াতের আগে', 'قبل البعثة'),
        timeline(
          at('birth', l('c. 570 CE', 'আনু. ৫৭০ খ্রি.'), l('Birth in Makkah', 'মক্কায় জন্ম'), 'He was born on a Monday into Banu Hashim of Quraysh. The year is known as the Year of the Elephant; historians differ over the exact date. His father Abdullah had already died.', 'কুরাইশের বনু হাশিম গোত্রে সোমবারে জন্ম। বছরটি হস্তীর বছর নামে পরিচিত; সঠিক তারিখ নিয়ে ইতিহাসবিদদের মতভেদ আছে। বাবা আবদুল্লাহ আগেই ইন্তেকাল করেছিলেন।', ['muslim:1162', 'muslim:2276', 'q:105:1-5', 'q:93:6']),
          at('orphan', l('Childhood', 'শৈশব'), l('An orphan in Allah’s care', 'আল্লাহর হেফাজতে এতিম'), 'His mother Aminah died when he was about six, then his grandfather, and his uncle Abu Talib raised him. He herded sheep for the people of Makkah.', 'ছয় বছর বয়সের দিকে মা আমিনা, তারপর দাদা ইন্তেকাল করেন; চাচা আবু তালিব তাঁকে লালন করেন। তিনি মক্কাবাসীর ভেড়া চরাতেন।', ['q:93:6-8', 'bukhari:2262']),
          at('khadijah', l('c. 595', 'আনু. ৫৯৫'), l('Marriage to Khadijah', 'খাদিজা রা.-কে বিয়ে'), 'Known for his honesty in trade, he married Khadijah. He never stopped speaking of her after she died.', 'ব্যবসায় সততার জন্য পরিচিত ছিলেন; খাদিজা রা.-কে বিয়ে করেন। তাঁর মৃত্যুর পরও তিনি সব সময় তাঁর কথা বলতেন।', ['bukhari:3818', 'bukhari:3820']),
        )),
      sec('makkah', l('Makkah: thirteen years', 'মক্কা: তেরো বছর', 'العهد المكي'),
        quran('96:1-5'),
        timeline(
          at('revelation', l('610', '৬১০'), l('The first revelation', 'প্রথম ওহী'), 'At forty, in the cave of Hira, Jibril came with “Read, in the name of your Lord”. He returned trembling to Khadijah, who comforted him.', 'চল্লিশ বছর বয়সে হেরা গুহায় জিবরীল আ. “পড়ুন আপনার রবের নামে” নিয়ে আসেন। তিনি কাঁপতে কাঁপতে খাদিজা রা.-এর কাছে ফেরেন; তিনি সান্ত্বনা দেন।', ['bukhari:3', 'bukhari:3851']),
          at('call', l('613', '৬১৩'), l('The open call', 'প্রকাশ্য দাওয়াত'), 'He climbed Safa and called the clans of Quraysh to Allah. Mockery and persecution followed.', 'সাফা পাহাড়ে উঠে কুরাইশের গোত্রগুলোকে আল্লাহর দিকে ডাকেন। এরপর উপহাস ও নির্যাতন শুরু হয়।', ['bukhari:4770', 'q:26:214', 'q:15:94']),
          at('abyssinia', l('615', '৬১৫'), l('Refuge in Abyssinia', 'হাবশায় আশ্রয়'), 'Muslims sought safety with the just king, the Negus, who later believed.', 'মুসলিমরা ন্যায়পরায়ণ বাদশাহ নাজ্জাশীর কাছে আশ্রয় নেন; পরে তিনি ঈমান আনেন।', ['bukhari:3872', 'bukhari:1245']),
          at('taif', l('c. 619', 'আনু. ৬১৯'), l('The year of sorrow, and Ta’if', 'শোকের বছর ও তায়েফ'), 'Khadijah and Abu Talib died. Rejected at Ta’if, he was offered the destruction of its people and refused, hoping their children would worship Allah.', 'খাদিজা রা. ও আবু তালিব মারা যান। তায়েফে প্রত্যাখ্যাত হলে সেখানকার মানুষকে ধ্বংসের প্রস্তাব আসে; তিনি ফিরিয়ে দেন, এই আশায় যে তাদের সন্তানরা আল্লাহর ইবাদত করবে।', ['bukhari:3231', 'bukhari:3884']),
          at('miraj', l('c. 621', 'আনু. ৬২১'), l('The Night Journey and the Ascension', 'ইসরা ও মিরাজ'), 'He was taken from Makkah to Jerusalem and up through the heavens, where the five prayers were given.', 'মক্কা থেকে বাইতুল মাকদিস ও সেখান থেকে আসমানে নেওয়া হয়; সেখানে পাঁচ ওয়াক্ত নামাজ ফরজ হয়।', ['q:17:1', 'bukhari:3887', 'bukhari:349', 'q:53:13-18']),
          at('aqabah', l('621–622', '৬২১–৬২২'), l('The pledge of Aqabah', 'আকাবার বাইয়াত'), 'People of Yathrib pledged to worship Allah alone and to protect him.', 'ইয়াসরিবের মানুষ এক আল্লাহর ইবাদত ও তাঁকে রক্ষার অঙ্গীকার করেন।', ['bukhari:3892']),
        )),
      sec('madinah', l('Madinah: ten years', 'মদীনা: দশ বছর', 'العهد المدني'),
        timeline(
          at('hijrah', l('1 AH / 622', '১ হি. / ৬২২'), l('The Hijrah', 'হিজরত'), 'With Abu Bakr he hid in the cave of Thawr and reached Madinah, built the mosque and joined the Emigrants and the Helpers as brothers. The Muslim calendar begins here.', 'আবু বকর রা.-এর সঙ্গে সাওর গুহায় আত্মগোপন করে মদীনায় পৌঁছান, মসজিদ নির্মাণ করেন এবং মুহাজির-আনসারকে ভাই বানিয়ে দেন। এখান থেকেই হিজরি সন শুরু।', ['q:9:40', 'bukhari:3905', 'bukhari:3906', 'q:59:9']),
          at('badr', l('2 AH / 624', '২ হি. / ৬২৪'), l('Badr', 'বদর'), 'A little over three hundred poorly armed Muslims met an army of around a thousand, and Allah gave them victory. That year the qibla changed to the Ka‘bah and fasting Ramadan became obligatory.', 'তিনশর কিছু বেশি স্বল্প-অস্ত্রধারী মুসলিম প্রায় এক হাজার সৈন্যের মুখোমুখি হন; আল্লাহ বিজয় দেন। সে বছর কিবলা কাবার দিকে ফেরে ও রমজানের রোজা ফরজ হয়।', ['q:3:123', 'bukhari:3953', 'muslim:1763', 'q:2:144', 'q:2:185']),
          at('uhud', l('3 AH / 625', '৩ হি. / ৬২৫'), l('Uhud', 'উহুদ'), 'Archers left their post against his order and victory turned to loss. Seventy Companions fell, among them his uncle Hamzah.', 'তীরন্দাজরা তাঁর নির্দেশের বিপরীতে জায়গা ছাড়লে বিজয় ক্ষতিতে বদলে যায়। সত্তর জন সাহাবী শহীদ হন, তাঁদের মধ্যে চাচা হামযা রা.।', ['q:3:152', 'bukhari:4043', 'bukhari:4072']),
          at('trench', l('5 AH / 627', '৫ হি. / ৬২৭'), l('The Trench', 'খন্দক'), 'Ten thousand besieged Madinah. The Muslims dug a trench, hungry and cold, and the armies left without a battle.', 'দশ হাজার সৈন্য মদীনা অবরোধ করে। ক্ষুধা ও শীতে মুসলিমরা পরিখা খনন করেন; বাহিনীগুলো যুদ্ধ ছাড়াই ফিরে যায়।', ['q:33:9-11', 'bukhari:4101']),
          at('hudaybiyah', l('6 AH / 628', '৬ হি. / ৬২৮'), l('The treaty of Hudaybiyah', 'হুদাইবিয়ার সন্ধি'), 'Stopped from Umrah, he accepted a truce on terms that seemed hard. The Quran called it a clear victory.', 'ওমরাহতে বাধা পেয়ে আপাত কঠিন শর্তে সন্ধি মেনে নেন। কুরআন একে স্পষ্ট বিজয় বলেছে।', ['q:48:1', 'bukhari:2731']),
          at('letters', l('7 AH / 628–629', '৭ হি. / ৬২৮–৬২৯'), l('Letters to kings, and Khaybar', 'রাজাদের কাছে চিঠি ও খাইবার'), 'He wrote to Heraclius and other rulers inviting them to Islam.', 'হিরাক্লিয়াস ও অন্য শাসকদের ইসলামের দাওয়াত দিয়ে চিঠি পাঠান।', ['bukhari:7', 'bukhari:4210']),
          at('conquest', l('8 AH / 630', '৮ হি. / ৬৩০'), l('The conquest of Makkah', 'মক্কা বিজয়'), 'He entered his city with ten thousand, head bowed, cleared the Ka‘bah of 360 idols and gave its people safety.', 'দশ হাজার সাহাবীসহ বিনয়ের সঙ্গে নিজের শহরে ঢোকেন, কাবা থেকে ৩৬০টি মূর্তি সরান এবং মক্কাবাসীকে নিরাপত্তা দেন।', ['bukhari:4276', 'bukhari:4280', 'bukhari:4287', 'q:110:1-3']),
          at('tabuk', l('9 AH / 630', '৯ হি. / ৬৩০'), l('Tabuk', 'তাবুক'), 'A long march in great heat. Three believers who stayed behind told the truth and were forgiven.', 'প্রচণ্ড গরমে দীর্ঘ অভিযান। পেছনে থেকে যাওয়া তিন মুমিন সত্য স্বীকার করেন এবং ক্ষমা পান।', ['q:9:117-118', 'bukhari:4418']),
          at('farewell', l('10 AH / 632', '১০ হি. / ৬৩২'), l('The farewell Hajj', 'বিদায় হজ'), 'He declared life, property and honour sacred, and the ayah “Today I have perfected your religion for you” came down at Arafah.', 'তিনি মানুষের জীবন, সম্পদ ও সম্মান পবিত্র ঘোষণা করেন; আরাফায় নাযিল হয় “আজ আমি তোমাদের দ্বীন পূর্ণ করলাম”।', ['muslim:1218', 'bukhari:1741', 'q:5:3', 'bukhari:45']),
          at('passing', l('11 AH / 632', '১১ হি. / ৬৩২'), l('His passing', 'ইন্তেকাল'), 'He passed away in Aishah’s home at sixty-three, on a Monday, saying “with the highest companions”. Abu Bakr told the people: “Whoever worshipped Muhammad, Muhammad has died; whoever worships Allah, Allah is alive and does not die.”', 'তেষট্টি বছর বয়সে সোমবার আয়েশা রা.-এর ঘরে “সর্বোচ্চ বন্ধুর সঙ্গে” বলতে বলতে ইন্তেকাল করেন। আবু বকর রা. বলেন: “যে মুহাম্মদের ইবাদত করত, মুহাম্মদ মারা গেছেন; যে আল্লাহর ইবাদত করে, আল্লাহ চিরঞ্জীব, তাঁর মৃত্যু নেই।”', ['bukhari:4449', 'bukhari:4454', 'bukhari:4466', 'q:3:144']),
        ),
        note('Dates before the Hijrah, and some after it, come from historians and are approximate. The events themselves are sourced beside each entry.', 'হিজরতের আগের তারিখ এবং পরের কিছু তারিখ ইতিহাসবিদদের হিসাব, তাই আনুমানিক। ঘটনাগুলোর সূত্র পাশেই দেওয়া আছে।')),
      sec('character', l('What he was like', 'তিনি যেমন ছিলেন', 'شمائله'),
        quran('33:21', '9:128'),
        list(
          li('Aishah said his character was the Quran.', 'আয়েশা রা. বলেছেন, তাঁর চরিত্র ছিল কুরআন।', ['muslim:746']),
          li('He was the most generous of people, and most generous in Ramadan.', 'তিনি ছিলেন সবচেয়ে দানশীল, রমজানে আরও বেশি।', ['bukhari:6']),
          li('At home he helped his family with their work, and went out when it was time to pray.', 'ঘরে তিনি পরিবারের কাজে সাহায্য করতেন, নামাজের সময় হলে বেরিয়ে যেতেন।', ['bukhari:676']),
          li('Anas served him for ten years and never once heard “uff” from him.', 'আনাস রা. দশ বছর তাঁর সেবা করেছেন, কখনো “উফ” শোনেননি।', ['bukhari:6038']),
          li('He never took revenge for himself.', 'নিজের জন্য কখনো প্রতিশোধ নেননি।', ['bukhari:3560']),
        ),
        text('Read his story with love, and send blessings on him: whoever does so once, Allah sends blessings on him ten times.', 'ভালোবাসা নিয়ে তাঁর জীবন পড়ুন এবং দরূদ পাঠান: যে একবার দরূদ পড়ে, আল্লাহ তার ওপর দশবার রহমত পাঠান।', ['muslim:408', 'q:33:56']),
        links({ href: '/guide/prophets', icon: 'lantern', label: l('Stories of the prophets', 'নবীদের কাহিনী', 'قصص الأنبياء') }, { href: '/dua/dua-durood-ibrahimiyya', icon: 'dua', label: l('Durood Ibrahim', 'দরূদে ইবরাহীম', 'الصلاة الإبراهيمية') }, tool.hadith)),
    ],
    faqs: [
      { q: l('When was the Prophet ﷺ born?', 'রাসূল ﷺ-এর জন্ম কবে?'), a: l('On a Monday (Sahih Muslim 1162), in Rabi‘ al-Awwal around 570 CE. Historians differ on the day of the month; 12 Rabi‘ al-Awwal is the best known.', 'সোমবার (সহীহ মুসলিম ১১৬২), আনুমানিক ৫৭০ খ্রিস্টাব্দের রবিউল আউয়াল মাসে। তারিখ নিয়ে মতভেদ আছে; ১২ রবিউল আউয়াল সবচেয়ে প্রসিদ্ধ।') },
      { q: l('How old was he when he passed away?', 'ইন্তেকালের সময় তাঁর বয়স কত ছিল?'), a: l('Sixty-three (Sahih al-Bukhari 4466).', 'তেষট্টি বছর (সহীহ বুখারী ৪৪৬৬)।') },
    ],
    related: ['new-muslim', 'hajj', 'daily-sunnahs'],
  },
]
