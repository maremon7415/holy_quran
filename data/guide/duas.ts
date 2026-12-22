import { l } from './build'
import type { GuideDua, Ref } from './types'

/**
 * Duas said at particular steps of the guides and not already on /dua. Arabic is copied from the cited hadith in the library
 * (scripts/check-guide-refs.mjs checks it phrase by phrase); Quran duas only name the ayah. Blocks may also name an existing
 * /dua/{slug}: `resolveDua` in lib/guide/duas.ts looks in both places.
 */
export const guideDuas: GuideDua[] = [
  {
    id: 'shahadah', title: l('The Shahadah', 'কালেমা শাহাদাত', 'الشهادتان'),
    ar: 'أَشْهَدُ أَنْ لاَ إِلَهَ إِلاَّ اللَّهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ',
    tlBn: 'আশহাদু আল লা ইলাহা ইল্লাল্লাহ, ওয়া আশহাদু আন্না মুহাম্মাদার রাসূলুল্লাহ', tl: 'Ashhadu an la ilaha illallah, wa ashhadu anna Muhammadar rasulullah',
    meaning: l('I bear witness that there is no god but Allah, and I bear witness that Muhammad is the Messenger of Allah.', 'আমি সাক্ষ্য দিচ্ছি যে আল্লাহ ছাড়া কোনো ইলাহ নেই এবং আমি সাক্ষ্য দিচ্ছি যে মুহাম্মাদ আল্লাহর রাসূল।'), refs: ['bukhari:4372'],
  },
  {
    id: 'talbiyah', title: l('Talbiyah', 'তালবিয়া', 'التلبية'),
    ar: 'لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ، لَبَّيْكَ لاَ شَرِيكَ لَكَ لَبَّيْكَ، إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ، لاَ شَرِيكَ لَكَ',
    tlBn: 'লাব্বাইকা আল্লাহুম্মা লাব্বাইক, লাব্বাইকা লা শারীকা লাকা লাব্বাইক, ইন্নাল হামদা ওয়ান নি‘মাতা লাকা ওয়াল মুলক, লা শারীকা লাক', tl: 'Labbayka Allahumma labbayk, labbayka la sharika laka labbayk, innal-hamda wan-ni‘mata laka wal-mulk, la sharika lak',
    meaning: l('Here I am, O Allah, here I am. Here I am, You have no partner, here I am. Praise, blessing and sovereignty are Yours; You have no partner.', 'আমি হাজির, হে আল্লাহ, আমি হাজির। আমি হাজির, আপনার কোনো শরিক নেই, আমি হাজির। সমস্ত প্রশংসা, নেয়ামত ও রাজত্ব আপনারই; আপনার কোনো শরিক নেই।'), refs: ['bukhari:1549'],
  },
  { id: 'between-corners', title: l('Between the Yemeni Corner and the Black Stone', 'রুকনে ইয়ামানি ও হাজরে আসওয়াদের মাঝে', 'بين الركنين'), quran: '2:201', refs: ['q:2:201', 'abudawud:1892'], slug: 'rabbana-atina-fid-dunya-hasanah', note: l('The words “Rabbana atina” to the end of the ayah.', 'আয়াতের “রাব্বানা আতিনা” থেকে শেষ পর্যন্ত।') },
  { id: 'maqam', title: l('On reaching Maqam Ibrahim', 'মাকামে ইবরাহীমে পৌঁছে', 'عند مقام إبراهيم'), quran: '2:125', refs: ['q:2:125', 'muslim:1218'], note: l('The Prophet ﷺ recited the part “and take the standing place of Ibrahim as a place of prayer”.', 'রাসূল ﷺ আয়াতের “তোমরা মাকামে ইবরাহীমকে নামাজের জায়গা বানাও” অংশটি পড়েছিলেন।') },
  { id: 'safa-ayah', title: l('On approaching Safa, once', 'সাফার কাছে পৌঁছে, একবার', 'عند الدنو من الصفا'), quran: '2:158', refs: ['q:2:158', 'muslim:1218'], note: l('Recited at the start of the first round only, not at every round.', 'শুধু প্রথম চক্করের শুরুতে পড়া হয়, প্রতি চক্করে নয়।') },
  {
    id: 'safa-dhikr', title: l('On Safa and on Marwah', 'সাফা ও মারওয়ায় দাঁড়িয়ে', 'على الصفا والمروة'),
    ar: 'لاَ إِلَهَ إِلاَّ اللَّهُ وَحْدَهُ لاَ شَرِيكَ لَهُ لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَىْءٍ قَدِيرٌ لاَ إِلَهَ إِلاَّ اللَّهُ وَحْدَهُ أَنْجَزَ وَعْدَهُ وَنَصَرَ عَبْدَهُ وَهَزَمَ الأَحْزَابَ وَحْدَهُ',
    tlBn: 'লা ইলাহা ইল্লাল্লাহু ওয়াহদাহু লা শারীকা লাহ, লাহুল মুলকু ওয়া লাহুল হামদু ওয়া হুয়া আলা কুল্লি শাইয়িন কাদীর। লা ইলাহা ইল্লাল্লাহু ওয়াহদাহু, আনজাযা ওয়া‘দাহু, ওয়া নাসারা আবদাহু, ওয়া হাযামাল আহযাবা ওয়াহদাহ', tl: 'La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu wa huwa ‘ala kulli shay’in qadir. La ilaha illallahu wahdah, anjaza wa‘dah, wa nasara ‘abdah, wa hazamal-ahzaba wahdah',
    meaning: l('There is no god but Allah alone, without partner. His is the dominion and His is the praise, and He has power over everything. There is no god but Allah alone; He fulfilled His promise, helped His servant and defeated the confederates alone.', 'আল্লাহ ছাড়া কোনো ইলাহ নেই, তিনি এক, তাঁর কোনো শরিক নেই। রাজত্ব ও প্রশংসা তাঁরই এবং তিনি সবকিছুর ওপর ক্ষমতাবান। আল্লাহ ছাড়া কোনো ইলাহ নেই, তিনি এক; তিনি তাঁর ওয়াদা পূর্ণ করেছেন, তাঁর বান্দাকে সাহায্য করেছেন এবং একাই সব দলকে পরাজিত করেছেন।'),
    refs: ['muslim:1218'], note: l('He ﷺ said it three times and made his own dua in between.', 'রাসূল ﷺ এটি তিনবার বলেছেন এবং মাঝে মাঝে দোয়া করেছেন।'),
  },
  {
    id: 'arafah-dhikr', title: l('The best words of the Day of Arafah', 'আরাফার দিনের শ্রেষ্ঠ বাক্য', 'خير ما قيل يوم عرفة'),
    ar: 'لاَ إِلَهَ إِلاَّ اللَّهُ وَحْدَهُ لاَ شَرِيكَ لَهُ لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    tlBn: 'লা ইলাহা ইল্লাল্লাহু ওয়াহদাহু লা শারীকা লাহ, লাহুল মুলকু ওয়া লাহুল হামদু ওয়া হুয়া আলা কুল্লি শাইয়িন কাদীর', tl: 'La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu wa huwa ‘ala kulli shay’in qadir',
    meaning: l('There is no god but Allah alone, without partner. His is the dominion and His is the praise, and He has power over everything.', 'আল্লাহ ছাড়া কোনো ইলাহ নেই, তিনি এক, তাঁর কোনো শরিক নেই। রাজত্ব ও প্রশংসা তাঁরই এবং তিনি সবকিছুর ওপর ক্ষমতাবান।'), refs: ['tirmidhi:3585'],
  },
  {
    id: 'takbir-tashriq', title: l('Takbir of the days of Eid', 'তাকবীরে তাশরীক', 'تكبير التشريق'),
    ar: 'اللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ، لَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ، وَلِلَّهِ الْحَمْدُ',
    tlBn: 'আল্লাহু আকবার আল্লাহু আকবার, লা ইলাহা ইল্লাল্লাহু ওয়াল্লাহু আকবার, আল্লাহু আকবার ওয়া লিল্লাহিল হামদ', tl: 'Allahu akbar, Allahu akbar, la ilaha illallah, wallahu akbar, Allahu akbar, wa lillahil-hamd',
    meaning: l('Allah is the Greatest, Allah is the Greatest. There is no god but Allah. Allah is the Greatest, Allah is the Greatest, and all praise is for Allah.', 'আল্লাহ সর্বমহান, আল্লাহ সর্বমহান। আল্লাহ ছাড়া কোনো ইলাহ নেই। আল্লাহ সর্বমহান, আল্লাহ সর্বমহান এবং সকল প্রশংসা আল্লাহর।'),
    refs: ['q:2:185', 'q:2:203'], note: l('The Quran commands the takbir; this wording is reported from the Companion Ibn Mas‘ud (Musannaf Ibn Abi Shaybah), not from the Prophet ﷺ himself.', 'তাকবীরের নির্দেশ কুরআনে আছে; এই শব্দগুলো সাহাবী ইবনে মাসঊদ রা. থেকে বর্ণিত (মুসান্নাফ ইবনে আবি শাইবা), সরাসরি রাসূল ﷺ থেকে নয়।'),
  },
  {
    id: 'istikhara', title: l('Dua of istikhara', 'ইস্তিখারার দোয়া', 'دعاء الاستخارة'),
    ar: 'اللَّهُمَّ إِنِّي أَسْتَخِيرُكَ بِعِلْمِكَ وَأَسْتَقْدِرُكَ بِقُدْرَتِكَ، وَأَسْأَلُكَ مِنْ فَضْلِكَ الْعَظِيمِ، فَإِنَّكَ تَقْدِرُ وَلاَ أَقْدِرُ وَتَعْلَمُ وَلاَ أَعْلَمُ وَأَنْتَ عَلاَّمُ الْغُيُوبِ، اللَّهُمَّ إِنْ كُنْتَ تَعْلَمُ أَنَّ هَذَا الأَمْرَ خَيْرٌ لِي فِي دِينِي وَمَعَاشِي وَعَاقِبَةِ أَمْرِي، فَاقْدُرْهُ لِي وَيَسِّرْهُ لِي ثُمَّ بَارِكْ لِي فِيهِ، وَإِنْ كُنْتَ تَعْلَمُ أَنَّ هَذَا الأَمْرَ شَرٌّ لِي فِي دِينِي وَمَعَاشِي وَعَاقِبَةِ أَمْرِي، فَاصْرِفْهُ عَنِّي وَاصْرِفْنِي عَنْهُ، وَاقْدُرْ لِي الْخَيْرَ حَيْثُ كَانَ ثُمَّ أَرْضِنِي',
    tlBn: 'আল্লাহুম্মা ইন্নী আস্তাখীরুকা বি‘ইলমিকা ওয়া আস্তাকদিরুকা বিকুদরাতিকা, ওয়া আসআলুকা মিন ফাদলিকাল আযীম। ফাইন্নাকা তাকদিরু ওয়া লা আকদিরু, ওয়া তা‘লামু ওয়া লা আ‘লামু, ওয়া আনতা আল্লামুল গুয়ূব। আল্লাহুম্মা ইন কুনতা তা‘লামু আন্না হাযাল আমরা খাইরুল লী ফী দীনী ওয়া মা‘আশী ওয়া আকিবাতি আমরী, ফাকদুরহু লী ওয়া ইয়াসসিরহু লী, সুম্মা বারিক লী ফীহ। ওয়া ইন কুনতা তা‘লামু আন্না হাযাল আমরা শাররুল লী ফী দীনী ওয়া মা‘আশী ওয়া আকিবাতি আমরী, ফাসরিফহু আন্নী ওয়াসরিফনী আনহু, ওয়াকদুর লিয়াল খাইরা হাইসু কানা, সুম্মা আরদিনী',
    tl: 'Allahumma inni astakhiruka bi‘ilmika wa astaqdiruka biqudratika, wa as’aluka min fadlikal-‘azim. Fa innaka taqdiru wa la aqdiru, wa ta‘lamu wa la a‘lamu, wa anta ‘allamul-ghuyub. Allahumma in kunta ta‘lamu anna hadhal-amra khayrun li fi dini wa ma‘ashi wa ‘aqibati amri, faqdurhu li wa yassirhu li thumma barik li fih. Wa in kunta ta‘lamu anna hadhal-amra sharrun li fi dini wa ma‘ashi wa ‘aqibati amri, fasrifhu ‘anni wasrifni ‘anhu, waqdur liyal-khayra haythu kana thumma ardini',
    meaning: l('O Allah, I ask You to choose for me by Your knowledge and to enable me by Your power, and I ask You of Your immense favour. You are able and I am not, You know and I do not, and You are the Knower of the unseen. O Allah, if You know that this matter is good for me in my religion, my livelihood and the outcome of my affairs, then decree it for me, make it easy for me and bless me in it. And if You know that this matter is bad for me in my religion, my livelihood and the outcome of my affairs, then turn it away from me and turn me away from it, decree good for me wherever it may be, and make me content with it.', 'হে আল্লাহ, আমি আপনার জ্ঞানের মাধ্যমে আপনার কাছে কল্যাণ চাই, আপনার ক্ষমতার মাধ্যমে শক্তি চাই এবং আপনার মহান অনুগ্রহ চাই। আপনি ক্ষমতা রাখেন, আমি রাখি না; আপনি জানেন, আমি জানি না; আপনি অদৃশ্যের মহাজ্ঞানী। হে আল্লাহ, আপনি যদি জানেন যে এই কাজ আমার দ্বীন, জীবিকা ও শেষ পরিণামের জন্য কল্যাণকর, তবে তা আমার জন্য নির্ধারণ করুন, সহজ করুন এবং তাতে বরকত দিন। আর যদি জানেন যে এই কাজ আমার দ্বীন, জীবিকা ও শেষ পরিণামের জন্য ক্ষতিকর, তবে তা আমার থেকে এবং আমাকে তা থেকে ফিরিয়ে দিন, যেখানেই কল্যাণ থাকুক তা আমার জন্য নির্ধারণ করুন এবং আমাকে তাতে সন্তুষ্ট করুন।'),
    refs: ['bukhari:1166'], note: l('Name your need at “hadhal-amra” (this matter), or keep it in mind.', '“হাযাল আমরা” (এই কাজ) বলার সময় প্রয়োজনটির নাম বলুন বা মনে মনে ভাবুন।'),
  },
  {
    id: 'after-witr', title: l('After the salam of witr', 'বিতরের সালামের পর', 'بعد سلام الوتر'), ar: 'سُبْحَانَ الْمَلِكِ الْقُدُّوسِ', tlBn: 'সুবহানাল মালিকিল কুদ্দূস', tl: 'Subhanal-Malikil-Quddus',
    meaning: l('Glory be to the King, the Most Holy.', 'মহাপবিত্র বাদশাহর পবিত্রতা ঘোষণা করছি।'), refs: ['abudawud:1430'],
  },
  {
    id: 'calamity', title: l('When loss strikes', 'মৃত্যু বা বিপদের খবরে', 'عند المصيبة'),
    ar: 'إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ اللَّهُمَّ أْجُرْنِي فِي مُصِيبَتِي وَأَخْلِفْ لِي خَيْرًا مِنْهَا',
    tlBn: 'ইন্না লিল্লাহি ওয়া ইন্না ইলাইহি রাজিঊন। আল্লাহুম্মা’জুরনী ফী মুসীবাতী ওয়া আখলিফ লী খাইরাম মিনহা', tl: 'Inna lillahi wa inna ilayhi raji‘un. Allahumma’jurni fi musibati wa akhlif li khayran minha',
    meaning: l('We belong to Allah and to Him we return. O Allah, reward me in my loss and give me something better in its place.', 'আমরা আল্লাহরই এবং তাঁর কাছেই ফিরে যাব। হে আল্লাহ, আমার এই বিপদে আমাকে প্রতিদান দিন এবং এর চেয়ে উত্তম কিছু দিন।'), refs: ['muslim:918', 'q:2:156'],
  },
  {
    id: 'janazah-common', title: l('Dua in the janazah prayer (adult)', 'জানাজার দোয়া (প্রাপ্তবয়স্ক)', 'دعاء صلاة الجنازة'),
    ar: 'اللَّهُمَّ اغْفِرْ لِحَيِّنَا وَمَيِّتِنَا وَشَاهِدِنَا وَغَائِبِنَا وَصَغِيرِنَا وَكَبِيرِنَا وَذَكَرِنَا وَأُنْثَانَا، اللَّهُمَّ مَنْ أَحْيَيْتَهُ مِنَّا فَأَحْيِهِ عَلَى الإِسْلاَمِ وَمَنْ تَوَفَّيْتَهُ مِنَّا فَتَوَفَّهُ عَلَى الإِيمَانِ',
    tlBn: 'আল্লাহুম্মাগফির লিহাইয়িনা ওয়া মাইয়িতিনা, ওয়া শাহিদিনা ওয়া গাইবিনা, ওয়া সাগীরিনা ওয়া কাবীরিনা, ওয়া যাকারিনা ওয়া উনসানা। আল্লাহুম্মা মান আহইয়াইতাহু মিন্না ফাআহয়িহী আলাল ইসলাম, ওয়া মান তাওয়াফফাইতাহু মিন্না ফাতাওয়াফফাহু আলাল ঈমান', tl: 'Allahummaghfir lihayyina wa mayyitina, wa shahidina wa gha’ibina, wa saghirina wa kabirina, wa dhakarina wa unthana. Allahumma man ahyaytahu minna fa’ahyihi ‘alal-Islam, wa man tawaffaytahu minna fatawaffahu ‘alal-iman',
    meaning: l('O Allah, forgive our living and our dead, those present and those absent, our young and our old, our men and our women. O Allah, whoever You keep alive among us, keep him alive upon Islam, and whoever You take from us, take him upon faith.', 'হে আল্লাহ, আমাদের জীবিত ও মৃত, উপস্থিত ও অনুপস্থিত, ছোট ও বড়, পুরুষ ও নারী সবাইকে ক্ষমা করুন। হে আল্লাহ, আমাদের মধ্যে যাকে জীবিত রাখেন তাকে ইসলামের ওপর জীবিত রাখুন, আর যাকে মৃত্যু দেন তাকে ঈমানের ওপর মৃত্যু দিন।'), refs: ['tirmidhi:1024'],
  },
  {
    id: 'janazah-muslim', title: l('A longer dua for the deceased', 'মৃতের জন্য আরেকটি দোয়া', 'دعاء آخر للميت'),
    ar: 'اللَّهُمَّ اغْفِرْ لَهُ وَارْحَمْهُ وَعَافِهِ وَاعْفُ عَنْهُ وَأَكْرِمْ نُزُلَهُ وَوَسِّعْ مُدْخَلَهُ وَاغْسِلْهُ بِالْمَاءِ وَالثَّلْجِ وَالْبَرَدِ وَنَقِّهِ مِنَ الْخَطَايَا كَمَا نَقَّيْتَ الثَّوْبَ الأَبْيَضَ مِنَ الدَّنَسِ وَأَبْدِلْهُ دَارًا خَيْرًا مِنْ دَارِهِ وَأَهْلاً خَيْرًا مِنْ أَهْلِهِ وَزَوْجًا خَيْرًا مِنْ زَوْجِهِ وَأَدْخِلْهُ الْجَنَّةَ وَأَعِذْهُ مِنْ عَذَابِ الْقَبْرِ',
    tlBn: 'আল্লাহুম্মাগফির লাহু ওয়ারহামহু, ওয়া আফিহী ওয়া‘ফু আনহু, ওয়া আকরিম নুযুলাহু, ওয়া ওয়াসসি‘ মুদখালাহু, ওয়াগসিলহু বিল মাই ওয়াস সালজি ওয়াল বারাদ, ওয়া নাক্কিহী মিনাল খাতায়া কামা নাক্কাইতাস সাওবাল আবইয়াদা মিনাদ দানাস, ওয়া আবদিলহু দারান খাইরাম মিন দারিহী, ওয়া আহলান খাইরাম মিন আহলিহী, ওয়া যাওজান খাইরাম মিন যাওজিহী, ওয়া আদখিলহুল জান্নাতা ওয়া আ‘ইযহু মিন আযাবিল কাবর', tl: 'Allahummaghfir lahu warhamhu, wa ‘afihi wa‘fu ‘anhu, wa akrim nuzulahu, wa wassi‘ mudkhalahu, waghsilhu bil-ma’i wath-thalji wal-barad, wa naqqihi minal-khataya kama naqqaytath-thawbal-abyada minad-danas, wa abdilhu daran khayran min darihi, wa ahlan khayran min ahlihi, wa zawjan khayran min zawjihi, wa adkhilhul-jannata wa a‘idhhu min ‘adhabil-qabr',
    meaning: l('O Allah, forgive him and have mercy on him, keep him safe and pardon him, honour his reception and widen his entrance, wash him with water, snow and hail, cleanse him of sins as You cleanse a white garment of dirt, give him a home better than his home, a family better than his family and a spouse better than his spouse, admit him to Paradise and protect him from the punishment of the grave.', 'হে আল্লাহ, তাকে ক্ষমা ও দয়া করুন, নিরাপদ রাখুন ও মাফ করুন, তার আতিথেয়তা সম্মানজনক করুন, তার প্রবেশের জায়গা প্রশস্ত করুন, তাকে পানি, বরফ ও শিলা দিয়ে ধুয়ে দিন, গুনাহ থেকে এমনভাবে পরিষ্কার করুন যেমন সাদা কাপড় ময়লা থেকে পরিষ্কার করেন, তাকে তার ঘরের চেয়ে উত্তম ঘর, পরিবারের চেয়ে উত্তম পরিবার ও সঙ্গীর চেয়ে উত্তম সঙ্গী দিন, জান্নাতে প্রবেশ করান এবং কবরের আযাব থেকে রক্ষা করুন।'), refs: ['muslim:963'],
  },
  {
    id: 'into-grave', title: l('When lowering the body into the grave', 'কবরে নামানোর সময়', 'عند وضع الميت في القبر'), ar: 'بِسْمِ اللَّهِ وَعَلَى سُنَّةِ رَسُولِ اللَّهِ', tlBn: 'বিসমিল্লাহি ওয়া আলা সুন্নাতি রাসূলিল্লাহ', tl: 'Bismillahi wa ‘ala sunnati rasulillah',
    meaning: l('In the name of Allah and upon the way of the Messenger of Allah.', 'আল্লাহর নামে এবং রাসূলুল্লাহর সুন্নতের ওপর।'), refs: ['abudawud:3213'], note: l('Another authentic wording has “millati” in place of “sunnati” (Tirmidhi 1046).', 'অন্য সহীহ বর্ণনায় “সুন্নাতি”র জায়গায় “মিল্লাতি” আছে (তিরমিযী ১০৪৬)।'),
  },
  {
    id: 'visiting-graves', title: l('Greeting the people of the graves', 'কবর যিয়ারতের দোয়া', 'دعاء زيارة القبور'),
    ar: 'السَّلاَمُ عَلَيْكُمْ أَهْلَ الدِّيَارِ مِنَ الْمُؤْمِنِينَ وَالْمُسْلِمِينَ وَإِنَّا إِنْ شَاءَ اللَّهُ لَلاَحِقُونَ أَسْأَلُ اللَّهَ لَنَا وَلَكُمُ الْعَافِيَةَ',
    tlBn: 'আসসালামু আলাইকুম আহলাদ দিয়ারি মিনাল মু’মিনীনা ওয়াল মুসলিমীন, ওয়া ইন্না ইনশাআল্লাহু লালাহিকূন, আসআলুল্লাহা লানা ওয়া লাকুমুল আফিয়াহ', tl: 'As-salamu ‘alaykum ahlad-diyari minal-mu’minina wal-muslimin, wa inna in sha’ Allahu la-lahiqun, as’alullaha lana wa lakumul-‘afiyah',
    meaning: l('Peace be upon you, people of these dwellings, believers and Muslims. We shall, if Allah wills, join you. I ask Allah for well-being for us and for you.', 'হে এই ঘরের মুমিন ও মুসলিম বাসিন্দারা, আপনাদের ওপর শান্তি বর্ষিত হোক। আল্লাহ চাইলে আমরাও আপনাদের সঙ্গে মিলিত হব। আমি আল্লাহর কাছে আমাদের ও আপনাদের জন্য নিরাপত্তা চাই।'), refs: ['muslim:975'],
  },
  {
    id: 'condolence', title: l('Words of condolence', 'সান্ত্বনার বাক্য', 'التعزية'),
    ar: 'إِنَّ لِلَّهِ مَا أَخَذَ وَلَهُ مَا أَعْطَى وَكُلٌّ عِنْدَهُ بِأَجَلٍ مُسَمًّى، فَلْتَصْبِرْ وَلْتَحْتَسِبْ', tlBn: 'ইন্না লিল্লাহি মা আখাযা, ওয়া লাহু মা আ‘তা, ওয়া কুল্লুন ইনদাহু বিআজালিম মুসাম্মা, ফালতাসবির ওয়ালতাহতাসিব', tl: 'Inna lillahi ma akhadha, wa lahu ma a‘ta, wa kullun ‘indahu bi’ajalin musamma, faltasbir waltahtasib',
    meaning: l('To Allah belongs what He took and to Him belongs what He gave, and everything with Him has an appointed term; so be patient and hope for reward.', 'আল্লাহ যা নিয়েছেন তা তাঁরই, যা দিয়েছেন তাও তাঁরই; তাঁর কাছে সবকিছুর সময় নির্ধারিত। তাই ধৈর্য ধরুন এবং সওয়াবের আশা রাখুন।'), refs: ['bukhari:1284'],
  },
  {
    id: 'sick-seven', title: l('Beside a sick person, seven times', 'রোগীর পাশে, সাতবার', 'عند المريض سبع مرات'), ar: 'أَسْأَلُ اللَّهَ الْعَظِيمَ رَبَّ الْعَرْشِ الْعَظِيمِ أَنْ يَشْفِيَكَ', tlBn: 'আসআলুল্লাহাল আযীম, রাব্বাল আরশিল আযীম, আই ইয়াশফিয়াক', tl: 'As’alullahal-‘Azim, Rabbal-‘Arshil-‘Azim, an yashfiyak',
    meaning: l('I ask Allah the Mighty, Lord of the mighty Throne, to heal you.', 'আমি মহান আল্লাহর কাছে, মহান আরশের রবের কাছে চাই, তিনি যেন আপনাকে সুস্থ করেন।'), refs: ['abudawud:3106'],
  },
  {
    id: 'new-clothes', title: l('Putting on new clothes', 'নতুন পোশাক পরার দোয়া', 'لبس الثوب الجديد'), ar: 'اللَّهُمَّ لَكَ الْحَمْدُ أَنْتَ كَسَوْتَنِيهِ أَسْأَلُكَ مِنْ خَيْرِهِ وَخَيْرِ مَا صُنِعَ لَهُ وَأَعُوذُ بِكَ مِنْ شَرِّهِ وَشَرِّ مَا صُنِعَ لَهُ',
    tlBn: 'আল্লাহুম্মা লাকাল হামদু আনতা কাসাওতানীহি, আসআলুকা মিন খাইরিহী ওয়া খাইরি মা সুনি‘আ লাহ, ওয়া আ‘ঊযু বিকা মিন শাররিহী ওয়া শাররি মা সুনি‘আ লাহ', tl: 'Allahumma lakal-hamdu anta kasawtanihi, as’aluka min khayrihi wa khayri ma suni‘a lah, wa a‘udhu bika min sharrihi wa sharri ma suni‘a lah',
    meaning: l('O Allah, praise is Yours; You have clothed me in this. I ask You for its good and the good it was made for, and I seek refuge in You from its evil and the evil it was made for.', 'হে আল্লাহ, প্রশংসা আপনারই; আপনিই আমাকে এটি পরিয়েছেন। আমি আপনার কাছে এর কল্যাণ ও যে উদ্দেশ্যে এটি তৈরি তার কল্যাণ চাই এবং এর অনিষ্ট ও যে উদ্দেশ্যে এটি তৈরি তার অনিষ্ট থেকে আশ্রয় চাই।'), refs: ['abudawud:4020'],
  },
  {
    id: 'food-forgot', title: l('If you forgot Bismillah at the start', 'শুরুতে বিসমিল্লাহ ভুলে গেলে', 'من نسي التسمية'), ar: 'بِسْمِ اللَّهِ أَوَّلَهُ وَآخِرَهُ', tlBn: 'বিসমিল্লাহি আওয়ালাহু ওয়া আখিরাহ', tl: 'Bismillahi awwalahu wa akhirah',
    meaning: l('In the name of Allah, at its beginning and its end.', 'আল্লাহর নামে, এর শুরুতে ও শেষে।'), refs: ['abudawud:3767'],
  },
  {
    id: 'for-host', title: l('Dua for the host', 'মেজবানের জন্য দোয়া', 'الدعاء لصاحب الطعام'), ar: 'اللَّهُمَّ بَارِكْ لَهُمْ فِي مَا رَزَقْتَهُمْ وَاغْفِرْ لَهُمْ وَارْحَمْهُمْ', tlBn: 'আল্লাহুম্মা বারিক লাহুম ফীমা রাযাকতাহুম, ওয়াগফির লাহুম ওয়ারহামহুম', tl: 'Allahumma barik lahum fima razaqtahum, waghfir lahum warhamhum',
    meaning: l('O Allah, bless them in what You have provided them, forgive them and have mercy on them.', 'হে আল্লাহ, আপনি তাদের যে রিযিক দিয়েছেন তাতে বরকত দিন, তাদের ক্ষমা করুন এবং দয়া করুন।'), refs: ['muslim:2042'],
  },
  {
    id: 'sneeze', title: l('Sneezing: the reply of the one who sneezed', 'হাঁচিদাতার শেষ জবাব', 'رد العاطس'), ar: 'يَهْدِيكُمُ اللَّهُ وَيُصْلِحُ بَالَكُمْ', tlBn: 'ইয়াহদীকুমুল্লাহু ওয়া ইউসলিহু বালাকুম', tl: 'Yahdikumullahu wa yuslihu balakum',
    meaning: l('May Allah guide you and set your affairs right.', 'আল্লাহ আপনাদের হেদায়াত দিন এবং আপনাদের অবস্থা সংশোধন করুন।'), refs: ['bukhari:6224'],
  },
  {
    id: 'intimacy', title: l('Before intimacy with one’s spouse', 'স্বামী-স্ত্রীর মিলনের আগে', 'عند الجماع'), ar: 'بِاسْمِ اللَّهِ، اللَّهُمَّ جَنِّبْنِي الشَّيْطَانَ، وَجَنِّبِ الشَّيْطَانَ مَا رَزَقْتَنَا', tlBn: 'বিসমিল্লাহ, আল্লাহুম্মা জান্নিবনিশ শাইতানা ওয়া জান্নিবিশ শাইতানা মা রাযাকতানা', tl: 'Bismillah, Allahumma jannibnish-shaytana wa jannibish-shaytana ma razaqtana',
    meaning: l('In the name of Allah. O Allah, keep Shaytan away from me and keep Shaytan away from what You grant us.', 'আল্লাহর নামে। হে আল্লাহ, আমাকে শয়তান থেকে দূরে রাখুন এবং আপনি আমাদের যা দান করবেন তা থেকেও শয়তানকে দূরে রাখুন।'), refs: ['bukhari:5165'],
  },
  {
    id: 'thana', title: l('Thana', 'সানা', 'دعاء الاستفتاح'), ar: 'سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ وَتَبَارَكَ اسْمُكَ وَتَعَالَى جَدُّكَ وَلاَ إِلَهَ غَيْرُكَ',
    tlBn: 'সুবহানাকাল্লাহুম্মা ওয়া বিহামদিকা ওয়া তাবারাকাসমুকা ওয়া তা‘আলা জাদ্দুকা ওয়া লা ইলাহা গাইরুকা', tl: 'Subhanakal-lahumma wa bihamdika wa tabarakasmuka wa ta‘ala jadduka wa la ilaha ghayruk',
    meaning: l('Glory and praise be to You, O Allah; blessed is Your name, exalted is Your majesty, and there is no god but You.', 'হে আল্লাহ, আপনি পবিত্র, আপনার প্রশংসাসহ; আপনার নাম বরকতময়, আপনার মর্যাদা সুউচ্চ এবং আপনি ছাড়া কোনো ইলাহ নেই।'), refs: ['abudawud:776'],
  },
  {
    id: 'durood', slug: 'dua-durood-ibrahimiyya', title: l('Durood Ibrahim', 'দরূদে ইবরাহীম', 'الصلاة الإبراهيمية'), ar: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ، وَعَلَى آلِ مُحَمَّدٍ، كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ، اللَّهُمَّ بَارِكْ عَلَى مُحَمَّدٍ، وَعَلَى آلِ مُحَمَّدٍ، كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ، وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ',
    tlBn: 'আল্লাহুম্মা সাল্লি আলা মুহাম্মাদ, ওয়া আলা আলি মুহাম্মাদ, কামা সাল্লাইতা আলা ইবরাহীমা ওয়া আলা আলি ইবরাহীম, ইন্নাকা হামীদুম মাজীদ। আল্লাহুম্মা বারিক আলা মুহাম্মাদ, ওয়া আলা আলি মুহাম্মাদ, কামা বারাকতা আলা ইবরাহীমা ওয়া আলা আলি ইবরাহীম, ইন্নাকা হামীদুম মাজীদ', tl: 'Allahumma salli ‘ala Muhammad, wa ‘ala ali Muhammad, kama sallayta ‘ala Ibrahima wa ‘ala ali Ibrahim, innaka Hamidun Majid. Allahumma barik ‘ala Muhammad, wa ‘ala ali Muhammad, kama barakta ‘ala Ibrahima wa ‘ala ali Ibrahim, innaka Hamidun Majid',
    meaning: l('O Allah, send Your mercy on Muhammad and the family of Muhammad as You sent it on Ibrahim and the family of Ibrahim; You are Praiseworthy, Glorious. O Allah, bless Muhammad and the family of Muhammad as You blessed Ibrahim and the family of Ibrahim; You are Praiseworthy, Glorious.', 'হে আল্লাহ, মুহাম্মাদ ও তাঁর পরিবারের ওপর রহমত নাযিল করুন, যেমন ইবরাহীম ও তাঁর পরিবারের ওপর করেছেন; নিশ্চয়ই আপনি প্রশংসিত, মহিমান্বিত। হে আল্লাহ, মুহাম্মাদ ও তাঁর পরিবারকে বরকত দিন, যেমন ইবরাহীম ও তাঁর পরিবারকে দিয়েছেন; নিশ্চয়ই আপনি প্রশংসিত, মহিমান্বিত।'), refs: ['bukhari:3370'],
  },
  {
    id: 'healing', slug: 'dua-for-healing-adhhib-al-ba-s', title: l('Asking Allah to heal the sick', 'রোগমুক্তির দোয়া', 'رقية المريض'), ar: 'اللَّهُمَّ رَبَّ النَّاسِ أَذْهِبِ الْبَاسَ، اشْفِهِ وَأَنْتَ الشَّافِي، لاَ شِفَاءَ إِلاَّ شِفَاؤُكَ، شِفَاءً لاَ يُغَادِرُ سَقَمًا',
    tlBn: 'আল্লাহুম্মা রাব্বান নাস, আযহিবিল বা’স, ইশফিহি ওয়া আনতাশ শাফী, লা শিফাআ ইল্লা শিফাউক, শিফাআন লা ইউগাদিরু সাকামা', tl: 'Allahumma Rabban-nas, adhhibil-ba’s, ishfihi wa antash-Shafi, la shifa’a illa shifa’uk, shifa’an la yughadiru saqama',
    meaning: l('O Allah, Lord of mankind, remove the harm. Heal him, for You are the Healer; there is no healing but Yours, a healing that leaves no illness.', 'হে আল্লাহ, মানুষের রব, কষ্ট দূর করে দিন। তাকে সুস্থ করুন, আপনিই আরোগ্যদাতা; আপনার আরোগ্য ছাড়া কোনো আরোগ্য নেই, এমন আরোগ্য যা কোনো রোগ রাখে না।'), refs: ['bukhari:5743'],
  },
  {
    id: 'qunut-hasan', slug: 'dua-qunut', title: l('Qunut taught to al-Hasan ibn Ali', 'হাসান ইবনে আলী রা.-কে শেখানো কুনূত', 'قنوت الحسن بن علي'), ar: 'اللَّهُمَّ اهْدِنِي فِيمَنْ هَدَيْتَ، وَعَافِنِي فِيمَنْ عَافَيْتَ، وَتَوَلَّنِي فِيمَنْ تَوَلَّيْتَ، وَبَارِكْ لِي فِيمَا أَعْطَيْتَ، وَقِنِي شَرَّ مَا قَضَيْتَ، إِنَّكَ تَقْضِي وَلاَ يُقْضَى عَلَيْكَ، وَإِنَّهُ لاَ يَذِلُّ مَنْ وَالَيْتَ، تَبَارَكْتَ رَبَّنَا وَتَعَالَيْتَ',
    tlBn: 'আল্লাহুম্মাহদিনী ফীমান হাদাইত, ওয়া আফিনী ফীমান আফাইত, ওয়া তাওয়াল্লানী ফীমান তাওয়াল্লাইত, ওয়া বারিক লী ফীমা আ‘তাইত, ওয়া কিনী শাররা মা কাদাইত, ইন্নাকা তাকদী ওয়া লা ইউকদা আলাইক, ওয়া ইন্নাহু লা ইয়াযিল্লু মান ওয়ালাইত, তাবারাকতা রাব্বানা ওয়া তাআলাইত', tl: 'Allahummahdini fiman hadayt, wa ‘afini fiman ‘afayt, wa tawallani fiman tawallayt, wa barik li fima a‘tayt, wa qini sharra ma qadayt, innaka taqdi wa la yuqda ‘alayk, wa innahu la yadhillu man walayt, tabarakta Rabbana wa ta‘alayt',
    meaning: l('O Allah, guide me among those You have guided, keep me well among those You have kept well, take me into Your care among those You care for, bless me in what You have given, and protect me from the evil of what You have decreed. You decree and none decrees over You. Whoever You befriend is never humbled. Blessed are You, our Lord, and exalted.', 'হে আল্লাহ, যাদের আপনি হেদায়াত দিয়েছেন তাদের মধ্যে আমাকেও হেদায়াত দিন, যাদের নিরাপদ রেখেছেন তাদের মধ্যে আমাকেও নিরাপদ রাখুন, যাদের অভিভাবক হয়েছেন তাদের মধ্যে আমারও অভিভাবক হোন, আমাকে যা দিয়েছেন তাতে বরকত দিন, আপনার ফয়সালার অনিষ্ট থেকে আমাকে রক্ষা করুন। আপনিই ফয়সালা করেন, আপনার ওপর কেউ ফয়সালা করে না। আপনি যার বন্ধু সে কখনো লাঞ্ছিত হয় না। হে আমাদের রব, আপনি বরকতময় ও সুউচ্চ।'), refs: ['nasai:1745', 'abudawud:1425'],
  },
]

