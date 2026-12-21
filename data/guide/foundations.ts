import { care, dos, dua, l, li, links, list, note, quran, sec, step, steps, text, tickSteps, tool } from './build'
import type { Guide } from './types'

export const foundations: Guide[] = [
  {
    slug: 'new-muslim', cat: 'foundations', icon: 'lantern', name: l('Becoming a Muslim', 'ইসলাম গ্রহণ ও প্রথম পদক্ষেপ', 'الدخول في الإسلام'),
    blurb: l('How to accept Islam, and what to do in the first day, week and month.', 'কীভাবে ইসলাম গ্রহণ করবেন এবং প্রথম দিন, সপ্তাহ ও মাসে কী করবেন।'),
    summary: l('You become a Muslim by believing in and saying the Shahadah: that there is no god but Allah and that Muhammad ﷺ is His Messenger. No ceremony, certificate or new name is needed. After that, learn to pray and take the rest step by step.', 'আল্লাহ ছাড়া কোনো ইলাহ নেই এবং মুহাম্মাদ ﷺ তাঁর রাসূল, এ কথা অন্তরে বিশ্বাস করে মুখে বললেই একজন মানুষ মুসলিম হয়ে যান। কোনো অনুষ্ঠান, সনদ বা নতুন নাম লাগে না। এরপর নামাজ শিখুন, বাকিটা ধীরে ধীরে।'),
    meta: {
      en: { title: 'How to Become a Muslim: the Shahadah and Your First Steps', description: 'How to convert to Islam: the Shahadah in Arabic with pronunciation and meaning, and a calm first-day, first-week and first-month plan for new Muslims, with sources.' },
      bn: { title: 'ইসলাম গ্রহণের নিয়ম: কালেমা শাহাদাত ও নতুন মুসলিমের প্রথম পদক্ষেপ', description: 'কীভাবে ইসলাম গ্রহণ করবেন: কালেমা শাহাদাত আরবি, উচ্চারণ ও অর্থসহ এবং নতুন মুসলিমের প্রথম দিন, সপ্তাহ ও মাসের সহজ পরিকল্পনা, সূত্রসহ।' },
    },
    keywords: ['convert to islam', 'revert', 'new muslim', 'shahada', 'accept islam', 'নতুন মুসলিম', 'নওমুসলিম', 'ইসলাম গ্রহণ', 'কালেমা শাহাদাত', 'اعتناق الإسلام'],
    sections: [
      sec('shahadah', l('Say the Shahadah', 'শাহাদাত পাঠ করুন', 'النطق بالشهادتين'),
        text('Islam is entered with two sentences. Understand them, believe them, then say them. Say them in Arabic if you can; if not, say the meaning in your own language and learn the Arabic later.', 'ইসলামে প্রবেশ করতে হয় দুটি বাক্য দিয়ে। আগে অর্থ বুঝুন, বিশ্বাস করুন, তারপর মুখে বলুন। সম্ভব হলে আরবিতে বলুন; না পারলে নিজের ভাষায় অর্থটি বলুন, আরবি পরে শিখে নেবেন।', ['muslim:8', 'bukhari:1395']),
        dua('shahadah'),
        list(
          li('“No god but Allah” means that only Allah deserves worship, dua and complete obedience.', '“আল্লাহ ছাড়া কোনো ইলাহ নেই” মানে ইবাদত, দোয়া ও পূর্ণ আনুগত্য পাওয়ার অধিকারী শুধু আল্লাহ।', ['q:21:25', 'q:47:19']),
          li('“Muhammad is His Messenger” means accepting what he ﷺ brought, and that no prophet comes after him.', '“মুহাম্মাদ তাঁর রাসূল” মানে তিনি ﷺ যা এনেছেন তা মেনে নেওয়া এবং তাঁর পর আর কোনো নবী নেই বলে বিশ্বাস করা।', ['q:33:40', 'q:59:7']),
          li('It must be your own free choice.', 'এটি হতে হবে আপনার নিজের স্বাধীন সিদ্ধান্ত।', ['q:2:256']),
        ),
        note('Witnesses are not a condition for Allah to accept your Islam. Saying it at a mosque is still useful: you meet people who can help you, and you can get a letter if you need one for marriage or Hajj.', 'আল্লাহর কাছে ইসলাম কবুল হওয়ার জন্য সাক্ষী শর্ত নয়। তবু মসজিদে গিয়ে বলা উপকারী: সাহায্য করার মতো মানুষ পাবেন এবং বিয়ে বা হজের জন্য প্রয়োজন হলে একটি প্রত্যয়নপত্রও পাবেন।', 'practical'),
        text('Your past is forgiven. The Prophet ﷺ said that Islam wipes out what came before it, and Allah promises to replace the sins of those who repent, believe and do good with good deeds.', 'আপনার অতীত ক্ষমা করা হয়েছে। রাসূল ﷺ বলেছেন, ইসলাম তার আগের সবকিছু মুছে দেয়। আর যারা তওবা করে, ঈমান আনে ও সৎকাজ করে, আল্লাহ তাদের গুনাহগুলো নেকি দিয়ে বদলে দেওয়ার ওয়াদা করেছেন।', ['muslim:121', 'q:25:70'])),
      sec('first-steps', l('Your first steps', 'প্রথম পদক্ষেপগুলো', 'الخطوات الأولى'),
        text('Tick these off as you go. The order matters more than the speed: Allah does not burden anyone beyond their ability, and the Prophet ﷺ said this religion is easy.', 'একটি একটি করে টিক দিন। দ্রুততার চেয়ে ক্রম বেশি গুরুত্বপূর্ণ: আল্লাহ কাউকে সাধ্যের বাইরে বোঝা দেন না এবং রাসূল ﷺ বলেছেন, এই দ্বীন সহজ।', ['q:2:286', 'bukhari:39']),
        tickSteps(
          step('bath', l('Take a full bath (ghusl)', 'গোসল করুন'), 'The Prophet ﷺ told Qays ibn Asim to bathe when he accepted Islam. The Hanafi and Shafi‘i schools recommend it, or require it if a state of major impurity came before; others require it in any case. Bathing is the safe choice.', 'কায়স ইবনে আসিম রা. ইসলাম গ্রহণ করলে রাসূল ﷺ তাঁকে গোসল করতে বলেছিলেন। হানাফী ও শাফিঈ মাযহাবে এটি মুস্তাহাব, আগে থেকে গোসল ফরজ থাকলে জরুরি; অন্যরা সব অবস্থায় জরুরি বলেন। গোসল করে নেওয়াই নিরাপদ।', ['abudawud:355']),
          step('pray', l('Learn the prayer', 'নামাজ শিখুন'), 'Prayer is the first duty after the Shahadah. Begin praying the five prayers at once, even while reading from a page or repeating “Subhanallah, Alhamdulillah, Allahu akbar” until you know al-Fatiha.', 'শাহাদাতের পর প্রথম কর্তব্য নামাজ। সঙ্গে সঙ্গেই পাঁচ ওয়াক্ত নামাজ শুরু করুন; সূরা ফাতিহা মুখস্থ না হওয়া পর্যন্ত “সুবহানাল্লাহ, আলহামদুলিল্লাহ, আল্লাহু আকবার” পড়ুন।', ['bukhari:1395', 'abudawud:832']),
          step('fatiha', l('Memorise Surah al-Fatiha', 'সূরা ফাতিহা মুখস্থ করুন'), 'It is recited in every prayer. Listen to it here ayah by ayah, then learn al-Ikhlas.', 'প্রতি নামাজে এটি পড়তে হয়। এখানে আয়াত ধরে ধরে শুনুন, তারপর সূরা ইখলাস শিখুন।', ['bukhari:756']),
          step('food', l('Leave pork and alcohol', 'শূকর ও মদ ছেড়ে দিন'), 'Leave what Allah clearly forbade in food and drink. If you are addicted, get medical help and keep praying while you recover.', 'খাদ্য ও পানীয়ে আল্লাহ যা স্পষ্ট হারাম করেছেন তা ছাড়ুন। আসক্তি থাকলে চিকিৎসকের সাহায্য নিন এবং সেরে ওঠার সময়ও নামাজ চালিয়ে যান।', ['q:5:3', 'q:5:90']),
          step('people', l('Find a teacher and a community', 'একজন শিক্ষক ও সঙ্গী খুঁজুন'), 'Visit a nearby mosque and ask for someone who teaches new Muslims. Keep company with truthful people.', 'কাছের মসজিদে যান এবং নতুন মুসলিমদের শেখান এমন কাউকে খুঁজে নিন। সত্যবাদীদের সঙ্গে থাকুন।', ['q:9:119']),
          step('family', l('Be good to your family', 'পরিবারের সঙ্গে ভালো ব্যবহার করুন'), 'Your parents keep their rights even if they are not Muslim. Asma, whose mother was still a polytheist, was told by the Prophet ﷺ to keep good ties with her.', 'বাবা-মা মুসলিম না হলেও তাঁদের হক বহাল থাকে। আসমা রা.-এর মা মুশরিক থাকা অবস্থায়ও রাসূল ﷺ তাঁকে মায়ের সঙ্গে সুসম্পর্ক রাখতে বলেছিলেন।', ['q:31:15', 'bukhari:2620']),
          step('read', l('Read the Quran in your language', 'নিজের ভাষায় কুরআন পড়ুন'), 'A few ayahs a day with the meaning. Start with the short surahs and with Surah Maryam or Surah Yusuf.', 'প্রতিদিন অর্থসহ কয়েকটি আয়াত। ছোট সূরাগুলো এবং সূরা মারইয়াম বা সূরা ইউসুফ দিয়ে শুরু করুন।', ['q:38:29']),
        ),
        links(tool.salah, tool.wudu, tool.quran, tool.prayerTimes, tool.alphabet)),
      sec('not-needed', l('What you do not need to do', 'যা করতে হবে না', 'ما لا يلزمك'),
        list(
          li('Change your name, unless it carries a meaning Islam rejects.', 'নাম বদলানো জরুরি নয়, যদি না নামের অর্থ ইসলামবিরোধী হয়।', ['muslim:2139']),
          li('Make up the prayers and fasts of the years before you became Muslim.', 'ইসলাম গ্রহণের আগের বছরগুলোর নামাজ-রোজা কাজা করতে হয় না।', ['q:8:38', 'muslim:121']),
          li('Know everything before you begin. Learn one thing, practise it, then learn the next.', 'শুরু করার আগে সব জানা জরুরি নয়। একটি শিখুন, আমল করুন, তারপর পরেরটি।', ['bukhari:39']),
          li('Announce it if that puts you in danger. Talk to someone you trust and to a local imam first.', 'জানালে বিপদের আশঙ্কা থাকলে প্রকাশ করা জরুরি নয়। আগে বিশ্বস্ত কারও সঙ্গে ও স্থানীয় ইমামের সঙ্গে কথা বলুন।', ['q:16:106']),
        ),
        care('If you are married, if your work involves something doubtful, or if you share property with family, ask a scholar about your own case before making big decisions.', 'আপনি বিবাহিত হলে, আপনার পেশায় সন্দেহজনক কিছু থাকলে বা পরিবারের সঙ্গে যৌথ সম্পত্তি থাকলে বড় সিদ্ধান্তের আগে নিজের অবস্থা জানিয়ে আলেমের পরামর্শ নিন।', 'practical')),
    ],
    faqs: [
      { q: l('Can I become a Muslim alone at home?', 'আমি কি একা ঘরে বসে মুসলিম হতে পারি?'), a: l('Yes. Believe in the meaning of the Shahadah and say it. Meeting a Muslim community afterwards will help you learn.', 'হ্যাঁ। শাহাদাতের অর্থে বিশ্বাস করে মুখে বলুন। এরপর মুসলিম সমাজের সঙ্গে যোগাযোগ করলে শেখা সহজ হবে।') },
      { q: l('Do I have to say it in Arabic?', 'আরবিতেই কি বলতে হবে?'), a: l('Try to, because you will say these words in every prayer. If you cannot yet, say the meaning in your language.', 'চেষ্টা করুন, কারণ প্রতি নামাজে এই কথাগুলো বলবেন। এখনই না পারলে নিজের ভাষায় অর্থটি বলুন।') },
      { q: l('What about my old sins?', 'আমার আগের গুনাহের কী হবে?'), a: l('Islam wipes out what came before it (Sahih Muslim 121). Things you owe to other people, such as debts, should still be returned.', 'ইসলাম আগের সবকিছু মুছে দেয় (সহীহ মুসলিম ১২১)। তবে মানুষের পাওনা, যেমন ঋণ, ফেরত দিতে হবে।') },
    ],
    related: ['five-pillars', 'articles-of-faith', 'ghusl', 'daily-prayers'],
  },
  {
    slug: 'five-pillars', cat: 'foundations', icon: 'mosque', name: l('The five pillars', 'ইসলামের পাঁচ স্তম্ভ', 'أركان الإسلام الخمسة'),
    blurb: l('The five acts that hold up a Muslim life, what each asks of you, and who must do it.', 'মুসলিম জীবনের পাঁচ ভিত্তি: কোনটি কী, কার ওপর ফরজ।'),
    summary: l('Islam is built on five acts: the Shahadah, the five daily prayers, zakat, the fast of Ramadan, and Hajj for whoever is able.', 'ইসলামের ভিত্তি পাঁচটি: শাহাদাত, পাঁচ ওয়াক্ত নামাজ, যাকাত, রমজানের রোজা এবং সামর্থ্যবানের জন্য হজ।'),
    meta: {
      en: { title: 'The Five Pillars of Islam Explained: What They Are and Who Must Do Them', description: 'The five pillars of Islam explained simply with Quran and hadith sources: Shahadah, salah, zakat, fasting in Ramadan and Hajj, and when each one becomes a duty.' },
      bn: { title: 'ইসলামের পাঁচ স্তম্ভ: কালেমা, নামাজ, যাকাত, রোজা ও হজ সহজ ব্যাখ্যা', description: 'ইসলামের পাঁচটি স্তম্ভ কী কী, কার ওপর কখন ফরজ: কালেমা, নামাজ, যাকাত, রমজানের রোজা ও হজ; কুরআন ও সহীহ হাদিসের সূত্রসহ সহজ ব্যাখ্যা।' },
    },
    keywords: ['five pillars', 'pillars of islam', 'arkan al islam', 'ইসলামের পাঁচ স্তম্ভ', 'ইসলামের রুকন', 'أركان الإسلام'],
    sections: [
      sec('pillars', l('The five, one by one', 'এক এক করে পাঁচটি', 'الأركان واحدًا واحدًا'),
        text('The Prophet ﷺ said: “Islam is built on five.” These are the frame of the house; good character, honesty and the rights of people are the walls and the roof.', 'রাসূল ﷺ বলেছেন: “ইসলাম পাঁচটি বিষয়ের ওপর প্রতিষ্ঠিত।” এগুলো ঘরের খুঁটি; উত্তম চরিত্র, সততা ও মানুষের হক সেই ঘরের দেয়াল ও ছাদ।', ['bukhari:8']),
        steps(
          step('shahadah', l('Shahadah: the testimony', 'শাহাদাত: সাক্ষ্য দেওয়া', 'الشهادتان'), 'To testify that there is no god but Allah and that Muhammad ﷺ is His Messenger. It is the door to Islam, and every other act rests on it.', 'আল্লাহ ছাড়া কোনো ইলাহ নেই এবং মুহাম্মাদ ﷺ তাঁর রাসূল, এই সাক্ষ্য দেওয়া। এটি ইসলামের দরজা; বাকি সব আমল এর ওপর দাঁড়িয়ে।', ['bukhari:8', 'q:3:18', 'q:48:29']),
          step('salah', l('Salah: the five daily prayers', 'সালাত: পাঁচ ওয়াক্ত নামাজ', 'الصلاة'), 'A duty at fixed times on every sane adult Muslim, in health and in sickness, at home and on a journey. Women do not pray during menstruation and bleeding after birth. Children are taught from the age of seven.', 'প্রত্যেক প্রাপ্তবয়স্ক সুস্থমস্তিষ্ক মুসলিমের ওপর নির্ধারিত সময়ে ফরজ, সুস্থ বা অসুস্থ, বাড়িতে বা সফরে। হায়েজ ও নিফাসের সময় নারীরা নামাজ পড়েন না। সাত বছর বয়স থেকে শিশুদের শেখানো হয়।', ['q:4:103', 'q:2:238', 'abudawud:495', 'bukhari:228']),
          step('zakat', l('Zakat: the due of the poor', 'যাকাত: গরিবের হক', 'الزكاة'), 'Once a year, whoever owns the minimum wealth (nisab) for a lunar year gives 2.5% of money, gold, silver and trade goods to the people the Quran names. Crops and livestock have their own rates.', 'যাঁর কাছে নিসাব পরিমাণ সম্পদ এক চান্দ্র বছর থাকে, তিনি নগদ টাকা, সোনা, রুপা ও ব্যবসার পণ্যের ২.৫% কুরআনে উল্লিখিত খাতে দেন। ফসল ও পশুর আলাদা হার আছে।', ['q:9:60', 'q:9:103', 'bukhari:1405', 'abudawud:1573']),
          step('sawm', l('Sawm: the fast of Ramadan', 'সাওম: রমজানের রোজা', 'الصوم'), 'From true dawn to sunset every day of Ramadan, on every adult who is healthy and at home. The sick and travellers make up the days later.', 'রমজানের প্রতিদিন সুবহে সাদিক থেকে সূর্যাস্ত পর্যন্ত, প্রত্যেক সুস্থ ও মুকিম প্রাপ্তবয়স্কের ওপর ফরজ। অসুস্থ ও মুসাফির পরে কাজা করেন।', ['q:2:183-185']),
          step('hajj', l('Hajj: the pilgrimage', 'হজ: বাইতুল্লাহর যিয়ারত', 'الحج'), 'Once in a lifetime, on whoever has the health, the money and a safe way there. What is done beyond once is voluntary.', 'জীবনে একবার, যাঁর শারীরিক ও আর্থিক সামর্থ্য এবং নিরাপদ পথ আছে। একবারের বেশি করলে নফল।', ['q:3:97', 'muslim:1337']),
        ),
        links(tool.salah, tool.zakat, tool.ramadan)),
      sec('ihsan', l('Beyond the outward acts', 'বাহ্যিক আমলের গভীরে', 'الإحسان'),
        text('When the angel Jibril asked about excellence (ihsan), the Prophet ﷺ answered: “Worship Allah as if you see Him; and if you do not see Him, He sees you.” Each pillar is meant to change the heart: prayer keeps one from shameful deeds, fasting teaches awareness of Allah, zakat purifies.', 'জিবরীল আ. ইহসান সম্পর্কে জিজ্ঞাসা করলে রাসূল ﷺ বলেন: “এমনভাবে আল্লাহর ইবাদত করো যেন তাঁকে দেখছ; আর তাঁকে না দেখলেও তিনি তোমাকে দেখছেন।” প্রতিটি স্তম্ভ অন্তরকে বদলানোর জন্য: নামাজ অশ্লীল কাজ থেকে বিরত রাখে, রোজা তাকওয়া শেখায়, যাকাত পবিত্র করে।', ['bukhari:50', 'q:29:45', 'q:2:183', 'q:9:103'])),
    ],
    faqs: [
      { q: l('What are the five pillars of Islam?', 'ইসলামের পাঁচ স্তম্ভ কী কী?'), a: l('The Shahadah, the five daily prayers, zakat, fasting in Ramadan and Hajj for those who are able (Sahih al-Bukhari 8).', 'শাহাদাত, পাঁচ ওয়াক্ত নামাজ, যাকাত, রমজানের রোজা এবং সামর্থ্যবানের জন্য হজ (সহীহ বুখারী ৮)।') },
      { q: l('Is someone who misses prayer still a Muslim?', 'যে নামাজ ছাড়ে সে কি মুসলিম থাকে?'), a: l('Leaving prayer out of laziness is a very grave sin. The Hanafi, Maliki and Shafi‘i schools do not take such a person out of Islam as long as they accept that prayer is a duty. The way back is to repent and start praying today.', 'অলসতায় নামাজ ছাড়া খুব বড় গুনাহ। নামাজ ফরজ বলে মানলে হানাফী, মালিকী ও শাফিঈ মাযহাবে এমন ব্যক্তি ইসলাম থেকে বের হয়ে যান না। ফেরার পথ হলো তওবা করে আজই নামাজ শুরু করা।') },
    ],
    related: ['articles-of-faith', 'daily-prayers', 'fasting', 'hajj'],
  },
  {
    slug: 'articles-of-faith', cat: 'foundations', icon: 'sparkle', name: l('The six articles of faith', 'ঈমানের ছয় স্তম্ভ', 'أركان الإيمان الستة'),
    blurb: l('What a Muslim believes about Allah, angels, books, messengers, the Last Day and destiny.', 'আল্লাহ, ফেরেশতা, কিতাব, রাসূল, শেষ দিন ও তাকদির সম্পর্কে মুসলিমের বিশ্বাস।'),
    summary: l('Faith (iman) is to believe in Allah, His angels, His books, His messengers, the Last Day, and in destiny, its good and its bad.', 'ঈমান হলো আল্লাহ, তাঁর ফেরেশতা, কিতাব, রাসূল, শেষ দিন এবং তাকদিরের ভালো-মন্দে বিশ্বাস করা।'),
    meta: {
      en: { title: 'The Six Articles of Faith (Iman) in Islam, with Quran References', description: 'The six articles of faith in Islam explained for beginners: belief in Allah, angels, revealed books, messengers, the Last Day and qadar, each with Quran and hadith references.' },
      bn: { title: 'ঈমানের ছয় স্তম্ভ: আল্লাহ, ফেরেশতা, কিতাব, রাসূল, আখিরাত ও তাকদির', description: 'ঈমানের ছয়টি রুকন কী কী এবং প্রতিটির সহজ ব্যাখ্যা: আল্লাহ, ফেরেশতা, আসমানি কিতাব, নবী-রাসূল, আখিরাত ও তাকদিরে বিশ্বাস, কুরআন-হাদিসের সূত্রসহ।' },
    },
    keywords: ['articles of faith', 'iman', 'aqeedah', 'six beliefs', 'qadar', 'ঈমানের রুকন', 'ঈমান কাকে বলে', 'তাকদির', 'আকিদা', 'أركان الإيمان'],
    sections: [
      sec('six', l('The six beliefs', 'ছয়টি বিশ্বাস', 'الأركان الستة'),
        text('This list comes from the hadith of Jibril, who came in the form of a man and asked the Prophet ﷺ about Islam, iman and ihsan in front of his Companions.', 'তালিকাটি এসেছে হাদিসে জিবরীল থেকে: জিবরীল আ. মানুষের রূপে এসে সাহাবীদের সামনে রাসূল ﷺ-কে ইসলাম, ঈমান ও ইহসান সম্পর্কে জিজ্ঞাসা করেছিলেন।', ['muslim:8']),
        steps(
          step('allah', l('Allah', 'আল্লাহ', 'الإيمان بالله'), 'He exists, He alone created and sustains everything, He alone is worshipped, and He has the most beautiful names. Nothing is like Him; He has no child, parent or partner.', 'তিনি আছেন; একমাত্র তিনিই সব সৃষ্টি ও প্রতিপালন করেন, একমাত্র তাঁরই ইবাদত করা হয় এবং তাঁর আছে সুন্দরতম নাম। তাঁর মতো কিছু নেই; তাঁর সন্তান, পিতামাতা বা শরিক নেই।', ['q:112:1-4', 'q:42:11', 'q:7:180'], { quran: ['112:1-4'] }),
          step('angels', l('Angels', 'ফেরেশতা', 'الإيمان بالملائكة'), 'Honoured servants of Allah who never disobey Him. They were created from light. Jibril brings revelation, and noble recorders write what we do.', 'আল্লাহর সম্মানিত বান্দা, যাঁরা কখনো তাঁর অবাধ্য হন না। তাঁদের সৃষ্টি নূর থেকে। জিবরীল আ. ওহী আনেন, আর সম্মানিত লেখকরা আমাদের আমল লেখেন।', ['q:66:6', 'muslim:2996', 'q:2:97', 'q:82:10-12']),
          step('books', l('Revealed books', 'আসমানি কিতাব', 'الإيمان بالكتب'), 'Allah sent the scrolls of Ibrahim, the Tawrah to Musa, the Zabur to Dawud, the Injil to Isa and the Quran to Muhammad ﷺ. The Quran confirms the earlier revelation and is preserved by Allah.', 'আল্লাহ ইবরাহীম আ.-কে সহীফা, মূসা আ.-কে তাওরাত, দাঊদ আ.-কে যাবুর, ঈসা আ.-কে ইনজীল ও মুহাম্মাদ ﷺ-কে কুরআন দিয়েছেন। কুরআন আগের ওহীর সত্যায়ন করে এবং আল্লাহ নিজে এটি সংরক্ষণ করেন।', ['q:87:18-19', 'q:4:163', 'q:5:46-48', 'q:15:9']),
          step('messengers', l('Messengers', 'নবী ও রাসূল', 'الإيمان بالرسل'), 'Every people received a messenger with one core message: worship Allah alone. The Quran names twenty-five prophets; there were many others. Muhammad ﷺ is the last.', 'প্রতিটি জাতির কাছে রাসূল এসেছেন একই মূল বার্তা নিয়ে: শুধু আল্লাহর ইবাদত করো। কুরআনে পঁচিশজন নবীর নাম আছে; আরও অনেকে ছিলেন। মুহাম্মাদ ﷺ শেষ নবী।', ['q:16:36', 'q:4:164', 'q:33:40', 'q:2:285']),
          step('last-day', l('The Last Day', 'শেষ দিন', 'الإيمان باليوم الآخر'), 'All people will be raised, their deeds weighed with perfect justice, and they will go to Paradise or the Fire. No one is wronged by even an atom’s weight.', 'সব মানুষকে পুনরায় জীবিত করা হবে, পূর্ণ ন্যায়বিচারে আমল ওজন করা হবে এবং সবাই জান্নাত বা জাহান্নামে যাবে। কারও ওপর অণু পরিমাণও জুলুম হবে না।', ['q:21:47', 'q:99:6-8', 'q:23:15-16'], { quran: ['99:6-8'] }),
          step('qadar', l('Destiny (qadar)', 'তাকদির', 'الإيمان بالقدر'), 'Allah knows and has written everything, and nothing happens outside His will. We still choose and are responsible, so work for what benefits you, ask His help, and do not torture yourself with “if only”.', 'আল্লাহ সবকিছু জানেন ও লিখে রেখেছেন; তাঁর ইচ্ছার বাইরে কিছুই ঘটে না। তবু আমরা বেছে নিই এবং দায়ী হই। তাই উপকারী কাজে চেষ্টা করুন, তাঁর সাহায্য চান এবং “যদি এমন করতাম” বলে নিজেকে কষ্ট দেবেন না।', ['q:57:22', 'q:18:29', 'muslim:2653', 'muslim:2664']),
        ),
        links(tool.names, { href: '/guide/prophets', icon: 'lantern', label: l('Stories of the prophets', 'নবীদের কাহিনী', 'قصص الأنبياء') })),
      sec('grow', l('How faith grows', 'ঈমান কীভাবে বাড়ে', 'زيادة الإيمان'),
        dos(
          li('Recite the Quran and think about it. It increases the believers in faith.', 'কুরআন পড়ুন ও ভাবুন। এটি মুমিনদের ঈমান বাড়ায়।', ['q:8:2']),
          li('Do small good deeds regularly; the most beloved deeds to Allah are the constant ones, even if few.', 'ছোট হলেও নিয়মিত নেক আমল করুন; আল্লাহর কাছে সবচেয়ে প্রিয় আমল হলো যা নিয়মিত করা হয়, কম হলেও।', ['bukhari:6464']),
          li('Want for others what you want for yourself.', 'নিজের জন্য যা চান, অন্যের জন্যও তা চান।', ['bukhari:13']),
          li('When a doubt comes, seek refuge in Allah, stop following it, and ask someone with knowledge.', 'সন্দেহ এলে আল্লাহর আশ্রয় চান, তার পেছনে ছোটা বন্ধ করুন এবং জ্ঞানী কাউকে জিজ্ঞাসা করুন।', ['bukhari:3276', 'q:16:43']),
        ),
        quran('2:285')),
    ],
    faqs: [
      { q: l('What is the difference between Islam and iman?', 'ইসলাম ও ঈমানের পার্থক্য কী?'), a: l('In the hadith of Jibril, Islam is described by the outward acts (the five pillars) and iman by the beliefs of the heart (the six articles). A Muslim needs both.', 'হাদিসে জিবরীলে ইসলাম বলতে বাহ্যিক আমল (পাঁচ স্তম্ভ) এবং ঈমান বলতে অন্তরের বিশ্বাস (ছয় স্তম্ভ) বোঝানো হয়েছে। একজন মুসলিমের দুটোই দরকার।') },
      { q: l('If everything is written, why make dua or work?', 'সব যদি লেখাই থাকে, তবে দোয়া বা চেষ্টা কেন?'), a: l('Because Allah commanded both, and our effort and dua are part of what He has written. The Prophet ﷺ said to be keen on what benefits you, seek Allah’s help and not give up (Sahih Muslim 2664).', 'কারণ আল্লাহ দুটোরই আদেশ দিয়েছেন এবং আমাদের চেষ্টা ও দোয়াও তাঁর লেখা তাকদিরের অংশ। রাসূল ﷺ বলেছেন, যা উপকারী তার জন্য আগ্রহী হও, আল্লাহর সাহায্য চাও, হাল ছেড়ো না (সহীহ মুসলিম ২৬৬৪)।') },
    ],
    related: ['five-pillars', 'new-muslim', 'seerah'],
  },
]
