// lessons.js — программа уроков по порядку.
// В каждом уроке 5 слов (words) и 3 короткие фразы (phrases).
//   en — как пишется; tr — транскрипция (американское произношение: голос озвучки американский);
//   ru_say — как читать русскими буквами, ударение знаком ́ (только в словах из двух и больше слогов);
//   ru — перевод; pic — картинка (пока эмодзи, позже можно заменить рисунками).
// Озвучка: audio/words/<audioName(en)>.mp3 — делает tools\gen_words.py (берёт всё отсюда).
// Контент пишем сами, учебники не копируем.

// имя файла записи: «Coffee with milk, please.» → coffee_with_milk_please
function audioName(text) {
    return String(text).toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
}

const LESSONS = [
    {
        id: 'hello',
        title: 'Здороваемся',
        intro: 'Самые нужные слова: поздороваться, попрощаться, сказать «да» и «нет».',
        skill: 'Теперь вы можете вежливо поздороваться, поблагодарить и попрощаться.',
        words: [
            { en: 'hello',   tr: '[həˈloʊ]',  ru_say: 'хэло́у',  ru: 'здравствуйте, привет', pic: '🤗' },
            { en: 'goodbye', tr: '[ɡʊdˈbaɪ]', ru_say: 'гудба́й', ru: 'до свидания',          pic: '👋' },
            { en: 'yes',     tr: '[jes]',     ru_say: 'йес',     ru: 'да',                   pic: '👍' },
            { en: 'no',      tr: '[noʊ]',     ru_say: 'ноу',     ru: 'нет',                  pic: '🙅' },
            { en: 'please',  tr: '[pliːz]',   ru_say: 'плиз',    ru: 'пожалуйста',           pic: '🙏' }
        ],
        phrases: [
            { en: 'Thank you.',     ru_say: 'сэ́нк ю',       ru: 'Спасибо.' },
            { en: 'Yes, please.',   ru_say: 'йес, плиз',     ru: 'Да, пожалуйста.' },
            { en: 'No, thank you.', ru_say: 'ноу, сэ́нк ю',  ru: 'Нет, спасибо.' }
        ]
    },
    {
        id: 'meet',
        title: 'Знакомимся',
        intro: 'Как назвать себя и сказать, откуда вы.',
        skill: 'Теперь вы можете познакомиться: назвать себя и сказать, откуда вы.',
        words: [
            { en: 'name',   tr: '[neɪm]',     ru_say: 'нэйм',    ru: 'имя',      pic: '🏷️' },
            { en: 'friend', tr: '[frend]',    ru_say: 'фрэнд',   ru: 'друг',     pic: '🤝' },
            { en: 'family', tr: '[ˈfæməli]',  ru_say: 'фэ́мили', ru: 'семья',    pic: '👨‍👩‍👧' },
            { en: 'Russia', tr: '[ˈrʌʃə]',    ru_say: 'ра́ша',   ru: 'Россия',   pic: '🗺️' },
            { en: 'good',   tr: '[ɡʊd]',      ru_say: 'гуд',     ru: 'хороший',  pic: '😊' }
        ],
        phrases: [
            { en: 'My name is Anna.',  ru_say: 'май нэйм из а́нна',  ru: 'Меня зовут Анна.' },
            { en: 'I am from Russia.', ru_say: 'ай эм фрам ра́ша',   ru: 'Я из России.' },
            { en: 'Nice to meet you.', ru_say: 'найс ту мит ю',      ru: 'Приятно познакомиться.' }
        ]
    },
    {
        id: 'cafe',
        title: 'В кафе',
        intro: 'Пять слов, которые пригодятся в кафе.',
        skill: 'Теперь вы можете заказать чай или кофе.',
        words: [
            { en: 'tea',    tr: '[tiː]',     ru_say: 'ти',      ru: 'чай',    pic: '🍵' },
            { en: 'coffee', tr: '[ˈkɔːfi]',  ru_say: 'ко́фи',   ru: 'кофе',   pic: '☕' },
            { en: 'water',  tr: '[ˈwɔːtər]', ru_say: 'уо́тэр',  ru: 'вода',   pic: '💧' },
            { en: 'milk',   tr: '[mɪlk]',    ru_say: 'милк',    ru: 'молоко', pic: '🥛' },
            { en: 'sugar',  tr: '[ˈʃʊɡər]',  ru_say: 'шу́гэр',  ru: 'сахар',  pic: '🍬' }
        ],
        phrases: [
            { en: 'Tea, please.',              ru_say: 'ти, плиз',                ru: 'Чай, пожалуйста.' },
            { en: 'Coffee with milk, please.', ru_say: 'ко́фи уиз милк, плиз',   ru: 'Кофе с молоком, пожалуйста.' },
            { en: 'Without sugar, please.',    ru_say: 'уиза́ут шу́гэр, плиз',  ru: 'Без сахара, пожалуйста.' }
        ]
    },
    {
        id: 'numbers',
        title: 'Считаем до пяти',
        intro: 'Числа от одного до пяти: сколько чашек, сколько человек.',
        skill: 'Теперь вы можете сказать, сколько вам нужно: две чашки, столик на двоих.',
        words: [
            { en: 'one',   tr: '[wʌn]',  ru_say: 'уан',  ru: 'один',   pic: '1️⃣' },
            { en: 'two',   tr: '[tuː]',  ru_say: 'ту',   ru: 'два',    pic: '2️⃣' },
            { en: 'three', tr: '[θriː]', ru_say: 'сри',  ru: 'три',    pic: '3️⃣' },
            { en: 'four',  tr: '[fɔːr]', ru_say: 'фор',  ru: 'четыре', pic: '4️⃣' },
            { en: 'five',  tr: '[faɪv]', ru_say: 'файв', ru: 'пять',   pic: '5️⃣' }
        ],
        phrases: [
            { en: 'Two teas, please.',      ru_say: 'ту тиз, плиз',            ru: 'Два чая, пожалуйста.' },
            { en: 'Table for two, please.', ru_say: 'тэйбл фор ту, плиз',      ru: 'Столик на двоих, пожалуйста.' },
            { en: 'One coffee, please.',    ru_say: 'уан ко́фи, плиз',         ru: 'Один кофе, пожалуйста.' }
        ]
    },
    {
        id: 'shop',
        title: 'В магазине',
        intro: 'Купить хлеб и фрукты, спросить цену, заплатить.',
        skill: 'Теперь вы можете спросить цену и заплатить картой.',
        words: [
            { en: 'shop',  tr: '[ʃɑːp]',    ru_say: 'шоп',    ru: 'магазин',      pic: '🏪' },
            { en: 'bread', tr: '[bred]',    ru_say: 'брэд',   ru: 'хлеб',         pic: '🍞' },
            { en: 'apple', tr: '[ˈæpəl]',   ru_say: 'э́пл',   ru: 'яблоко',       pic: '🍎' },
            { en: 'money', tr: '[ˈmʌni]',   ru_say: 'ма́ни',  ru: 'деньги',       pic: '💵' },
            { en: 'bag',   tr: '[bæɡ]',     ru_say: 'бэг',    ru: 'пакет, сумка', pic: '🛍️' }
        ],
        phrases: [
            { en: 'How much is it?',    ru_say: 'ха́у мач из ит',      ru: 'Сколько это стоит?' },
            { en: 'A bag, please.',     ru_say: 'э бэг, плиз',         ru: 'Пакет, пожалуйста.' },
            { en: 'Can I pay by card?', ru_say: 'кэн ай пэй бай кард', ru: 'Можно заплатить картой?' }
        ]
    },
    {
        id: 'grandchildren',
        title: 'Разговор с внуками',
        intro: 'Тёплые слова для внуков: похвалить, спросить, как дела.',
        skill: 'Теперь вы можете спросить внуков, как дела, и похвалить их по-английски.',
        words: [
            { en: 'grandson',      tr: '[ˈɡrænsʌn]',     ru_say: 'грэ́нсан',    ru: 'внук',      pic: '👦' },
            { en: 'granddaughter', tr: '[ˈɡrændɔːtər]',  ru_say: 'грэ́ндотэр',  ru: 'внучка',    pic: '👧' },
            { en: 'love',          tr: '[lʌv]',          ru_say: 'лав',          ru: 'любовь, любить', pic: '❤️' },
            { en: 'beautiful',     tr: '[ˈbjuːtɪfəl]',   ru_say: 'бью́тифул',   ru: 'красивый',  pic: '🌸' },
            { en: 'well done',     tr: '[wel dʌn]',      ru_say: 'уэл дан',      ru: 'молодец',   pic: '👏' }
        ],
        phrases: [
            { en: 'I love you.',           ru_say: 'ай лав ю',           ru: 'Я тебя люблю.' },
            { en: 'How are you?',          ru_say: 'ха́у ар ю',          ru: 'Как дела?' },
            { en: 'I am fine, thank you.', ru_say: 'ай эм файн, сэ́нк ю', ru: 'У меня всё хорошо, спасибо.' }
        ]
    },
    {
        id: 'phone',
        title: 'Телефон',
        intro: 'Английские кнопки в телефоне и фразы для звонка.',
        skill: 'Теперь вы понимаете главные кнопки в телефоне и можете попросить перезвонить.',
        words: [
            { en: 'next',     tr: '[nekst]',     ru_say: 'нэкст',     ru: 'далее',      pic: '⏭️' },
            { en: 'back',     tr: '[bæk]',       ru_say: 'бэк',       ru: 'назад',      pic: '↩️' },
            { en: 'cancel',   tr: '[ˈkænsəl]',   ru_say: 'кэ́нсэл',   ru: 'отмена',     pic: '✖️' },
            { en: 'delete',   tr: '[dɪˈliːt]',   ru_say: 'дили́т',    ru: 'удалить',    pic: '🗑️' },
            { en: 'settings', tr: '[ˈsetɪŋz]',   ru_say: 'сэ́тингз',  ru: 'настройки',  pic: '⚙️' }
        ],
        phrases: [
            { en: 'Call me, please.',   ru_say: 'кол ми, плиз',     ru: 'Позвони мне, пожалуйста.' },
            { en: 'Send me a photo.',   ru_say: 'сэнд ми э фо́утоу', ru: 'Пришли мне фото.' },
            { en: "I can't hear you.",  ru_say: 'ай кэнт хир ю',    ru: 'Я тебя не слышу.' }
        ]
    },
    {
        id: 'signs',
        title: 'Надписи и вывески',
        intro: 'Слова, которые встречаются на дверях и табличках.',
        skill: 'Теперь вы понимаете надписи на дверях и найдёте выход.',
        words: [
            { en: 'open',   tr: '[ˈoʊpən]', ru_say: 'о́упэн', ru: 'открыто',   pic: '🟢' },
            { en: 'closed', tr: '[kloʊzd]', ru_say: 'клоузд', ru: 'закрыто',   pic: '🔴' },
            { en: 'exit',   tr: '[ˈeɡzɪt]', ru_say: 'э́гзит', ru: 'выход',     pic: '🚪' },
            { en: 'push',   tr: '[pʊʃ]',    ru_say: 'пуш',    ru: 'от себя',   pic: '👉' },
            { en: 'pull',   tr: '[pʊl]',    ru_say: 'пул',    ru: 'на себя',   pic: '👈' }
        ],
        phrases: [
            { en: 'Is it open?',        ru_say: 'из ит о́упэн',    ru: 'Открыто?' },
            { en: 'Where is the exit?', ru_say: 'уэр из зи э́гзит', ru: 'Где выход?' },
            { en: 'It is closed.',      ru_say: 'ит из клоузд',    ru: 'Закрыто.' }
        ]
    },
    {
        id: 'airport',
        title: 'В аэропорту',
        intro: 'Паспорт, билет, чемодан — всё, что нужно в аэропорту.',
        skill: 'Теперь вы можете пройти регистрацию и найти свой выход на посадку.',
        words: [
            { en: 'airport',  tr: '[ˈerpɔːrt]',   ru_say: 'э́рпорт',  ru: 'аэропорт',           pic: '✈️' },
            { en: 'ticket',   tr: '[ˈtɪkɪt]',     ru_say: 'ти́кит',   ru: 'билет',              pic: '🎫' },
            { en: 'passport', tr: '[ˈpæspɔːrt]',  ru_say: 'пэ́спорт', ru: 'паспорт',            pic: '🛂' },
            { en: 'suitcase', tr: '[ˈsuːtkeɪs]',  ru_say: 'су́ткейс', ru: 'чемодан',            pic: '🧳' },
            { en: 'gate',     tr: '[ɡeɪt]',       ru_say: 'гейт',     ru: 'выход на посадку',   pic: '🛫' }
        ],
        phrases: [
            { en: 'Here is my passport.', ru_say: 'хир из май пэ́спорт', ru: 'Вот мой паспорт.' },
            { en: 'Where is gate five?',  ru_say: 'уэр из гейт файв',    ru: 'Где выход номер пять?' },
            { en: 'Window seat, please.', ru_say: 'уи́ндоу сит, плиз',   ru: 'Место у окна, пожалуйста.' }
        ]
    },
    {
        id: 'hotel',
        title: 'В гостинице',
        intro: 'Заселиться, взять ключ и узнать про завтрак.',
        skill: 'Теперь вы можете заселиться в гостиницу и спросить про завтрак.',
        words: [
            { en: 'hotel',     tr: '[hoʊˈtel]',     ru_say: 'хоуте́л',   ru: 'гостиница', pic: '🏨' },
            { en: 'room',      tr: '[ruːm]',        ru_say: 'рум',       ru: 'номер, комната', pic: '🛏️' },
            { en: 'key',       tr: '[kiː]',         ru_say: 'ки',        ru: 'ключ',      pic: '🔑' },
            { en: 'towel',     tr: '[ˈtaʊəl]',      ru_say: 'та́уэл',    ru: 'полотенце', pic: '🛁' },
            { en: 'breakfast', tr: '[ˈbrekfəst]',   ru_say: 'брэ́кфаст', ru: 'завтрак',   pic: '🍳' }
        ],
        phrases: [
            { en: 'I have a booking.',        ru_say: 'ай хэв э бу́кинг',    ru: 'У меня забронировано.' },
            { en: 'What time is breakfast?',  ru_say: 'уат тайм из брэ́кфаст', ru: 'Во сколько завтрак?' },
            { en: 'My key, please.',          ru_say: 'май ки, плиз',        ru: 'Мой ключ, пожалуйста.' }
        ]
    },
    {
        id: 'city',
        title: 'В городе',
        intro: 'Найти туалет, понять «налево-направо», доехать на такси.',
        skill: 'Теперь вы можете спросить дорогу и доехать на такси.',
        words: [
            { en: 'toilet', tr: '[ˈtɔɪlɪt]', ru_say: 'то́йлет', ru: 'туалет',  pic: '🚻' },
            { en: 'left',   tr: '[left]',    ru_say: 'лэфт',    ru: 'налево',  pic: '⬅️' },
            { en: 'right',  tr: '[raɪt]',    ru_say: 'райт',    ru: 'направо', pic: '➡️' },
            { en: 'bus',    tr: '[bʌs]',     ru_say: 'бас',     ru: 'автобус', pic: '🚌' },
            { en: 'taxi',   tr: '[ˈtæksi]',  ru_say: 'тэ́кси',  ru: 'такси',   pic: '🚕' }
        ],
        phrases: [
            { en: 'Where is the toilet?',   ru_say: 'уэр из зэ то́йлет',  ru: 'Где туалет?' },
            { en: 'Turn left.',             ru_say: 'тёрн лэфт',           ru: 'Поверните налево.' },
            { en: 'To the airport, please.', ru_say: 'ту зи э́рпорт, плиз', ru: 'В аэропорт, пожалуйста.' }
        ]
    },
    {
        id: 'health',
        title: 'Аптека и врач',
        intro: 'Попросить помощи, найти аптеку, сказать, что болит.',
        skill: 'Теперь вы можете попросить помощи и объяснить, что у вас болит.',
        words: [
            { en: 'pharmacy', tr: '[ˈfɑːrməsi]', ru_say: 'фа́рмэси', ru: 'аптека',   pic: '🏥' },
            { en: 'doctor',   tr: '[ˈdɑːktər]',  ru_say: 'до́ктэр',  ru: 'врач',     pic: '🩺' },
            { en: 'medicine', tr: '[ˈmedɪsən]',  ru_say: 'мэ́дисин', ru: 'лекарство', pic: '💊' },
            { en: 'head',     tr: '[hed]',       ru_say: 'хэд',      ru: 'голова',   pic: '🤕' },
            { en: 'help',     tr: '[help]',      ru_say: 'хэлп',     ru: 'помощь, помогать', pic: '🆘' }
        ],
        phrases: [
            { en: 'I need a doctor.', ru_say: 'ай нид э до́ктэр', ru: 'Мне нужен врач.' },
            { en: 'My head hurts.',   ru_say: 'май хэд хёртс',    ru: 'У меня болит голова.' },
            { en: 'Help me, please.', ru_say: 'хэлп ми, плиз',    ru: 'Помогите мне, пожалуйста.' }
        ]
    }
];