/** What the guide adds to the /dua entries it reuses: sources in the guide's checked form, and the pronunciation in Bangla letters. */
export const siteDuas: Record<string, { refs: Ref[]; tlBn?: string }> = {
  'dua-for-breaking-fast-iftar': { refs: ['abudawud:2357'], tlBn: 'যাহাবায যামাউ ওয়াবতাল্লাতিল উরূক, ওয়া সাবাতাল আজরু ইনশাআল্লাহ' },
  'dua-laylatul-qadr': { refs: ['tirmidhi:3513', 'ibnmajah:3850'], tlBn: 'আল্লাহুম্মা ইন্নাকা আফুউউন তুহিব্বুল আফওয়া ফা‘ফু আন্নী' },
  'dua-entering-masjid': { refs: ['muslim:713'], tlBn: 'আল্লাহুম্মাফতাহ লী আবওয়াবা রাহমাতিক' },
  'dua-upon-waking': { refs: ['bukhari:6312'], tlBn: 'আলহামদু লিল্লাহিল্লাযী আহইয়ানা বা‘দা মা আমাতানা ওয়া ইলাইহিন নুশূর' },
  'dua-entering-toilet': { refs: ['bukhari:142', 'muslim:375'], tlBn: 'আল্লাহুম্মা ইন্নী আঊযু বিকা মিনাল খুবুসি ওয়াল খাবাইস' },
  'dua-leaving-toilet': { refs: ['abudawud:30', 'tirmidhi:7'], tlBn: 'গুফরানাক' },
  'ayatul-kursi': { refs: ['q:2:255', 'bukhari:2311'] },
  'surah-ikhlas-falaq-nas': { refs: ['q:112:1-4', 'q:113:1-5', 'q:114:1-6', 'bukhari:5017'] },
  'dua-before-sleeping': { refs: ['bukhari:6324'], tlBn: 'বিসমিকা আল্লাহুম্মা আমূতু ওয়া আহইয়া' },
  'dua-before-eating': { refs: ['abudawud:3767'], tlBn: 'বিসমিল্লাহ' },
  'dua-after-eating': { refs: ['abudawud:4023', 'tirmidhi:3458'], tlBn: 'আলহামদু লিল্লাহিল্লাযী আতআমানী হাযা ওয়া রাযাকানীহি মিন গাইরি হাওলিম মিন্নী ওয়া লা কুওয়াহ' },
  'dua-for-parents': { refs: ['q:17:24'] },
  'dua-for-marriage-blessing': { refs: ['abudawud:2130', 'tirmidhi:1091'], tlBn: 'বারাকাল্লাহু লাক, ওয়া বারাকা আলাইক, ওয়া জামাআ বাইনাকুমা ফী খাইর' },
  'dua-when-visiting-the-sick': { refs: ['bukhari:3616'], tlBn: 'লা বা’সা তাহূরুন ইনশাআল্লাহ' },
  'dua-for-pain': { refs: ['muslim:2202'], tlBn: 'বিসমিল্লাহ (তিনবার), আঊযু বিল্লাহি ওয়া কুদরাতিহী মিন শাররি মা আজিদু ওয়া উহাযিরু (সাতবার)' },
}
