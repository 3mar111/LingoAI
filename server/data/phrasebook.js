// Authentic multilingual phrasebook across 13 supported languages and 10 categories.
// Keys: en, ar, fr, es, de, it, pt, tr, zh, ja, ko, ru, hi

const VOCAB_CATEGORIES = [
  { id: 'greetings', label: 'Greetings' },
  { id: 'numbers', label: 'Numbers' },
  { id: 'family', label: 'Family' },
  { id: 'food', label: 'Food' },
  { id: 'travel', label: 'Travel' },
  { id: 'school', label: 'School' },
  { id: 'work', label: 'Work' },
  { id: 'technology', label: 'Technology' },
  { id: 'daily_routines', label: 'Daily routines' },
  { id: 'common_expressions', label: 'Common expressions' }
];

// Each entry has English meaning + translations per language: [word, pronunciation, exampleSentence, exampleTranslation]
const VOCAB_ITEMS = [
  // Greetings (4 items)
  {
    id: 'greet_hello',
    category: 'greetings',
    meaning: 'Hello',
    t: {
      en: ['Hello', 'heh-loh', 'Hello, how are you today?', 'Hello, how are you today?'],
      ar: ['مرحبا', 'mar-ha-ban', 'مرحبا، كيف حالك اليوم؟', 'Hello, how are you today?'],
      fr: ['Bonjour', 'bohn-zhoor', 'Bonjour, comment allez-vous ?', 'Hello, how are you?'],
      es: ['Hola', 'oh-lah', '¡Hola! ¿Cómo estás hoy?', 'Hello! How are you today?'],
      de: ['Hallo', 'hah-loh', 'Hallo, wie geht es dir?', 'Hello, how are you?'],
      it: ['Ciao', 'chow', 'Ciao, come stai oggi?', 'Hello, how are you today?'],
      pt: ['Olá', 'oh-lah', 'Olá, tudo bem com você?', 'Hello, is everything good with you?'],
      tr: ['Merhaba', 'mehr-hah-bah', 'Merhaba, bugün nasılsın?', 'Hello, how are you today?'],
      zh: ['你好', 'nǐ hǎo', '你好，很高兴认识你。', 'Hello, nice to meet you.'],
      ja: ['こんにちは', 'kon-ni-chi-wa', 'こんにちは、お元気ですか。', 'Hello, how are you?'],
      ko: ['안녕하세요', 'an-nyeong-ha-se-yo', '안녕하세요, 만나서 반갑습니다.', 'Hello, nice to meet you.'],
      ru: ['Привет', 'pree-vyet', 'Привет, как твои дела?', 'Hello, how are you doing?'],
      hi: ['नमस्ते', 'na-mas-te', 'नमस्ते, आप कैसे हैं?', 'Hello, how are you?']
    }
  },
  {
    id: 'greet_morning',
    category: 'greetings',
    meaning: 'Good morning',
    t: {
      en: ['Good morning', 'gud mor-ning', 'Good morning, did you sleep well?', 'Good morning, did you sleep well?'],
      ar: ['صباح الخير', 'sa-bah al-khayr', 'صباح الخير يا صديقي.', 'Good morning, my friend.'],
      fr: ['Bonjour', 'bohn-zhoor', 'Bonjour, passez une belle journée.', 'Good morning, have a nice day.'],
      es: ['Buenos días', 'bweh-nohs dee-ahs', 'Buenos días, ¿quieres café?', 'Good morning, do you want coffee?'],
      de: ['Guten Morgen', 'goo-ten mor-gen', 'Guten Morgen, gut geschlafen?', 'Good morning, did you sleep well?'],
      it: ['Buongiorno', 'bwon-jor-no', 'Buongiorno, pronta per iniziare?', 'Good morning, ready to start?'],
      pt: ['Bom dia', 'bohm dee-ah', 'Bom dia, tenha um ótimo dia!', 'Good morning, have a great day!'],
      tr: ['Günaydın', 'goo-nay-duhn', 'Günaydın, kahvaltı hazır.', 'Good morning, breakfast is ready.'],
      zh: ['早上好', 'zǎo shang hǎo', '早上好，今天天气很好。', 'Good morning, the weather is nice today.'],
      ja: ['おはようございます', 'o-ha-yō go-zai-masu', 'おはようございます、今日も頑張りましょう。', 'Good morning, let us do our best today.'],
      ko: ['좋은 아침이에요', 'jo-eun a-chim-i-e-yo', '좋은 아침이에요, 잘 잤어요?', 'Good morning, did you sleep well?'],
      ru: ['Доброе утро', 'dob-ro-ye oo-tro', 'Доброе утро, хорошего дня!', 'Good morning, have a good day!'],
      hi: ['सुप्रभात', 'su-pra-bhaat', 'सुप्रभात, आपका दिन शुभ हो।', 'Good morning, have a wonderful day.']
    }
  },
  {
    id: 'greet_goodbye',
    category: 'greetings',
    meaning: 'Goodbye',
    t: {
      en: ['Goodbye', 'gud-bye', 'Goodbye, see you tomorrow!', 'Goodbye, see you tomorrow!'],
      ar: ['مع السلامة', 'ma-a as-sa-la-ma', 'مع السلامة، أراك غداً.', 'Goodbye, see you tomorrow.'],
      fr: ['Au revoir', 'oh ruh-vwar', 'Au revoir, à demain matin !', 'Goodbye, see you tomorrow morning!'],
      es: ['Adiós', 'ah-dyohs', 'Adiós, hasta pronto.', 'Goodbye, see you soon.'],
      de: ['Auf Wiedersehen', 'owf vee-der-zeh-en', 'Auf Wiedersehen, bis bald!', 'Goodbye, see you soon!'],
      it: ['Arrivederci', 'ah-ree-veh-der-chee', 'Arrivederci, a domani!', 'Goodbye, see you tomorrow!'],
      pt: ['Tchau', 'chow', 'Tchau, até amanhã!', 'Goodbye, see you tomorrow!'],
      tr: ['Hoşça kal', 'hosh-cha kahl', 'Hoşça kal, yarın görüşürüz.', 'Goodbye, see you tomorrow.'],
      zh: ['再见', 'zài jiàn', '再见，明天见！', 'Goodbye, see you tomorrow!'],
      ja: ['さようなら', 'sa-yō-na-ra', 'さようなら、また明日。', 'Goodbye, see you tomorrow.'],
      ko: ['안녕히 가세요', 'an-nyeong-hi ga-se-yo', '안녕히 가세요, 내일 봐요.', 'Goodbye, see you tomorrow.'],
      ru: ['До свидания', 'da svee-da-nee-ya', 'До свидания, до завтра!', 'Goodbye, until tomorrow!'],
      hi: ['अलविदा', 'al-vi-daa', 'अलविदा, कल फिर मिलेंगे।', 'Goodbye, we will meet again tomorrow.']
    }
  },
  {
    id: 'greet_how_are_you',
    category: 'greetings',
    meaning: 'How are you?',
    t: {
      en: ['How are you?', 'how ar yoo', 'How are you feeling today?', 'How are you feeling today?'],
      ar: ['كيف حالك؟', 'kay-fa ha-luk', 'كيف حالك؟ أنا بخير شكراً.', 'How are you? I am fine, thank you.'],
      fr: ['Comment allez-vous ?', 'koh-mahn tah-lay voo', 'Bonjour ! Comment allez-vous ?', 'Hello! How are you?'],
      es: ['¿Cómo estás?', 'koh-moh ehs-tahs', 'Hola amigo, ¿cómo estás?', 'Hello friend, how are you?'],
      de: ['Wie geht es dir?', 'vee gayt es deer', 'Hallo, wie geht es dir heute?', 'Hello, how are you today?'],
      it: ['Come stai?', 'koh-meh stai', 'Ciao Marco, come stai?', 'Hi Marco, how are you?'],
      pt: ['Como você está?', 'koh-moh voh-seh ehs-tah', 'Oi, como você está hoje?', 'Hi, how are you today?'],
      tr: ['Nasılsın?', 'nah-suhl-suhn', 'Merhaba, nasılsın?', 'Hello, how are you?'],
      zh: ['你好吗？', 'nǐ hǎo ma', '最近你好吗？', 'How have you been lately?'],
      ja: ['お元気ですか？', 'o-gen-ki de-su ka', 'お元気ですか。はい、元気です。', 'How are you? Yes, I am well.'],
      ko: ['잘 지냈어요?', 'jal ji-nae-sseo-yo', '요즘 잘 지냈어요?', 'Have you been well lately?'],
      ru: ['Как дела?', 'kak dye-la', 'Привет, как дела на работе?', 'Hi, how are things at work?'],
      hi: ['आप कैसे हैं?', 'aap kai-se hain', 'नमस्ते, आप कैसे हैं?', 'Hello, how are you?']
    }
  },

  // Numbers (4 items)
  {
    id: 'num_one',
    category: 'numbers',
    meaning: 'One',
    t: {
      en: ['One', 'wun', 'I have one notebook.', 'I have one notebook.'],
      ar: ['واحد', 'wa-hid', 'لدي كتاب واحد فقط.', 'I have only one book.'],
      fr: ['Un', 'uhn', 'Je voudrais un café, s’il vous plaît.', 'I would like one coffee, please.'],
      es: ['Uno', 'oo-noh', 'Tengo un hermano y una hermana.', 'I have one brother and one sister.'],
      de: ['Eins', 'ayns', 'Ich habe eine Frage.', 'I have one question.'],
      it: ['Uno', 'oo-no', 'Vorrei un biglietto per favore.', 'I would like one ticket please.'],
      pt: ['Um', 'oom', 'Eu tenho um cachorro.', 'I have one dog.'],
      tr: ['Bir', 'beer', 'Bir fincan çay istiyorum.', 'I want one cup of tea.'],
      zh: ['一', 'yī', '我有一本书。', 'I have one book.'],
      ja: ['一', 'i-chi', 'りんごを一つください。', 'Please give me one apple.'],
      ko: ['하나', 'ha-na', '커피 하나 주세요.', 'Please give me one coffee.'],
      ru: ['Один', 'a-deen', 'У меня есть один билет.', 'I have one ticket.'],
      hi: ['एक', 'ek', 'मेरे पास एक किताब है।', 'I have one book.']
    }
  },
  {
    id: 'num_two',
    category: 'numbers',
    meaning: 'Two',
    t: {
      en: ['Two', 'too', 'We need two tickets.', 'We need two tickets.'],
      ar: ['اثنان', 'ith-nan', 'اشتريت قلمين اثنين.', 'I bought two pens.'],
      fr: ['Deux', 'duh', 'Nous sommes deux personnes.', 'We are two people.'],
      es: ['Dos', 'dohs', 'Dos vasos de agua, por favor.', 'Two glasses of water, please.'],
      de: ['Zwei', 'tsvai', 'Ich bleibe zwei Tage hier.', 'I am staying here for two days.'],
      it: ['Due', 'doo-eh', 'Due caffè, per favore.', 'Two coffees, please.'],
      pt: ['Dois', 'doys', 'Precisamos de dois ingressos.', 'We need two tickets.'],
      tr: ['İki', 'ee-kee', 'İki bilet alabilir miyim?', 'Can I get two tickets?'],
      zh: ['二', 'èr', '我们有两个朋友。', 'We have two friends.'],
      ja: ['二', 'ni', '二時間勉強しました。', 'I studied for two hours.'],
      ko: ['둘', 'dul', '물 두 병 주세요.', 'Please give me two bottles of water.'],
      ru: ['Два', 'dva', 'У нас есть два часа.', 'We have two hours.'],
      hi: ['दो', 'do', 'हमें दो टिकट चाहिए।', 'We need two tickets.']
    }
  },
  {
    id: 'num_five',
    category: 'numbers',
    meaning: 'Five',
    t: {
      en: ['Five', 'fyv', 'The lesson starts at five.', 'The lesson starts at five.'],
      ar: ['خمسة', 'kham-sa', 'أدرس خمس دقائق كل يوم.', 'I study five minutes every day.'],
      fr: ['Cinq', 'sank', 'Le train arrive dans cinq minutes.', 'The train arrives in five minutes.'],
      es: ['Cinco', 'seen-koh', 'Trabajo cinco días a la semana.', 'I work five days a week.'],
      de: ['Fünf', 'fuenf', 'Wir treffen uns um fünf Uhr.', 'We meet at five o’clock.'],
      it: ['Cinque', 'cheen-kweh', 'Mancano cinque minuti.', 'Five minutes left.'],
      pt: ['Cinco', 'seen-koh', 'Estudo cinco palavras por dia.', 'I study five words per day.'],
      tr: ['Beş', 'besh', 'Beş dakika içinde geliyorum.', 'I am coming in five minutes.'],
      zh: ['五', 'wǔ', '现在五点了。', 'It is five o’clock now.'],
      ja: ['五', 'go', '五時に会いましょう。', 'Let us meet at five o’clock.'],
      ko: ['다섯', 'da-seot', '다섯 시에 만나요.', 'Let us meet at five o’clock.'],
      ru: ['Пять', 'pyat', 'Урок начинается в пять часов.', 'The lesson starts at five o’clock.'],
      hi: ['पाँच', 'paanch', 'कक्षा पाँच बजे शुरू होती है।', 'The class starts at five o’clock.']
    }
  },
  {
    id: 'num_ten',
    category: 'numbers',
    meaning: 'Ten',
    t: {
      en: ['Ten', 'ten', 'Learn ten new words today.', 'Learn ten new words today.'],
      ar: ['عشرة', 'a-sha-ra', 'تعلمت عشرة كلمات جديدة.', 'I learned ten new words.'],
      fr: ['Dix', 'dees', 'J’ai dix minutes pour réviser.', 'I have ten minutes to review.'],
      es: ['Diez', 'dyehs', 'Son las diez de la mañana.', 'It is ten in the morning.'],
      de: ['Zehn', 'tsayn', 'Ich lerne zehn neue Wörter.', 'I am learning ten new words.'],
      it: ['Dieci', 'dyeh-chee', 'Ho dieci minuti liberi.', 'I have ten free minutes.'],
      pt: ['Dez', 'dehz', 'Já são dez horas.', 'It is already ten o’clock.'],
      tr: ['On', 'ohn', 'Bugün on kelime öğrendim.', 'I learned ten words today.'],
      zh: ['十', 'shí', '我每天学习十分钟。', 'I study ten minutes every day.'],
      ja: ['十', 'jū', '十分だけ待ってください。', 'Please wait just ten minutes.'],
      ko: ['열', 'yeol', '하루에 단어 열 개를 외워요.', 'I memorize ten words a day.'],
      ru: ['Десять', 'dye-syat', 'Я выучил десять новых слов.', 'I learned ten new words.'],
      hi: ['दस', 'das', 'मैंने आज दस नए शब्द सीखे।', 'I learned ten new words today.']
    }
  },

  // Family (3 items)
  {
    id: 'fam_mother',
    category: 'family',
    meaning: 'Mother',
    t: {
      en: ['Mother', 'muh-ther', 'My mother loves cooking.', 'My mother loves cooking.'],
      ar: ['أم', 'umm', 'أمي معلمة في المدرسة.', 'My mother is a teacher at school.'],
      fr: ['Mère', 'mehr', 'Ma mère parle français.', 'My mother speaks French.'],
      es: ['Madre', 'mah-dreh', 'Mi madre vive en Madrid.', 'My mother lives in Madrid.'],
      de: ['Mutter', 'moo-ter', 'Meine Mutter kocht sehr gut.', 'My mother cooks very well.'],
      it: ['Madre', 'mah-dreh', 'Mia madre ama la musica.', 'My mother loves music.'],
      pt: ['Mãe', 'mah-ee', 'Minha mãe trabalha em casa.', 'My mother works at home.'],
      tr: ['Anne', 'ahn-neh', 'Annem çok güzel yemek yapar.', 'My mother cooks very well.'],
      zh: ['妈妈', 'mā ma', '我妈妈是医生。', 'My mother is a doctor.'],
      ja: ['母', 'ha-ha', '母は東京に住んでいます。', 'My mother lives in Tokyo.'],
      ko: ['어머니', 'eo-meo-ni', '어머니께서 요리를 잘하세요.', 'My mother cooks well.'],
      ru: ['Мама', 'ma-ma', 'Моя мама любит читать.', 'My mother likes reading.'],
      hi: ['माँ', 'maan', 'मेरी माँ बहुत अच्छी हैं।', 'My mother is very kind.']
    }
  },
  {
    id: 'fam_father',
    category: 'family',
    meaning: 'Father',
    t: {
      en: ['Father', 'fah-ther', 'My father works in an office.', 'My father works in an office.'],
      ar: ['أب', 'abb', 'أبي يقرأ الجريدة كل صباح.', 'My father reads the newspaper every morning.'],
      fr: ['Père', 'pehr', 'Mon père aime voyager.', 'My father likes to travel.'],
      es: ['Padre', 'pah-dreh', 'Mi padre lee muchos libros.', 'My father reads many books.'],
      de: ['Vater', 'fah-ter', 'Mein Vater fährt mit dem Zug.', 'My father travels by train.'],
      it: ['Padre', 'pah-dreh', 'Mio padre lavora in città.', 'My father works in the city.'],
      pt: ['Pai', 'pai', 'Meu pai gosta de música.', 'My father likes music.'],
      tr: ['Baba', 'bah-bah', 'Babam sabah erkenden kalkar.', 'My father wakes up early in the morning.'],
      zh: ['爸爸', 'bà ba', '我爸爸喜欢喝茶。', 'My father likes drinking tea.'],
      ja: ['父', 'chi-chi', '父はエンジニアです。', 'My father is an engineer.'],
      ko: ['아버지', 'a-beo-ji', '아버지는 회사에 가셨어요.', 'My father went to the office.'],
      ru: ['Отец', 'a-tyets', 'Мой отец работает врачом.', 'My father works as a doctor.'],
      hi: ['पिता', 'pi-taa', 'मेरे पिताजी शिक्षक हैं।', 'My father is a teacher.']
    }
  },
  {
    id: 'fam_friend',
    category: 'family',
    meaning: 'Friend',
    t: {
      en: ['Friend', 'frend', 'She is my best friend.', 'She is my best friend.'],
      ar: ['صديق', 'sa-deeq', 'هو صديقي منذ الطفولة.', 'He is my friend since childhood.'],
      fr: ['Ami', 'ah-mee', 'C’est mon meilleur ami.', 'He is my best friend.'],
      es: ['Amigo', 'ah-mee-goh', 'Mi amigo estudia español.', 'My friend studies Spanish.'],
      de: ['Freund', 'froynd', 'Mein Freund kommt aus Berlin.', 'My friend comes from Berlin.'],
      it: ['Amico', 'ah-mee-ko', 'Il mio amico abita qui vicino.', 'My friend lives nearby.'],
      pt: ['Amigo', 'ah-mee-goh', 'Ela é minha grande amiga.', 'She is my great friend.'],
      tr: ['Arkadaş', 'ahr-kah-dash', 'Arkadaşımla sinemaya gidiyoruz.', 'I am going to the cinema with my friend.'],
      zh: ['朋友', 'péng you', '他是我的好朋友。', 'He is my good friend.'],
      ja: ['友達', 'to-mo-da-chi', '友達と日本語を話します。', 'I speak Japanese with my friend.'],
      ko: ['친구', 'chin-gu', '친구와 함께 공부해요.', 'I study together with a friend.'],
      ru: ['Друг', 'droog', 'Мой друг живёт в Москве.', 'My friend lives in Moscow.'],
      hi: ['दोस्त', 'dost', 'वह मेरा सबसे अच्छा दोस्त है।', 'He is my best friend.']
    }
  },

  // Food (3 items)
  {
    id: 'food_water',
    category: 'food',
    meaning: 'Water',
    t: {
      en: ['Water', 'waw-ter', 'Can I have a glass of water?', 'Can I have a glass of water?'],
      ar: ['ماء', 'maa', 'أريد كوباً من الماء من فضلك.', 'I want a glass of water, please.'],
      fr: ['Eau', 'oh', 'Je voudrais de l’eau fraîche.', 'I would like some cold water.'],
      es: ['Agua', 'ah-gwah', 'Necesito beber más agua.', 'I need to drink more water.'],
      de: ['Wasser', 'vah-ser', 'Ein Glas Wasser, bitte.', 'A glass of water, please.'],
      it: ['Acqua', 'ahk-wah', 'Vorrei una bottiglia d’acqua.', 'I would like a bottle of water.'],
      pt: ['Água', 'ah-gwah', 'Quero um copo de água.', 'I want a glass of water.'],
      tr: ['Su', 'soo', 'Bir bardak su alabilir miyim?', 'Can I get a glass of water?'],
      zh: ['水', 'shuǐ', '请给我一杯水。', 'Please give me a glass of water.'],
      ja: ['水', 'mi-zu', 'お水をいただけますか。', 'Could I have some water?'],
      ko: ['물', 'mul', '물 한 잔 주세요.', 'Please give me a glass of water.'],
      ru: ['Вода', 'va-da', 'Можно стакан воды, пожалуйста?', 'May I have a glass of water, please?'],
      hi: ['पानी', 'paa-nee', 'मुझे एक गिलास पानी दीजिए।', 'Please give me a glass of water.']
    }
  },
  {
    id: 'food_bread',
    category: 'food',
    meaning: 'Bread',
    t: {
      en: ['Bread', 'bred', 'Fresh bread smells wonderful.', 'Fresh bread smells wonderful.'],
      ar: ['خبز', 'khubz', 'اشتريت خبزاً طازجاً اليوم.', 'I bought fresh bread today.'],
      fr: ['Pain', 'pan', 'J’achète du pain à la boulangerie.', 'I buy bread at the bakery.'],
      es: ['Pan', 'pahn', 'Comemos pan en el desayuno.', 'We eat bread for breakfast.'],
      de: ['Brot', 'broht', 'Das frische Brot schmeckt lecker.', 'The fresh bread tastes delicious.'],
      it: ['Pane', 'pah-neh', 'Il pane italiano è molto buono.', 'Italian bread is very good.'],
      pt: ['Pão', 'pown', 'Gosto de pão quente pela manhã.', 'I like warm bread in the morning.'],
      tr: ['Ekmek', 'ek-mek', 'Fırından taze ekmek aldım.', 'I bought fresh bread from the bakery.'],
      zh: ['面包', 'miàn bāo', '早餐我吃面包。', 'I eat bread for breakfast.'],
      ja: ['パン', 'pan', '朝ごはんにパンを食べます。', 'I eat bread for breakfast.'],
      ko: ['빵', 'ppang', '아침에 빵을 먹어요.', 'I eat bread in the morning.'],
      ru: ['Хлеб', 'khleb', 'Мы купили свежий хлеб.', 'We bought fresh bread.'],
      hi: ['रोटी', 'ro-tee', 'हम रात के खाने में रोटी खाते हैं।', 'We eat bread for dinner.']
    }
  },
  {
    id: 'food_coffee',
    category: 'food',
    meaning: 'Coffee',
    t: {
      en: ['Coffee', 'kaw-fee', 'I drink coffee every morning.', 'I drink coffee every morning.'],
      ar: ['قهوة', 'qah-wa', 'أشرب القهوة في الصباح.', 'I drink coffee in the morning.'],
      fr: ['Café', 'kah-fay', 'Un café sans sucre, merci.', 'A coffee without sugar, thank you.'],
      es: ['Café', 'kah-feh', '¿Quieres tomar un café?', 'Do you want to have a coffee?'],
      de: ['Kaffee', 'kah-feh', 'Ich trinke morgens gern Kaffee.', 'I like drinking coffee in the morning.'],
      it: ['Caffè', 'kahf-feh', 'Prendo un caffè espresso.', 'I will have an espresso coffee.'],
      pt: ['Café', 'kah-feh', 'O café brasileiro é famoso.', 'Brazilian coffee is famous.'],
      tr: ['Kahve', 'kah-veh', 'Türk kahvesi çok lezzetli.', 'Turkish coffee is very delicious.'],
      zh: ['咖啡', 'kā fēi', '我喜欢喝热咖啡。', 'I like drinking hot coffee.'],
      ja: ['コーヒー', 'kō-hī', '毎朝コーヒーを飲みます。', 'I drink coffee every morning.'],
      ko: ['커피', 'keo-pi', '따뜻한 커피 한 잔 마셔요.', 'I drink a cup of warm coffee.'],
      ru: ['Кофе', 'ko-fye', 'Я пью кофе каждое утро.', 'I drink coffee every morning.'],
      hi: ['कॉफ़ी', 'ko-fee', 'क्या आप कॉफ़ी पिएंगे?', 'Will you drink coffee?']
    }
  },

  // Travel (3 items)
  {
    id: 'trav_airport',
    category: 'travel',
    meaning: 'Airport',
    t: {
      en: ['Airport', 'air-port', 'We arrive at the airport early.', 'We arrive at the airport early.'],
      ar: ['مطار', 'ma-tar', 'المطار قريب من المدينة.', 'The airport is near the city.'],
      fr: ['Aéroport', 'ah-ay-roh-por', 'Le bus va à l’aéroport.', 'The bus goes to the airport.'],
      es: ['Aeropuerto', 'ah-eh-roh-pwer-toh', '¿Dónde está el aeropuerto?', 'Where is the airport?'],
      de: ['Flughafen', 'floog-hah-fen', 'Der Zug fährt direkt zum Flughafen.', 'The train goes directly to the airport.'],
      it: ['Aeroporto', 'ah-eh-ro-por-to', 'Dobbiamo andare in aeroporto.', 'We need to go to the airport.'],
      pt: ['Aeroporto', 'ah-eh-roh-por-toh', 'Chegamos cedo ao aeroporto.', 'We arrived early at the airport.'],
      tr: ['Havalimanı', 'hah-vah-lee-mah-nuh', 'Havalimanına taksiyle gittik.', 'We went to the airport by taxi.'],
      zh: ['机场', 'jī chǎng', '我们去机场接朋友。', 'We are going to the airport to pick up a friend.'],
      ja: ['空港', 'kū-kō', '空港まで電車で行きます。', 'I go to the airport by train.'],
      ko: ['공항', 'gong-hang', '공항에 일찍 도착했어요.', 'We arrived at the airport early.'],
      ru: ['Аэропорт', 'a-e-ro-port', 'Такси едет в аэропорт.', 'The taxi is going to the airport.'],
      hi: ['हवाई अड्डा', 'ha-vaa-ee ad-daa', 'हम समय पर हवाई अड्डे पहुँचे।', 'We reached the airport on time.']
    }
  },
  {
    id: 'trav_ticket',
    category: 'travel',
    meaning: 'Ticket',
    t: {
      en: ['Ticket', 'tik-it', 'Keep your train ticket ready.', 'Keep your train ticket ready.'],
      ar: ['تذكرة', 'tadh-ki-ra', 'حجزت تذكرة السفر عبر الإنترنت.', 'I booked the travel ticket online.'],
      fr: ['Billet', 'bee-yay', 'Voici mon billet de train.', 'Here is my train ticket.'],
      es: ['Boleto', 'boh-leh-toh', 'Compré un boleto de ida y vuelta.', 'I bought a round-trip ticket.'],
      de: ['Fahrkarte', 'fahr-kar-teh', 'Haben Sie Ihre Fahrkarte dabei?', 'Do you have your ticket with you?'],
      it: ['Biglietto', 'bee-lyet-to', 'Ho comprato il biglietto online.', 'I bought the ticket online.'],
      pt: ['Passagem', 'pah-sah-zhem', 'Onde compro a passagem?', 'Where do I buy the ticket?'],
      tr: ['Bilet', 'bee-let', 'Tren biletimi kontrol ettim.', 'I checked my train ticket.'],
      zh: ['票', 'piào', '我买了一张火车票。', 'I bought a train ticket.'],
      ja: ['切符', 'kip-pu', '駅の窓口で切符を買います。', 'I buy a ticket at the station counter.'],
      ko: ['표', 'pyo', '기차표를 미리 예매했어요.', 'I booked the train ticket in advance.'],
      ru: ['Билет', 'bee-lyet', 'Покажите ваш билет, пожалуйста.', 'Please show your ticket.'],
      hi: ['टिकट', 'ti-kat', 'मैंने ऑनलाइन टिकट बुक किया।', 'I booked the ticket online.']
    }
  },
  {
    id: 'trav_hotel',
    category: 'travel',
    meaning: 'Hotel',
    t: {
      en: ['Hotel', 'hoh-tel', 'The hotel is in the city center.', 'The hotel is in the city center.'],
      ar: ['فندق', 'fun-duq', 'الفندق نظيف ومريح جداً.', 'The hotel is very clean and comfortable.'],
      fr: ['Hôtel', 'oh-tel', 'Notre hôtel est près du musée.', 'Our hotel is near the museum.'],
      es: ['Hotel', 'oh-tel', 'El hotel tiene buena vista.', 'The hotel has a nice view.'],
      de: ['Hotel', 'hoh-tel', 'Das Hotel liegt im Zentrum.', 'The hotel is located in the center.'],
      it: ['Albergo', 'ahl-behr-go', 'L’albergo è vicino alla stazione.', 'The hotel is near the station.'],
      pt: ['Hotel', 'oh-tel', 'Reservamos um hotel tranquilo.', 'We booked a quiet hotel.'],
      tr: ['Otel', 'oh-tel', 'Otelimiz denize çok yakın.', 'Our hotel is very close to the sea.'],
      zh: ['酒店', 'jiǔ diàn', '这家酒店很安静。', 'This hotel is very quiet.'],
      ja: ['ホテル', 'ho-te-ru', 'ホテルの部屋を予約しました。', 'I reserved a hotel room.'],
      ko: ['호텔', 'ho-tel', '호텔이 시내 중심에 있어요.', 'The hotel is in the city center.'],
      ru: ['Отель', 'a-tel', 'Наш отель находится рядом с парком.', 'Our hotel is next to the park.'],
      hi: ['होटल', 'ho-tal', 'होटल शहर के बीच में है।', 'The hotel is in the middle of the city.']
    }
  },

  // School (2 items)
  {
    id: 'sch_book',
    category: 'school',
    meaning: 'Book',
    t: {
      en: ['Book', 'buk', 'I read a chapter from this book.', 'I read a chapter from this book.'],
      ar: ['كتاب', 'ki-tab', 'هذا الكتاب مفيد جداً لتعلم اللغة.', 'This book is very useful for learning the language.'],
      fr: ['Livre', 'leevr', 'Je lis un livre intéressant.', 'I am reading an interesting book.'],
      es: ['Libro', 'lee-broh', 'El libro está sobre la mesa.', 'The book is on the table.'],
      de: ['Buch', 'bookh', 'Dieses Buch erklärt die Grammatik gut.', 'This book explains grammar well.'],
      it: ['Libro', 'lee-bro', 'Leggo un libro ogni settimana.', 'I read a book every week.'],
      pt: ['Livro', 'lee-vroh', 'Emprestei um livro da biblioteca.', 'I borrowed a book from the library.'],
      tr: ['Kitap', 'kee-tahp', 'Her akşam biraz kitap okurum.', 'Every evening I read a book for a bit.'],
      zh: ['书', 'shū', '这本中文书很有趣。', 'This Chinese book is very interesting.'],
      ja: ['本', 'hon', '図書館で本を借りました。', 'I borrowed a book from the library.'],
      ko: ['책', 'chaek', '도서관에서 책을 읽어요.', 'I read a book at the library.'],
      ru: ['Книга', 'knee-ga', 'Эта книга очень интересная.', 'This book is very interesting.'],
      hi: ['किताब', 'ki-taab', 'यह किताब बहुत उपयोगी है।', 'This book is very useful.']
    }
  },
  {
    id: 'sch_teacher',
    category: 'school',
    meaning: 'Teacher',
    t: {
      en: ['Teacher', 'tee-cher', 'The teacher explains clearly.', 'The teacher explains clearly.'],
      ar: ['معلم', 'mu-al-lim', 'المعلم يشرح الدرس بوضوح.', 'The teacher explains the lesson clearly.'],
      fr: ['Professeur', 'proh-feh-sur', 'Le professeur aide les étudiants.', 'The teacher helps the students.'],
      es: ['Profesor', 'proh-feh-sor', 'Nuestro profesor es muy paciente.', 'Our teacher is very patient.'],
      de: ['Lehrer', 'leh-rer', 'Der Lehrer beantwortet jede Frage.', 'The teacher answers every question.'],
      it: ['Insegnante', 'een-seh-nyahn-teh', 'L’insegnante parla lentamente.', 'The teacher speaks slowly.'],
      pt: ['Professor', 'proh-feh-sor', 'O professor deu um ótimo exemplo.', 'The teacher gave a great example.'],
      tr: ['Öğretmen', 'oh-ret-men', 'Öğretmenimiz yeni kelimeler öğretti.', 'Our teacher taught new words.'],
      zh: ['老师', 'lǎo shī', '老师耐心地回答问题。', 'The teacher patiently answers questions.'],
      ja: ['先生', 'sen-sei', '先生の説明はとても分かりやすいです。', 'The teacher’s explanation is very easy to understand.'],
      ko: ['선생님', 'seon-saeng-nim', '선생님께서 쉽게 설명해 주세요.', 'The teacher explains things easily.'],
      ru: ['Учитель', 'oo-chee-tyel', 'Учитель проверяет домашнее задание.', 'The teacher checks the homework.'],
      hi: ['अध्यापक', 'adh-yaa-pak', 'अध्यापक छात्रों की मदद करते हैं।', 'The teacher helps the students.']
    }
  },

  // Work (2 items)
  {
    id: 'work_meeting',
    category: 'work',
    meaning: 'Meeting',
    t: {
      en: ['Meeting', 'mee-ting', 'The team meeting starts at ten.', 'The team meeting starts at ten.'],
      ar: ['اجتماع', 'ij-ti-ma', 'لدينا اجتماع مهم اليوم.', 'We have an important meeting today.'],
      fr: ['Réunion', 'ray-oo-nyohn', 'La réunion commence à neuf heures.', 'The meeting starts at nine o’clock.'],
      es: ['Reunión', 'reh-oo-nyohn', 'Tengo una reunión con el equipo.', 'I have a meeting with the team.'],
      de: ['Besprechung', 'beh-shpreh-khung', 'Die Besprechung dauert dreißig Minuten.', 'The meeting lasts thirty minutes.'],
      it: ['Riunione', 'ryoo-nyoh-neh', 'La riunione è stata molto utile.', 'The meeting was very useful.'],
      pt: ['Reunião', 'heh-oo-nyown', 'Temos uma reunião pela manhã.', 'We have a meeting in the morning.'],
      tr: ['Toplantı', 'top-lahn-tuh', 'Saat onda toplantımız var.', 'We have a meeting at ten o’clock.'],
      zh: ['会议', 'huì yì', '下午有一个团队会议。', 'There is a team meeting in the afternoon.'],
      ja: ['会議', 'kai-gi', '午後の会議に参加します。', 'I will attend the afternoon meeting.'],
      ko: ['회의', 'hoe-ui', '오전 열 시에 회의가 있어요.', 'There is a meeting at ten in the morning.'],
      ru: ['Встреча', 'vstrye-cha', 'Рабочая встреча пройдёт онлайн.', 'The work meeting will take place online.'],
      hi: ['बैठक', 'bai-thak', 'हमारी टीम की बैठक सुबह है।', 'Our team meeting is in the morning.']
    }
  },
  {
    id: 'work_office',
    category: 'work',
    meaning: 'Office',
    t: {
      en: ['Office', 'aw-fis', 'I work at the office three days a week.', 'I work at the office three days a week.'],
      ar: ['مكتب', 'mak-tab', 'أعمل في مكتب هادئ.', 'I work in a quiet office.'],
      fr: ['Bureau', 'byoo-roh', 'Je vais au bureau en métro.', 'I go to the office by subway.'],
      es: ['Oficina', 'oh-fee-see-nah', 'La oficina está en el tercer piso.', 'The office is on the third floor.'],
      de: ['Büro', 'byoo-roh', 'Mein Büro hat viel Licht.', 'My office has plenty of light.'],
      it: ['Ufficio', 'oof-fee-cho', 'Lavoro in ufficio fino alle cinque.', 'I work in the office until five.'],
      pt: ['Escritório', 'ehs-kree-toh-ryoh', 'O escritório fica perto daqui.', 'The office is near here.'],
      tr: ['Ofis', 'oh-fees', 'Bugün ofiste çalışıyorum.', 'I am working at the office today.'],
      zh: ['办公室', 'bàn gōng shì', '她的办公室很整洁。', 'Her office is very tidy.'],
      ja: ['オフィス', 'o-fi-su', '新しいオフィスは駅に近いです。', 'The new office is close to the station.'],
      ko: ['사무실', 'sa-mu-sil', '사무실이 아주 조용해요.', 'The office is very quiet.'],
      ru: ['Офис', 'o-fees', 'Наш офис открывается в девять.', 'Our office opens at nine.'],
      hi: ['दफ़्तर', 'daf-tar', 'मैं सुबह नौ बजे दफ़्तर जाता हूँ।', 'I go to the office at nine in the morning.']
    }
  },

  // Technology (2 items)
  {
    id: 'tech_computer',
    category: 'technology',
    meaning: 'Computer',
    t: {
      en: ['Computer', 'kom-pyoo-ter', 'I practice languages on my computer.', 'I practice languages on my computer.'],
      ar: ['حاسوب', 'ha-soob', 'أستخدم الحاسوب للدراسة والعمل.', 'I use the computer for study and work.'],
      fr: ['Ordinateur', 'or-dee-nah-tur', 'Mon ordinateur est très rapide.', 'My computer is very fast.'],
      es: ['Computadora', 'kom-poo-tah-doh-rah', 'Estudio con mi computadora.', 'I study with my computer.'],
      de: ['Computer', 'kom-pyoo-ter', 'Der Computer hilft beim Lernen.', 'The computer helps with learning.'],
      it: ['Computer', 'kom-pyoo-ter', 'Uso il computer ogni giorno.', 'I use the computer every day.'],
      pt: ['Computador', 'kom-poo-tah-dor', 'Preciso reiniciar o computador.', 'I need to restart the computer.'],
      tr: ['Bilgisayar', 'beel-gee-sah-yahr', 'Bilgisayarda yeni bir proje yapıyorum.', 'I am working on a new project on the computer.'],
      zh: ['电脑', 'diàn nǎo', '我用电脑学外语。', 'I use a computer to learn foreign languages.'],
      ja: ['パソコン', 'pa-so-kon', 'パソコンで毎日練習します。', 'I practice every day on my computer.'],
      ko: ['컴퓨터', 'keom-pyu-teo', '컴퓨터로 한국어를 공부해요.', 'I study Korean on the computer.'],
      ru: ['Компьютер', 'kom-pyoo-ter', 'Я работаю за компьютером.', 'I work on the computer.'],
      hi: ['कंप्यूटर', 'kam-pyoo-tar', 'मैं कंप्यूटर पर अभ्यास करता हूँ।', 'I practice on the computer.']
    }
  },
  {
    id: 'tech_internet',
    category: 'technology',
    meaning: 'Internet',
    t: {
      en: ['Internet', 'in-ter-net', 'The internet connection is stable.', 'The internet connection is stable.'],
      ar: ['إنترنت', 'in-ter-net', 'الاتصال بالإنترنت سريع اليوم.', 'The internet connection is fast today.'],
      fr: ['Internet', 'an-tehr-net', 'Internet facilite l’apprentissage.', 'The internet makes learning easier.'],
      es: ['Internet', 'een-ter-net', 'Busco información en internet.', 'I look for information on the internet.'],
      de: ['Internet', 'in-ter-net', 'Das Internet funktioniert gut.', 'The internet works well.'],
      it: ['Internet', 'een-ter-net', 'La connessione internet è veloce.', 'The internet connection is fast.'],
      pt: ['Internet', 'een-tehr-neh-chee', 'A internet ajuda nos estudos.', 'The internet helps with studies.'],
      tr: ['İnternet', 'een-ter-net', 'İnternet bağlantısı çok güçlü.', 'The internet connection is very strong.'],
      zh: ['互联网', 'hù lián wǎng', '互联网让世界更近。', 'The internet brings the world closer.'],
      ja: ['インターネット', 'in-tā-net-to', 'インターネットで調べます。', 'I look it up on the internet.'],
      ko: ['인터넷', 'in-teo-net', '인터넷 연결이 안정적이에요.', 'The internet connection is stable.'],
      ru: ['Интернет', 'een-ter-net', 'В интернете много полезных курсов.', 'There are many useful courses on the internet.'],
      hi: ['इंटरनेट', 'in-tar-net', 'इंटरनेट से सीखना आसान है।', 'Learning through the internet is easy.']
    }
  },

  // Daily routines (2 items)
  {
    id: 'daily_study',
    category: 'daily_routines',
    meaning: 'To study',
    t: {
      en: ['To study', 'stuh-dee', 'I study for fifteen minutes daily.', 'I study for fifteen minutes daily.'],
      ar: ['يدرس', 'yad-rus', 'أدرس اللغة العربية كل مساء.', 'I study Arabic every evening.'],
      fr: ['Étudier', 'ay-tyoo-dyay', 'J’aime étudier le matin.', 'I like to study in the morning.'],
      es: ['Estudiar', 'ehs-too-dyar', 'Voy a estudiar vocabulario hoy.', 'I am going to study vocabulary today.'],
      de: ['Lernen', 'lehr-nen', 'Wir lernen zusammen neue Sätze.', 'We learn new sentences together.'],
      it: ['Studiare', 'stoo-dyah-reh', 'Mi piace studiare le lingue.', 'I like studying languages.'],
      pt: ['Estudar', 'ehs-too-dar', 'Preciso estudar todos os dias.', 'I need to study every day.'],
      tr: ['Çalışmak', 'chah-luhsh-mahk', 'Her gün düzenli çalışıyorum.', 'I study regularly every day.'],
      zh: ['学习', 'xué xí', '我每天学习新词语。', 'I study new words every day.'],
      ja: ['勉強する', 'ben-kyō su-ru', '毎日少しずつ勉強します。', 'I study a little bit every day.'],
      ko: ['공부하다', 'gong-bu-ha-da', '매일 조금씩 공부해요.', 'I study a little every day.'],
      ru: ['Учиться', 'oo-cheet-sya', 'Важно учиться каждый день.', 'It is important to study every day.'],
      hi: ['पढ़ना', 'padh-naa', 'मैं रोज़ अभ्यास करता हूँ।', 'I practice every day.']
    }
  },
  {
    id: 'daily_sleep',
    category: 'daily_routines',
    meaning: 'To sleep',
    t: {
      en: ['To sleep', 'sleep', 'Good rest helps memory.', 'Good rest helps memory.'],
      ar: ['ينام', 'ya-nam', 'أنام مبكراً في أيام العمل.', 'I sleep early on workdays.'],
      fr: ['Dormir', 'dor-meer', 'Il faut dormir huit heures.', 'One must sleep eight hours.'],
      es: ['Dormir', 'dor-meer', 'Necesito dormir bien esta noche.', 'I need to sleep well tonight.'],
      de: ['Schlafen', 'shlah-fen', 'Ich gehe um zehn Uhr schlafen.', 'I go to sleep at ten o’clock.'],
      it: ['Dormire', 'dor-mee-reh', 'Dormire bene aiuta la memoria.', 'Sleeping well helps memory.'],
      pt: ['Dormir', 'dor-meer', 'Vou dormir cedo hoje.', 'I am going to sleep early today.'],
      tr: ['Uyumak', 'oo-yoo-mahk', 'Gece erken uyumak sağlıklıdır.', 'Sleeping early at night is healthy.'],
      zh: ['睡觉', 'shuì jiào', '我晚上十一点睡觉。', 'I go to sleep at eleven at night.'],
      ja: ['寝る', 'ne-ru', '今日は早く寝ます。', 'I will go to sleep early today.'],
      ko: ['자다', 'ja-da', '충분히 자면 집중이 잘 돼요.', 'When you sleep enough, you focus well.'],
      ru: ['Спать', 'spat', 'Я ложусь спать в одиннадцать.', 'I go to sleep at eleven.'],
      hi: ['सोना', 'so-naa', 'समय पर सोना सेहत के लिए अच्छा है।', 'Sleeping on time is good for health.']
    }
  },

  // Common expressions (4 items)
  {
    id: 'expr_thank_you',
    category: 'common_expressions',
    meaning: 'Thank you',
    t: {
      en: ['Thank you', 'thank yoo', 'Thank you very much for your help!', 'Thank you very much for your help!'],
      ar: ['شكراً لك', 'shuk-ran lak', 'شكراً لك على مساعدتك.', 'Thank you for your help.'],
      fr: ['Merci', 'mehr-see', 'Merci beaucoup pour votre aide.', 'Thank you very much for your help.'],
      es: ['Gracias', 'grah-syahs', 'Muchas gracias por tu ayuda.', 'Thank you very much for your help.'],
      de: ['Danke', 'dahn-keh', 'Vielen Dank für deine Hilfe!', 'Thank you very much for your help!'],
      it: ['Grazie', 'grah-tsyeh', 'Grazie mille per l’aiuto.', 'Thank you very much for the help.'],
      pt: ['Obrigado', 'oh-bree-gah-doh', 'Muito obrigado pela ajuda!', 'Thank you very much for the help!'],
      tr: ['Teşekkür ederim', 'teh-shek-koor eh-deh-reem', 'Yardımın için teşekkür ederim.', 'Thank you for your help.'],
      zh: ['谢谢', 'xiè xie', '非常感谢你的帮助。', 'Thank you very much for your help.'],
      ja: ['ありがとう', 'a-ri-ga-tō', '手伝ってくれてありがとう。', 'Thank you for helping me.'],
      ko: ['감사합니다', 'gam-sa-ham-ni-da', '도와주셔서 감사합니다.', 'Thank you for helping me.'],
      ru: ['Спасибо', 'spa-see-ba', 'Большое спасибо за помощь!', 'Thank you very much for the help!'],
      hi: ['धन्यवाद', 'dhan-ya-vaad', 'आपकी मदद के लिए धन्यवाद।', 'Thank you for your help.']
    }
  },
  {
    id: 'expr_please',
    category: 'common_expressions',
    meaning: 'Please',
    t: {
      en: ['Please', 'pleez', 'Please speak slowly.', 'Please speak slowly.'],
      ar: ['من فضلك', 'min fad-lik', 'تحدث ببطء من فضلك.', 'Speak slowly, please.'],
      fr: ['S’il vous plaît', 'seel voo pleh', 'Répétez, s’il vous plaît.', 'Repeat, please.'],
      es: ['Por favor', 'por fah-vor', 'Habla más despacio, por favor.', 'Speak more slowly, please.'],
      de: ['Bitte', 'bit-teh', 'Sprechen Sie bitte langsamer.', 'Please speak more slowly.'],
      it: ['Per favore', 'per fah-voh-reh', 'Può ripetere, per favore?', 'Can you repeat, please?'],
      pt: ['Por favor', 'por fah-vor', 'Fale devagar, por favor.', 'Speak slowly, please.'],
      tr: ['Lütfen', 'loot-fen', 'Lütfen biraz daha yavaş konuşun.', 'Please speak a little more slowly.'],
      zh: ['请', 'qǐng', '请再说一遍。', 'Please say it again.'],
      ja: ['お願いします', 'o-ne-gai shi-masu', 'もう一度お願いします。', 'One more time, please.'],
      ko: ['제발 / 주세요', 'ju-se-yo', '천천히 말해 주세요.', 'Please speak slowly.'],
      ru: ['Пожалуйста', 'pa-zha-loo-sta', 'Говорите медленнее, пожалуйста.', 'Speak more slowly, please.'],
      hi: ['कृपया', 'kri-pa-yaa', 'कृपया धीरे बोलिए।', 'Please speak slowly.']
    }
  },
  {
    id: 'expr_excuse_me',
    category: 'common_expressions',
    meaning: 'Excuse me',
    t: {
      en: ['Excuse me', 'ek-skyooz mee', 'Excuse me, where is the station?', 'Excuse me, where is the station?'],
      ar: ['عفواً', 'af-wan', 'عفواً، أين المحطة؟', 'Excuse me, where is the station?'],
      fr: ['Excusez-moi', 'eks-kyoo-zay mwah', 'Excusez-moi, où est la gare ?', 'Excuse me, where is the station?'],
      es: ['Disculpe', 'dees-kool-peh', 'Disculpe, ¿dónde está el metro?', 'Excuse me, where is the subway?'],
      de: ['Entschuldigung', 'ent-shul-dee-gung', 'Entschuldigung, wo ist der Bahnhof?', 'Excuse me, where is the train station?'],
      it: ['Mi scusi', 'mee skoo-zee', 'Mi scusi, dov’è la stazione?', 'Excuse me, where is the station?'],
      pt: ['Com licença', 'kohm lee-sehn-sah', 'Com licença, onde fica a estação?', 'Excuse me, where is the station?'],
      tr: ['Afedersiniz', 'ah-feh-der-see-neez', 'Afedersiniz, istasyon nerede?', 'Excuse me, where is the station?'],
      zh: ['请问', 'qǐng wèn', '请问，地铁站在哪里？', 'Excuse me, where is the subway station?'],
      ja: ['すみません', 'su-mi-ma-sen', 'すみません、駅はどこですか。', 'Excuse me, where is the station?'],
      ko: ['실례합니다', 'sil-lye-ham-ni-da', '실례지만 역이 어디예요?', 'Excuse me, where is the station?'],
      ru: ['Извините', 'eez-vee-nee-tye', 'Извините, где находится вокзал?', 'Excuse me, where is the train station?'],
      hi: ['माफ़ कीजिए', 'maaf kee-ji-ye', 'माफ़ कीजिए, स्टेशन कहाँ है?', 'Excuse me, where is the station?']
    }
  },
  {
    id: 'expr_understand',
    category: 'common_expressions',
    meaning: 'I understand',
    t: {
      en: ['I understand', 'ai un-der-stand', 'Yes, I understand the sentence.', 'Yes, I understand the sentence.'],
      ar: ['أنا أفهم', 'a-na af-ham', 'نعم، أنا أفهم هذا الدرس.', 'Yes, I understand this lesson.'],
      fr: ['Je comprends', 'zhuh kohm-prahn', 'Oui, je comprends très bien.', 'Yes, I understand very well.'],
      es: ['Entiendo', 'ehn-tyehn-doh', 'Ahora entiendo la regla.', 'Now I understand the rule.'],
      de: ['Ich verstehe', 'ikh fer-shteh-eh', 'Ja, ich verstehe das Wort.', 'Yes, I understand the word.'],
      it: ['Capisco', 'kah-pees-ko', 'Sì, capisco cosa intendi.', 'Yes, I understand what you mean.'],
      pt: ['Eu entendo', 'eh-oo ehn-tehn-doh', 'Sim, eu entendo perfeitamente.', 'Yes, I understand perfectly.'],
      tr: ['Anlıyorum', 'ahn-luh-yo-room', 'Evet, şimdi daha iyi anlıyorum.', 'Yes, now I understand better.'],
      zh: ['我明白了', 'wǒ míng bai le', '好的，我明白了。', 'Okay, I understand now.'],
      ja: ['分かりました', 'wa-ka-ri-ma-shi-ta', 'はい、よく分かりました。', 'Yes, I understood well.'],
      ko: ['이해했어요', 'i-hae-hae-sseo-yo', '네, 이제 이해했어요.', 'Yes, I understand now.'],
      ru: ['Я понимаю', 'ya pa-nee-ma-yoo', 'Да, я хорошо вас понимаю.', 'Yes, I understand you well.'],
      hi: ['मैं समझ गया', 'main sa-majh ga-yaa', 'हाँ, मैं अब समझ गया।', 'Yes, I understand now.']
    }
  }
];

