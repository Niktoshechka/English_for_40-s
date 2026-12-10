// dialogs.js — короткий диалог в конце каждого урока (ключ — id урока из lessons.js).
// scene — с чего начинается (по-русски); who / pic — собеседник.
// turns — реплики собеседника: en / ru и варианты ответа.
//   Ответ с ok: true — подходящий (их может быть несколько); у неподходящего hint — мягкое объяснение.
// Озвучка всех en делается тем же tools\gen_words.py, файлы audio/words/<audioName(en)>.mp3.
const DIALOGS = {
    hello: {
        scene: 'Вы выходите из дома и встречаете соседку.',
        who: 'Соседка', pic: '👩',
        turns: [
            { en: 'Hello!', ru: 'Здравствуйте!', answers: [
                { en: 'Hello!', ru: 'Здравствуйте!', ok: true },
                { en: 'Goodbye!', ru: 'До свидания!', hint: 'Это «до свидания». На приветствие отвечают: Hello!' }
            ] },
            { en: 'Do you want some water?', ru: 'Хотите воды?', answers: [
                { en: 'Yes, please.', ru: 'Да, пожалуйста.', ok: true },
                { en: 'No, thank you.', ru: 'Нет, спасибо.', ok: true },
                { en: 'Hello!', ru: 'Здравствуйте!', hint: 'Вы уже поздоровались. Ответьте «да, пожалуйста» или «нет, спасибо».' }
            ] },
            { en: 'Goodbye!', ru: 'До свидания!', answers: [
                { en: 'Goodbye!', ru: 'До свидания!', ok: true },
                { en: 'Yes, please.', ru: 'Да, пожалуйста.', hint: 'Соседка прощается. Ответьте: Goodbye!' }
            ] }
        ]
    },
    meet: {
        scene: 'Вы в гостях. К вам подходит новый знакомый.',
        who: 'Новый знакомый', pic: '👨',
        turns: [
            { en: 'Hello! What is your name?', ru: 'Здравствуйте! Как вас зовут?', answers: [
                { en: 'My name is Anna.', ru: 'Меня зовут Анна.', ok: true },
                { en: 'I am from Russia.', ru: 'Я из России.', hint: 'Это «я из России». А спрашивают, как вас зовут.' }
            ] },
            { en: 'Where are you from?', ru: 'Откуда вы?', answers: [
                { en: 'I am from Russia.', ru: 'Я из России.', ok: true },
                { en: 'Thank you.', ru: 'Спасибо.', hint: 'Спрашивают, откуда вы. Ответьте: I am from Russia.' }
            ] },
            { en: 'Nice to meet you.', ru: 'Приятно познакомиться.', answers: [
                { en: 'Nice to meet you.', ru: 'Приятно познакомиться.', ok: true },
                { en: 'No, thank you.', ru: 'Нет, спасибо.', hint: 'Это «нет, спасибо». В ответ говорят то же самое: Nice to meet you.' }
            ] }
        ]
    },
    cafe: {
        scene: 'Вы сели за столик в кафе. Подходит официант.',
        who: 'Официант', pic: '🤵',
        turns: [
            { en: 'Hello! What would you like?', ru: 'Здравствуйте! Что будете?', answers: [
                { en: 'Tea, please.', ru: 'Чай, пожалуйста.', ok: true },
                { en: 'Goodbye.', ru: 'До свидания.', hint: 'Это «до свидания». Официант спрашивает, что вы будете.' }
            ] },
            { en: 'With milk?', ru: 'С молоком?', answers: [
                { en: 'Yes, please.', ru: 'Да, пожалуйста.', ok: true },
                { en: 'No, thank you.', ru: 'Нет, спасибо.', ok: true },
                { en: 'My name is Anna.', ru: 'Меня зовут Анна.', hint: 'Официант спрашивает про молоко. Ответьте «да» или «нет».' }
            ] },
            { en: 'And sugar?', ru: 'А сахар?', answers: [
                { en: 'Without sugar, please.', ru: 'Без сахара, пожалуйста.', ok: true },
                { en: 'Coffee with milk, please.', ru: 'Кофе с молоком, пожалуйста.', hint: 'Вас спрашивают про сахар. Например: Without sugar, please.' }
            ] }
        ]
    },
    numbers: {
        scene: 'Вы с подругой пришли в кафе.',
        who: 'Официант', pic: '🤵',
        turns: [
            { en: 'Hello! How many people?', ru: 'Здравствуйте! Сколько вас?', answers: [
                { en: 'Table for two, please.', ru: 'Столик на двоих, пожалуйста.', ok: true },
                { en: 'Two teas, please.', ru: 'Два чая, пожалуйста.', hint: 'Чай закажете потом. Сначала столик: Table for two, please.' }
            ] },
            { en: 'What would you like?', ru: 'Что будете?', answers: [
                { en: 'Two teas, please.', ru: 'Два чая, пожалуйста.', ok: true },
                { en: 'Goodbye.', ru: 'До свидания.', hint: 'Рано прощаться! Закажите: Two teas, please.' }
            ] },
            { en: 'Anything else?', ru: 'Что-нибудь ещё?', answers: [
                { en: 'One coffee, please.', ru: 'Один кофе, пожалуйста.', ok: true },
                { en: 'No, thank you.', ru: 'Нет, спасибо.', ok: true },
                { en: 'I am from Russia.', ru: 'Я из России.', hint: 'Спрашивают, нужно ли что-то ещё. Ответьте «нет, спасибо» или закажите кофе.' }
            ] }
        ]
    },
    shop: {
        scene: 'Вы в небольшом магазине, у кассы.',
        who: 'Продавец', pic: '👩‍💼',
        turns: [
            { en: 'Hello! Can I help you?', ru: 'Здравствуйте! Вам помочь?', answers: [
                { en: 'Yes, please.', ru: 'Да, пожалуйста.', ok: true },
                { en: 'Goodbye.', ru: 'До свидания.', hint: 'Это «до свидания». Вам предлагают помощь — ответьте: Yes, please.' }
            ] },
            { en: 'Bread and two apples. Three dollars.', ru: 'Хлеб и два яблока. Три доллара.', answers: [
                { en: 'Can I pay by card?', ru: 'Можно заплатить картой?', ok: true },
                { en: 'How much is it?', ru: 'Сколько это стоит?', hint: 'Цену уже назвали: три доллара. Спросите, можно ли картой.' }
            ] },
            { en: 'Yes, of course. Do you need a bag?', ru: 'Да, конечно. Пакет нужен?', answers: [
                { en: 'A bag, please.', ru: 'Пакет, пожалуйста.', ok: true },
                { en: 'No, thank you.', ru: 'Нет, спасибо.', ok: true },
                { en: 'Nice to meet you.', ru: 'Приятно познакомиться.', hint: 'Спрашивают про пакет. Ответьте «да» или «нет».' }
            ] }
        ]
    },
    grandchildren: {
        scene: 'Внучка звонит вам по видеосвязи.',
        who: 'Внучка', pic: '👧',
        turns: [
            { en: 'Hi! How are you?', ru: 'Привет! Как дела?', answers: [
                { en: 'I am fine, thank you.', ru: 'У меня всё хорошо, спасибо.', ok: true },
                { en: 'Goodbye.', ru: 'До свидания.', hint: 'Разговор только начался! Расскажите, как дела: I am fine, thank you.' }
            ] },
            { en: 'Look! I made a picture for you.', ru: 'Смотри! Я нарисовала тебе картинку.', answers: [
                { en: 'Beautiful! Well done!', ru: 'Красиво! Молодец!', ok: true },
                { en: 'Table for two, please.', ru: 'Столик на двоих, пожалуйста.', hint: 'Это про столик в кафе. Похвалите внучку: Beautiful! Well done!' }
            ] },
            { en: 'I love you!', ru: 'Я тебя люблю!', answers: [
                { en: 'I love you.', ru: 'Я тебя люблю.', ok: true },
                { en: 'No, thank you.', ru: 'Нет, спасибо.', hint: 'Ой, это «нет, спасибо»! Ответьте: I love you.' }
            ] }
        ]
    },
    phone: {
        scene: 'Вам звонит внук, но связь плохая.',
        who: 'Внук', pic: '👦',
        turns: [
            { en: 'Hello? Can you hear me?', ru: 'Алло! Ты меня слышишь?', answers: [
                { en: "I can't hear you.", ru: 'Я тебя не слышу.', ok: true },
                { en: 'Nice to meet you.', ru: 'Приятно познакомиться.', hint: 'Вы уже знакомы! Скажите, что плохо слышно: I can\'t hear you.' }
            ] },
            { en: 'Sorry! And now?', ru: 'Извини! А теперь?', answers: [
                { en: 'Yes, thank you.', ru: 'Да, спасибо.', ok: true },
                { en: 'Delete.', ru: 'Удалить.', hint: 'Это кнопка «удалить». Скажите, что теперь слышно: Yes, thank you.' }
            ] },
            { en: 'I have to go. Bye!', ru: 'Мне пора. Пока!', answers: [
                { en: 'Call me, please.', ru: 'Позвони мне, пожалуйста.', ok: true },
                { en: 'Goodbye!', ru: 'До свидания!', ok: true },
                { en: 'Cancel.', ru: 'Отмена.', hint: 'Это кнопка «отмена». Попрощайтесь или попросите перезвонить.' }
            ] }
        ]
    },
    signs: {
        scene: 'Вы у выхода из торгового центра. На двери надпись PULL, магазин рядом закрыт.',
        who: 'Прохожий', pic: '🧔',
        turns: [
            { en: 'Excuse me, where is the exit?', ru: 'Простите, где выход?', answers: [
                { en: 'It is here.', ru: 'Вот здесь.', ok: true },
                { en: 'Yes, please.', ru: 'Да, пожалуйста.', hint: 'Спрашивают, где выход. Он рядом: It is here.' }
            ] },
            { en: 'Push or pull?', ru: 'От себя или на себя?', answers: [
                { en: 'Pull.', ru: 'На себя.', ok: true },
                { en: 'Push.', ru: 'От себя.', hint: 'Посмотрите на надпись: PULL — значит «на себя».' }
            ] },
            { en: 'Is this shop open?', ru: 'Этот магазин открыт?', answers: [
                { en: 'No. It is closed.', ru: 'Нет. Закрыто.', ok: true },
                { en: 'Exit.', ru: 'Выход.', hint: 'Спрашивают про магазин, а он закрыт: No. It is closed.' }
            ] }
        ]
    },
    airport: {
        scene: 'Вы на регистрации в аэропорту.',
        who: 'Сотрудница аэропорта', pic: '👩‍✈️',
        turns: [
            { en: 'Hello! Your passport, please.', ru: 'Здравствуйте! Ваш паспорт, пожалуйста.', answers: [
                { en: 'Here is my passport.', ru: 'Вот мой паспорт.', ok: true },
                { en: 'Window seat, please.', ru: 'Место у окна, пожалуйста.', hint: 'Место выберете чуть позже. Сначала паспорт: Here is my passport.' }
            ] },
            { en: 'Window or aisle?', ru: 'У окна или у прохода?', answers: [
                { en: 'Window seat, please.', ru: 'Место у окна, пожалуйста.', ok: true },
                { en: 'Two teas, please.', ru: 'Два чая, пожалуйста.', hint: 'Это заказ в кафе. Спрашивают про место: Window seat, please.' }
            ] },
            { en: 'Here is your ticket. Gate five.', ru: 'Вот ваш билет. Выход номер пять.', answers: [
                { en: 'Thank you.', ru: 'Спасибо.', ok: true },
                { en: 'Where is gate five?', ru: 'Где выход номер пять?', ok: true },
                { en: 'No, thank you.', ru: 'Нет, спасибо.', hint: 'Вам дали билет — поблагодарите: Thank you.' }
            ] }
        ]
    },
    hotel: {
        scene: 'Вы приехали в гостиницу и подходите к стойке.',
        who: 'Администратор', pic: '🧑‍💼',
        turns: [
            { en: 'Good evening! Can I help you?', ru: 'Добрый вечер! Чем помочь?', answers: [
                { en: 'I have a booking.', ru: 'У меня забронировано.', ok: true },
                { en: 'How much is it?', ru: 'Сколько это стоит?', hint: 'Номер уже оплачен. Скажите, что у вас бронь: I have a booking.' }
            ] },
            { en: 'Your name, please?', ru: 'Ваше имя, пожалуйста?', answers: [
                { en: 'My name is Anna.', ru: 'Меня зовут Анна.', ok: true },
                { en: 'My key, please.', ru: 'Мой ключ, пожалуйста.', hint: 'Ключ дадут чуть позже. Сначала назовите имя: My name is Anna.' }
            ] },
            { en: 'Room ten. Here is your key.', ru: 'Номер десять. Вот ваш ключ.', answers: [
                { en: 'Thank you.', ru: 'Спасибо.', ok: true },
                { en: 'What time is breakfast?', ru: 'Во сколько завтрак?', ok: true },
                { en: "I can't hear you.", ru: 'Я вас не слышу.', hint: 'Это «я вас не слышу». Поблагодарите или спросите про завтрак.' }
            ] }
        ]
    },
    city: {
        scene: 'Вы садитесь в такси у гостиницы.',
        who: 'Таксист', pic: '👨',
        turns: [
            { en: 'Hello! Where to?', ru: 'Здравствуйте! Куда едем?', answers: [
                { en: 'To the airport, please.', ru: 'В аэропорт, пожалуйста.', ok: true },
                { en: 'Where is the toilet?', ru: 'Где туалет?', hint: 'Таксист спрашивает, куда ехать. Например: To the airport, please.' }
            ] },
            { en: 'OK. Fifty dollars.', ru: 'Хорошо. Пятьдесят долларов.', answers: [
                { en: 'Can I pay by card?', ru: 'Можно заплатить картой?', ok: true },
                { en: 'Turn left.', ru: 'Поверните налево.', hint: 'Таксист назвал цену. Спросите, можно ли картой.' }
            ] },
            { en: 'Yes, of course.', ru: 'Да, конечно.', answers: [
                { en: 'Thank you.', ru: 'Спасибо.', ok: true },
                { en: 'Window seat, please.', ru: 'Место у окна, пожалуйста.', hint: 'Это про самолёт. Поблагодарите таксиста: Thank you.' }
            ] }
        ]
    },
    health: {
        scene: 'У вас разболелась голова, и вы зашли в аптеку.',
        who: 'Фармацевт', pic: '👩‍⚕️',
        turns: [
            { en: 'Hello! Can I help you?', ru: 'Здравствуйте! Вам помочь?', answers: [
                { en: 'My head hurts.', ru: 'У меня болит голова.', ok: true },
                { en: 'Turn left.', ru: 'Поверните налево.', hint: 'Это «поверните налево». Скажите, что болит: My head hurts.' }
            ] },
            { en: 'Take this medicine. One in the morning.', ru: 'Принимайте это лекарство. Одну таблетку утром.', answers: [
                { en: 'How much is it?', ru: 'Сколько это стоит?', ok: true },
                { en: 'Thank you.', ru: 'Спасибо.', ok: true },
                { en: 'I love you.', ru: 'Я тебя люблю.', hint: 'Ой, это «я тебя люблю»! Поблагодарите или спросите цену.' }
            ] },
            { en: 'If it still hurts, see a doctor.', ru: 'Если будет болеть, сходите к врачу.', answers: [
                { en: 'Thank you. Goodbye!', ru: 'Спасибо. До свидания!', ok: true },
                { en: 'Two teas, please.', ru: 'Два чая, пожалуйста.', hint: 'Это заказ в кафе. Поблагодарите и попрощайтесь.' }
            ] }
        ]
    }
};
