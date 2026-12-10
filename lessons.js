// lessons.js — программа уроков по порядку.
// Слово: en — как пишется, tr — транскрипция, ru_say — русская подсказка произношения (ударение знаком ́ ),
// ru — перевод, pic — картинка (пока эмодзи), audio — имя файла в audio/words без .mp3 (записи Piper, голос ljspeech).
// Контент пишем сами, учебники не копируем.
const LESSONS = [
    {
        id: 'cafe-1',
        title: 'В кафе',
        intro: 'Пять слов, которые пригодятся в кафе.',
        skill: 'Теперь вы можете попросить чай, кофе или воду.',
        words: [
            { en: 'tea',    tr: '[tiː]',     ru_say: 'ти́',     ru: 'чай',    pic: '🍵', audio: 'tea' },
            { en: 'coffee', tr: '[ˈkɔːfi]',  ru_say: 'ко́фи',   ru: 'кофе',   pic: '☕', audio: 'coffee' },
            { en: 'water',  tr: '[ˈwɔːtər]', ru_say: 'уо́тэр',  ru: 'вода',   pic: '💧', audio: 'water' },
            { en: 'milk',   tr: '[mɪlk]',    ru_say: 'милк',    ru: 'молоко', pic: '🥛', audio: 'milk' },
            { en: 'sugar',  tr: '[ˈʃʊɡər]',  ru_say: 'шу́гэр',  ru: 'сахар',  pic: '🍬', audio: 'sugar' }
        ]
    }
];