const GRAMMAR_TOPICS = [
  {
    id: 'gram_pronouns',
    minLevel: 'A0',
    title: 'Personal Pronouns & Identity',
    summary: 'Learn how to refer to yourself and others naturally when introducing yourself.',
    rules: [
      'Use first-person singular ("I") to share your name, origin, and preferences.',
      'Polite and informal second-person forms ("you") vary in many languages—start with the polite form in unfamiliar settings.',
      'Pronouns often pair directly with "to be" or "to have" in simple present statements.'
    ],
    commonMistake: 'Dropping politeness markers in formal settings or mixing singular and plural pronouns.',
    sampleKeys: ['greet_hello', 'greet_how_are_you', 'fam_friend']
  },
  {
    id: 'gram_present',
    minLevel: 'A1',
    title: 'Present Tense & Daily Actions',
    summary: 'Describe habits, routines, and things happening right now.',
    rules: [
      'Present tense expresses daily habits ("I study every day") and general facts.',
      'Watch verb endings or particles that match the subject.',
      'Time words like "today" or "every morning" usually anchor the sentence cleanly.'
    ],
    commonMistake: 'Using the base dictionary infinitive directly without adapting it to the subject.',
    sampleKeys: ['daily_study', 'food_coffee', 'work_office']
  },
  {
    id: 'gram_questions',
    minLevel: 'A2',
    title: 'Asking Polite Questions',
    summary: 'Form clear yes/no and information questions for travel, food, and daily life.',
    rules: [
      'Polite requests often begin or end with "please" or "excuse me".',
      'Question words ("where", "how", "what") identify the exact detail you want.',
      'Rising intonation signals a question in spoken conversation.'
    ],
    commonMistake: 'Forgetting question particles or leaving statement word order unchanged when inversion is expected.',
    sampleKeys: ['expr_excuse_me', 'trav_airport', 'food_water']
  },
  {
    id: 'gram_negation_structure',
    minLevel: 'B1',
    title: 'Sentence Structure & Negation',
    summary: 'Build balanced affirmative and negative sentences with clear word order.',
    rules: [
      'Negation markers attach either before the verb, around the verb, or as a verb suffix depending on the language.',
      'Keep time, subject, verb, and object in the natural order of the target language.',
      'Pair conjunctions ("and", "because") cleanly to connect two ideas.'
    ],
    commonMistake: 'Translating word-for-word from your native language word order.',
    sampleKeys: ['expr_understand', 'sch_book', 'tech_computer']
  }
];

module.exports = {
  VOCAB_CATEGORIES,
  VOCAB_ITEMS,
  GRAMMAR_TOPICS
};
