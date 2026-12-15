// app.js — «Английский кому за 40».
// Один главный экран с кнопкой «Заниматься»: приложение само решает, что повторить и что дать нового.
// Занятие — шаги с кнопками «Назад» / «Дальше» (без свайпов и таймеров):
//   повторение старого → вступление → карточки новых слов → «услышал → выбрал картинку» →
//   карточки фраз → «соберите фразу» → разговор с выбором ответа → «помню / ещё не помню» → итог.
// Все ключи localStorage начинаются с efs_, чтобы не мешать VocabMaster на том же сайте.

const STORE_KEY = 'efs_state_v1';
const FONT_SIZES = [
    { id: 'normal', label: 'Обычный', px: 22 },
    { id: 'large',  label: 'Крупный', px: 26 },
    { id: 'huge',   label: 'Очень крупный', px: 31 }
];
const DAY = 24 * 60 * 60 * 1000;
// Повторение по коробкам: через сколько дней повторить слово из коробки 1, 2, 3…
const BOX_DAYS = [1, 2, 4, 8, 16, 32];
const REVIEW_MAX = 5;   // не больше стольких повторений перед уроком (чтобы занятие не растягивалось)

// items: { <audioName>: { box, due } } — выученные слова и фразы
function loadState() {
    // resume — занятие, из которого вышли: { spec, stepIndex, total } (см. launch);
    // seenIntro — показали ли «как это работает»; history — завершённые занятия { t, words } для итога недели
    const def = { lessonIndex: 0, done: [], fontSize: 'large', items: {}, sound: true, resume: null, seenIntro: false, history: [] };
    try { return Object.assign(def, JSON.parse(localStorage.getItem(STORE_KEY)) || {}); }
    catch (e) { return def; }
}
const state = loadState();
function saveState() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* место кончилось или запрещено */ }
}

function applyFontSize() {
    const f = FONT_SIZES.find(x => x.id === state.fontSize) || FONT_SIZES[1];
    document.documentElement.style.fontSize = f.px + 'px';
}

function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
// Картинки — рисунки Twemoji (CC BY 4.0) в assets/pics/<код эмодзи>.svg (скачивает tools\fetch_pics.py).
// Если файла нет — показываем сам эмодзи.
function twemojiName(e) {
    const cps = [...e].map(c => c.codePointAt(0));
    const zwj = cps.includes(0x200d);
    return cps.filter(c => zwj || c !== 0xfe0f).map(c => c.toString(16)).join('-');
}
function pic(e, cls) {
    if (!e) return '';
    return `<img class="${cls || 'pic-img'}" src="assets/pics/${twemojiName(e)}.svg" alt="" aria-hidden="true"
        onerror="this.replaceWith(Object.assign(document.createElement('span'), {className: this.className, textContent: '${e}'}))">`;
}
// Случайность занятия задаётся числом (seed): так при «Продолжить» собирается тот же набор шагов в том же порядке
let rng = Math.random;
function seedRandom(seed) {
    let a = seed >>> 0;
    rng = () => {
        a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
}

// Все слова и фразы по ключу: { item, kind: 'word' | 'phrase', lesson }
const CATALOG = {};
LESSONS.forEach(l => {
    l.words.forEach(w => { CATALOG[audioName(w.en)] = { item: w, kind: 'word', lesson: l }; });
    (l.phrases || []).forEach(p => { CATALOG[audioName(p.en)] = { item: p, kind: 'phrase', lesson: l }; });
});

// Как читать русскими буквами: у слов и фраз из уроков — ru_say, у реплик разговоров — readings.js
function sayOf(item) {
    if (item.ru_say) return item.ru_say;
    const k = audioName(item.en);
    return (typeof READINGS !== 'undefined' && READINGS[k]) || (CATALOG[k] && CATALOG[k].item.ru_say) || '';
}
// «хэло́у, плиз» → по слову на каждое английское слово фразы (для плиток); если счёт не сходится — null
function sayTokens(item, count) {
    const t = sayOf(item).replace(/[.,!?]/g, '').split(/\s+/).filter(Boolean);
    return t.length === count ? t : null;
}

// ---------- звуки ----------
// Только мягкий приятный звук на правильный ответ. На ошибку звука нет — ошибаться не страшно.
// Звук рисуется самим браузером (Web Audio), файлов не нужно. Включается и выключается кнопкой на главном экране.
let audioCtx = null;
function chime(big) {
    if (!state.sound) return 0;
    try {
        audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const notes = big ? [523.25, 659.25, 783.99, 1046.5] : [659.25, 987.77];   // до-ми-соль-до / ми-си
        const t0 = audioCtx.currentTime + 0.02;
        notes.forEach((f, i) => {
            const t = t0 + i * 0.12;
            [[f, 'sine', 0.16], [f * 2, 'sine', 0.04]].forEach(([freq, type, vol]) => {
                const o = audioCtx.createOscillator(), g = audioCtx.createGain();
                o.type = type; o.frequency.value = freq;
                g.gain.setValueAtTime(0.0001, t);
                g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
                g.gain.exponentialRampToValueAtTime(0.0001, t + (big ? 0.7 : 0.45));
                o.connect(g); g.connect(audioCtx.destination);
                o.start(t); o.stop(t + 0.75);
            });
        });
        return (notes.length - 1) * 120 + (big ? 500 : 350);   // через сколько можно говорить голосом
    } catch (e) { return 0; }
}
// Сначала звук, потом голос; если за это время перешли на другой шаг — голос не нужен
function speakAfterChime(item, step) {
    const wait = chime(false);
    if (!wait) { speak(item, false); return; }
    setTimeout(() => { if (steps[stepIndex] === step) speak(item, false); }, wait);
}

// ---------- «Повторите вслух»: запись себя и сравнение с голосом диктора ----------
// Запись хранится только в памяти страницы, никуда не отправляется и пропадает при переходе на другой шаг.
// Оценки нет: человек сам слушает себя и диктора. Если микрофон недоступен или запрещён — просто говорим, что можно повторить вслух.
const rec = { state: 'idle', stream: null, mr: null, chunks: [], url: null, timer: null, msg: '' };
function recHtml() {
    if (rec.state === 'recording') {
        return `<p class="rec-now">● Говорите…</p>
            <button class="btn btn-stop" data-act="rec-stop" data-focus>■ Готово</button>`;
    }
    if (rec.state === 'ready') {
        return `<div class="listen">
                <button class="btn btn-listen" data-act="rec-play">▶ Мой голос</button>
                <button class="btn btn-listen slow" data-act="listen">🔊 Диктор</button>
            </div>
            <button class="btn btn-quiet" data-act="rec-start">🎤 Записать ещё раз</button>
            <p class="muted">Запись остаётся только на вашем телефоне и никуда не отправляется.</p>`;
    }
    return `<button class="btn btn-rec" data-act="rec-start">🎤 Повторить вслух и послушать себя</button>
        ${rec.msg ? `<p class="feedback soft">${esc(rec.msg)}</p>` : ''}`;
}
function paintRec() {
    const el = document.getElementById('rec');
    if (el) el.innerHTML = recHtml();
}
function releaseMic() {
    if (rec.stream) { rec.stream.getTracks().forEach(t => t.stop()); rec.stream = null; }
}
// перешли на другой шаг: всё бросаем, запись не сохраняем
function resetRecording() {
    clearTimeout(rec.timer);
    if (rec.mr) { rec.mr.onstop = null; if (rec.mr.state === 'recording') { try { rec.mr.stop(); } catch (e) { /* уже остановлена */ } } }
    rec.mr = null;
    releaseMic();
    if (rec.url) { URL.revokeObjectURL(rec.url); rec.url = null; }
    rec.state = 'idle'; rec.msg = ''; rec.chunks = [];
}
async function startRecording() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
        rec.msg = 'На этом устройстве запись голоса недоступна. Можно просто повторить вслух.';
        paintRec(); return;
    }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (currentAudio) { currentAudio.pause(); currentAudio = null; }
    try {
        rec.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
        rec.msg = 'Микрофон не разрешён. Можно просто повторить вслух. Разрешить микрофон можно в настройках браузера.';
        paintRec(); return;
    }
    if (rec.url) { URL.revokeObjectURL(rec.url); rec.url = null; }
    const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg'].find(t => MediaRecorder.isTypeSupported(t));
    rec.chunks = [];
    rec.mr = type ? new MediaRecorder(rec.stream, { mimeType: type }) : new MediaRecorder(rec.stream);
    const mr = rec.mr;
    mr.ondataavailable = (e) => { if (e.data && e.data.size) rec.chunks.push(e.data); };
    mr.onstop = () => {
        releaseMic();
        if (rec.chunks.length) {
            rec.url = URL.createObjectURL(new Blob(rec.chunks, { type: mr.mimeType || type || 'audio/webm' }));
            rec.state = 'ready';
        } else { rec.state = 'idle'; rec.msg = 'Не получилось записать. Попробуйте ещё раз.'; }
        paintRec();
    };
    mr.start();
    rec.state = 'recording';
    paintRec();
    rec.timer = setTimeout(finishRecording, 6000);   // слова и фразы короткие: дольше 6 секунд не пишем
}
function finishRecording() {
    clearTimeout(rec.timer);
    if (rec.mr && rec.mr.state === 'recording') rec.mr.stop();
}
function playRecording() {
    if (!rec.url) return;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (currentAudio) { currentAudio.pause(); }
    currentAudio = new Audio(rec.url);
    currentAudio.play().catch(() => {});
}

// ---------- повторение ----------
function learn(item) {
    const k = audioName(item.en);
    if (!state.items[k]) state.items[k] = { box: 1, due: Date.now() + BOX_DAYS[0] * DAY };
}
// ok — вспомнил с первого раза: в следующую коробку (реже); нет — в первую (завтра снова)
function grade(item, ok) {
    const k = audioName(item.en);
    const rec = state.items[k];
    if (!rec) return;
    rec.box = ok ? Math.min(rec.box + 1, BOX_DAYS.length) : 1;
    rec.due = Date.now() + BOX_DAYS[rec.box - 1] * DAY;
    saveState();
}
function dueKeys() {
    const now = Date.now();
    return Object.keys(state.items)
        .filter(k => CATALOG[k] && state.items[k].due <= now)
        .sort((a, b) => state.items[a].due - state.items[b].due);
}
function learnedCount() {
    return Object.keys(state.items).filter(k => CATALOG[k]).length;
}

// ---------- озвучка ----------
// Записи Piper: audio/words/<audioName(en)>.mp3 (слова и фразы). Если записи нет или она не играет — голос устройства.
// Медленно — та же запись, скорость 0.7 с сохранением высоты голоса.
// AUDIO_V — версия записей: после переозвучки (tools\gen_words.py) поднять, чтобы браузер не взял старый файл
const AUDIO_V = '?v=4';
let currentAudio = null;
function speak(word, slow) {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (currentAudio) { currentAudio.pause(); currentAudio = null; }
    const a = new Audio('audio/words/' + audioName(word.en) + '.mp3' + AUDIO_V);
    a.preservesPitch = true;
    a.playbackRate = slow ? 0.7 : 1;
    currentAudio = a;
    a.onerror = () => { if (currentAudio === a) deviceSpeak(word.en, slow); };
    const p = a.play();
    if (p && p.catch) p.catch(() => { if (currentAudio === a) deviceSpeak(word.en, slow); });
}
function deviceSpeak(text, slow) {
    if (!('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = slow ? 0.6 : 0.9;
    window.speechSynthesis.speak(u);
}

// ---------- экраны ----------
const app = document.getElementById('app');
// keep: после ответа на том же шаге экран не прыгает наверх, а остаётся на месте
let renderKeep = false;
function render(html) {
    const keep = renderKeep, y = window.scrollY;
    renderKeep = false;
    app.innerHTML = html;
    window.scrollTo(0, keep ? y : 0);
    const first = app.querySelector('[data-focus]');
    if (first) first.focus({ preventScroll: true });
    if (keep) {
        const fb = app.querySelector('.feedback');
        if (fb) fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
}

function allLessonsDone() { return state.done.length >= LESSONS.length; }
function currentLesson() {
    return LESSONS[Math.min(state.lessonIndex, LESSONS.length - 1)];
}

function showHome() {
    const lesson = currentLesson();
    const due = Math.min(dueKeys().length, REVIEW_MAX);
    const learned = learnedCount();
    let today;
    if (!allLessonsDone()) {
        today = (due ? 'Повторим пройденное и пройдём урок<br>' : 'Сегодня: ') +
            '<b>«' + esc(lesson.title) + '»</b>';
    } else {
        today = due ? 'Все уроки пройдены. Повторим пройденное.'
                    : 'Все уроки пройдены, на сегодня всё повторено. Можно позаниматься ещё.';
    }
    // занятие, из которого вышли: главная кнопка — «Продолжить», «Начать сначала» — тише
    const r = state.resume;
    let main;
    if (r && r.spec && (r.spec.kind !== 'lesson' || lessonById(r.spec.lessonId))) {
        const what = r.spec.kind === 'lesson' ? 'урок «' + lessonById(r.spec.lessonId).title + '»' : 'повторение';
        today = `Вы остановились: ${what}, шаг ${r.stepIndex + 1} из ${r.total}`;
        main = `<button class="btn btn-main" data-act="continue" data-focus>Продолжить</button>
                <button class="btn btn-quiet" data-act="restart">Начать сначала</button>`;
    } else {
        main = '<button class="btn btn-main" data-act="start" data-focus>Заниматься</button>';
    }
    // итог недели: только хорошее, без серий и штрафов за пропуски
    const week = Date.now() - 7 * DAY;
    const recent = state.history.filter(h => h.t >= week);
    const weekWords = recent.reduce((s, h) => s + (h.words || 0), 0);
    const weekLine = recent.length
        ? `За неделю: ${recent.length} ${plural(recent.length, 'занятие', 'занятия', 'занятий')}` +
          (weekWords ? `, новых слов и фраз: ${weekWords}` : '')
        : '';
    render(`
        <header class="top">
            <h1>Английский<br>кому за 40</h1>
        </header>
        <section class="home">
            <p class="big-text">${today}</p>
            ${main}
            <p class="muted">${allLessonsDone() ? 'Пройдено уроков: ' + LESSONS.length : 'Урок ' + (state.lessonIndex + 1) + ' из ' + LESSONS.length + ' · 5–10 минут'}</p>
            ${learned ? `<p class="muted">Вы знаете уже ${learned} ${plural(learned, 'слово и фразу', 'слова и фразы', 'слов и фраз')}</p>` : ''}
            ${weekLine ? `<p class="muted week">${weekLine}</p>` : ''}
            ${learned >= 3 ? '<button class="btn btn-second" data-act="minute">⏱ Повторить за минуту</button>' : ''}
            ${state.done.length ? '<button class="btn btn-second" data-act="topics">📖 Пройденное</button>' : ''}
        </section>
        <footer class="bottom">
            <button class="btn btn-quiet" data-act="font">Размер текста: ${esc((FONT_SIZES.find(f => f.id === state.fontSize) || FONT_SIZES[1]).label)}</button>
            <button class="btn btn-quiet" data-act="sound">Звуки: ${state.sound ? 'включены' : 'выключены'}</button>
            <p><button class="link" data-act="about">О приложении</button></p>
        </footer>
    `);
}

// ---------- пройденное: темы, слова, повтор урока ----------
function lessonById(id) { return LESSONS.find(l => l.id === id); }

function showTopics() {
    const items = LESSONS.filter(l => state.done.includes(l.id)).map(l => {
        const n = LESSONS.indexOf(l) + 1;
        return `<button class="btn option topic" data-act="topic" data-id="${esc(l.id)}">
            <span class="topic-num">${n}</span>
            <span><span class="ans-en">${esc(l.title)}</span>
            <span class="ans-ru">${l.words.length} ${plural(l.words.length, 'слово', 'слова', 'слов')} и ${(l.phrases || []).length} ${plural((l.phrases || []).length, 'фраза', 'фразы', 'фраз')}</span></span></button>`;
    }).join('');
    render(`
        <section class="card">
            <h2>Пройденное</h2>
            <p>Выберите тему: можно посмотреть слова и фразы, послушать их или пройти урок ещё раз.</p>
            <div class="options">${items || '<p class="muted">Пока пусто. Пройдите первый урок — и он появится здесь.</p>'}</div>
        </section>
        <nav class="nav">
            <button class="btn btn-next wide" data-act="home" data-focus>На главную</button>
        </nav>`);
}

function itemRow(item, kind) {
    const k = audioName(item.en);
    const say = sayOf(item);
    return `<div class="row">
        <div class="row-pic">${kind === 'word' ? pic(item.pic) : ''}</div>
        <div class="row-text">
            <span class="row-en" lang="en">${esc(item.en)}</span>
            ${say ? `<span class="row-say">${esc(say)}</span>` : ''}
            ${item.tr ? `<span class="row-tr">${esc(item.tr)}</span>` : ''}
            <span class="row-ru">${esc(item.ru)}</span>
        </div>
        <div class="row-btns">
            <button class="btn btn-listen" data-act="say-item" data-k="${esc(k)}" aria-label="Послушать: ${esc(item.en)}">🔊</button>
            <button class="btn btn-listen slow" data-act="say-slow" data-k="${esc(k)}" aria-label="Медленно: ${esc(item.en)}">🐢</button>
        </div>
    </div>`;
}

function showTopic(id) {
    const l = lessonById(id);
    if (!l) { showTopics(); return; }
    render(`
        <section class="card">
            <h2>${esc(l.title)}</h2>
            <p class="muted">${esc(l.intro)}</p>
            <h3>Слова</h3>
            ${l.words.map(w => itemRow(w, 'word')).join('')}
            <h3>Фразы</h3>
            ${(l.phrases || []).map(p => itemRow(p, 'phrase')).join('')}
        </section>
        <nav class="nav nav-col">
            <button class="btn btn-next wide" data-act="replay" data-id="${esc(l.id)}" data-focus>🔁 Пройти урок ещё раз</button>
            <button class="btn btn-back" data-act="topics">← К списку тем</button>
        </nav>`);
}

// Атрибуция обязательна (лицензии): не удалять строки про Twemoji и голос.
function showAbout() {
    render(`
        <section class="card">
            <h2>О приложении</h2>
            <p>«Английский кому за 40» — английский в своём темпе: крупно, спокойно, с медленной озвучкой. Работает без интернета, регистрация не нужна.</p>
            <p class="muted">Кнопка «Повторить вслух» записывает ваш голос с микрофона, только чтобы вы его послушали. Запись никуда не отправляется и не сохраняется.</p>
            <p class="muted">Рисунки: <a href="https://github.com/jdecked/twemoji" target="_blank" rel="noopener">Twemoji</a>
                © Twitter, Inc. и другие авторы, лицензия <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.</p>
            <p class="muted">Голос озвучки: модель Piper en_US-ljspeech-high на основе записей LJ Speech (общественное достояние).</p>
        </section>
        <nav class="nav">
            <button class="btn btn-next wide" data-act="home" data-focus>На главную</button>
        </nav>`);
}
function plural(n, one, few, many) {
    const m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
    return many;
}

// ---------- сбор занятия ----------
let steps = [], stepIndex = 0, session = null;

// шаг «услышал → выбрал картинку»: правильное слово + 2 других из pool
function choiceStep(word, pool, review) {
    const others = shuffle(pool.filter(w => w.en !== word.en)).slice(0, 2);
    return { type: 'choice', word, options: shuffle([word, ...others]), wrong: [], done: false, firstTry: true, review };
}
// «Что запомнилось?» — английское слово или фраза и 3 перевода на выбор.
// Верно с первого раза = «помню»; ошибка = «ещё не помню» (карточка вернётся в конце занятия).
function rememberStep(word, kind, review) {
    // другие варианты — того же вида (слово / фраза): сначала из выученного и текущего урока
    const lessonItems = session && session.lesson ? session.lesson.words.concat(session.lesson.phrases || []) : [];
    const sameKind = c => c.kind === kind && c.item.ru !== word.ru;
    let pool = Object.keys(CATALOG).map(k => CATALOG[k])
        .filter(c => sameKind(c) && (state.items[audioName(c.item.en)] || lessonItems.includes(c.item)))
        .map(c => c.item);
    if (pool.length < 2) pool = Object.keys(CATALOG).map(k => CATALOG[k]).filter(sameKind).map(c => c.item);
    const options = shuffle([word, ...shuffle(pool).slice(0, 2)]);
    return { type: 'remember', word, kind, options, wrong: [], done: false, firstTry: true, review };
}
// слова фразы для плиток: без знаков препинания, апостроф оставляем (can't)
function tokens(text) {
    return String(text).replace(/[.,!?]/g, '').split(/\s+/).filter(Boolean);
}
function tilesStep(phrase) {
    const words = tokens(phrase.en);
    let order = shuffle(words.map((w, i) => i));
    // чтобы плитки не лежали сразу в правильном порядке
    for (let n = 0; n < 5 && order.every((v, i) => v === i); n++) order = shuffle(order);
    return { type: 'tiles', word: phrase, words, pool: order, placed: [], done: false, mistake: false };
}
// слово, где ошиблись в выборе картинки, — ещё раз в «помню / не помню» в этом же занятии
function addWeakWord(word) {
    if (steps.some(s => s.type === 'remember' && s.word === word)) return;
    steps.splice(steps.length - 1, 0, rememberStep(word, 'word', false));
}

// шаги повторения по списку ключей (audioName): слово — выбрать картинку (если есть из чего выбирать), фраза — «помню / не помню»
function reviewStepsFor(keys) {
    const knownWords = Object.keys(state.items).filter(k => CATALOG[k] && CATALOG[k].kind === 'word').map(k => CATALOG[k].item);
    return keys.filter(k => CATALOG[k]).map(k => {
        const c = CATALOG[k];
        if (c.kind === 'word' && knownWords.length >= 3) return choiceStep(c.item, knownWords, true);
        return rememberStep(c.item, c.kind, true);
    });
}
function randomLearnedKeys(n) {
    return shuffle(Object.keys(state.items).filter(k => CATALOG[k])).slice(0, n);
}

// Занятие описывает spec — его можно сохранить и собрать заново (кнопка «Продолжить»):
//   kind: 'lesson' (урок + повторение), 'replay' (пройденный урок ещё раз), 'practice' (всё пройдено — только повторение),
//         'minute' (три карточки «за минуту»); lessonId — для lesson и replay; keys — карточки повторения; seed — случайность.
function newSeed() { return Math.floor(Math.random() * 2147483647); }
function buildSession(spec) {
    seedRandom(spec.seed);
    const lesson = spec.lessonId ? lessonById(spec.lessonId) : null;
    session = { lesson, replay: spec.kind === 'replay', spec };
    if (spec.kind === 'replay') {
        steps = lessonSteps(lesson);
    } else if (spec.kind === 'lesson') {
        const review = reviewStepsFor(spec.keys || []);
        steps = review.length ? [{ type: 'review-intro', count: review.length }, ...review] : [];
        steps.push(...lessonSteps(lesson));
    } else {
        const r = reviewStepsFor(spec.keys || []);
        steps = [{ type: 'review-intro', count: r.length, minute: spec.kind === 'minute' }, ...r, { type: 'finish' }];
    }
    rng = Math.random;
}
function launch(spec, index) {
    buildSession(spec);
    stepIndex = Math.min(index || 0, steps.length - 1);
    showStep();
}

// «Заниматься»: приложение само решает, что повторить и что дать нового
function startSession() {
    if (!state.seenIntro) { showHowItWorks(); return; }
    state.resume = null;
    const due = dueKeys().slice(0, REVIEW_MAX);
    if (allLessonsDone()) {
        launch({ kind: 'practice', keys: due.length ? due : randomLearnedKeys(REVIEW_MAX), seed: newSeed() });
    } else {
        launch({ kind: 'lesson', lessonId: currentLesson().id, keys: due, seed: newSeed() });
    }
}
// «Повторить за минуту»: три карточки — сначала то, что пора повторить
function startMinute() {
    state.resume = null;
    const due = dueKeys().slice(0, 3);
    const keys = due.concat(randomLearnedKeys(8).filter(k => !due.includes(k))).slice(0, 3);
    launch({ kind: 'minute', keys, seed: newSeed() });
}
function continueSession() {
    const r = state.resume;
    if (!r) { startSession(); return; }
    launch(r.spec, r.stepIndex);
}
function replayLesson(lesson) {
    launch({ kind: 'replay', lessonId: lesson.id, seed: newSeed() });
}

// Первый запуск: коротко, как всё устроено
function showHowItWorks() {
    render(`
        <section class="card">
            <h2>Как это работает</h2>
            <p class="big-text">1. Нажмите «🔊 Послушать» — услышите слово или фразу.</p>
            <p class="big-text">2. Выбирайте ответ нажатием. Ошибиться не страшно: приложение подскажет и даст попробовать ещё раз.</p>
            <p class="big-text">3. Кнопка «Дальше» всегда внизу экрана.</p>
            <p>Можно выйти когда угодно — потом урок продолжится с того же места.</p>
        </section>
        <nav class="nav">
            <button class="btn btn-next wide" data-act="intro-ok" data-focus>Понятно, начать</button>
        </nav>`);
}

// Выход из занятия — только после подтверждения, чтобы не выйти случайно
function showExitConfirm() {
    const back = session && session.replay ? 'к теме' : 'на главную';
    render(`
        <section class="card">
            <h2>Выйти из урока?</h2>
            <p class="big-text">Ничего не потеряется. В следующий раз можно продолжить с этого места.</p>
        </section>
        <nav class="nav nav-col">
            <button class="btn btn-next wide" data-act="stay" data-focus>Остаться в уроке</button>
            <button class="btn btn-back" data-act="leave">Выйти ${back}</button>
        </nav>`);
}
function leaveSession() {
    if (session && session.replay) showTopic(session.lesson.id); else showHome();
}

// все шаги одного урока (вступление … итог)
function lessonSteps(lesson) {
    const out = [{ type: 'intro' }];
    lesson.words.forEach(w => out.push({ type: 'word', word: w }));
    out.push({ type: 'exercise-intro' });
    shuffle(lesson.words).forEach(w => out.push(choiceStep(w, lesson.words, false)));
    (lesson.phrases || []).forEach(p => out.push({ type: 'phrase', word: p }));
    // «соберите фразу»: две самые длинные фразы (от трёх слов)
    const tilePhrases = (lesson.phrases || []).filter(p => tokens(p.en).length >= 3)
        .sort((a, b) => tokens(b.en).length - tokens(a.en).length).slice(0, 2);
    tilePhrases.forEach(p => out.push(tilesStep(p)));
    const dlg = typeof DIALOGS !== 'undefined' && DIALOGS[lesson.id];
    if (dlg) {
        out.push({ type: 'dialog-intro', dlg });
        dlg.turns.forEach(t => out.push({ type: 'dialog', dlg, turn: t, word: t, wrong: [], done: false, chosen: null }));
    }
    // «помню / не помню»: фразы урока; слова, где ошиблись в выборе картинки, добавляются по ходу (addWeakWord)
    out.push({ type: 'remember-intro' });
    (lesson.phrases || []).forEach(p => out.push(rememberStep(p, 'phrase', false)));
    out.push({ type: 'finish' });
    return out;
}

// ---------- шаги ----------
function navButtons(nextLabel, hideNext) {
    return `
        <nav class="nav">
            <button class="btn btn-back" data-act="back">← Назад</button>
            ${hideNext ? '' : `<button class="btn btn-next" data-act="next" data-focus>${esc(nextLabel || 'Дальше →')}</button>`}
        </nav>`;
}
function listenButtons(again) {
    return `
        <div class="listen">
            <button class="btn btn-listen" data-act="listen">🔊 ${again ? 'Ещё раз' : 'Послушать'}</button>
            <button class="btn btn-listen slow" data-act="slow">🐢 Медленно</button>
        </div>`;
}

// noSound — не говорить голосом (вернулись назад, перерисовали после ответа); keep — не прокручивать экран наверх
function showStep(noSound, keep) {
    renderKeep = !!keep;
    const step = steps[stepIndex];
    const progress = `<p class="progress">Шаг ${stepIndex + 1} из ${steps.length} · <button class="link" data-act="exit">Выйти</button></p>`;
    const lesson = session.lesson;
    resetRecording();
    // запоминаем место: если выйдут или закроют вкладку, «Продолжить» откроет этот же шаг
    // (повтор пройденного урока не запоминаем, чтобы не затереть начатый новый урок)
    if (!session.replay) {
        state.resume = { spec: session.spec, stepIndex, total: steps.length };
        saveState();
    }

    if (step.type === 'review-intro') {
        render(`${progress}
            <section class="card">
                <h2>${step.minute ? 'Минутка повторения' : 'Сначала повторим'}</h2>
                <p class="big-text">${step.count} ${plural(step.count, 'карточка', 'карточки', 'карточек')} из пройденного. Так слова не забудутся.</p>
            </section>
            ${navButtons('Начать →')}`);
        return;
    }
    if (step.type === 'intro') {
        render(`${progress}
            <section class="card">
                <h2>${esc(lesson.title)}</h2>
                <p class="big-text">${esc(lesson.intro)}</p>
                <p>Нажимайте <b>«Послушать»</b> столько раз, сколько хочется. Торопиться некуда.</p>
            </section>
            ${navButtons('Начать →')}`);
        return;
    }
    if (step.type === 'exercise-intro') {
        render(`${progress}
            <section class="card">
                <h2>Проверим себя</h2>
                <p class="big-text">Вы услышите слово. Нажмите на подходящую картинку.</p>
                <p>Ошибиться не страшно — можно попробовать ещё раз.</p>
            </section>
            ${navButtons('Начать →')}`);
        return;
    }
    if (step.type === 'remember-intro') {
        render(`${progress}
            <section class="card">
                <h2>Что запомнилось?</h2>
                <p class="big-text">Прочитайте или послушайте и выберите правильный перевод.</p>
                <p>Если ошибётесь — не страшно: это слово приложение покажет ещё раз.</p>
            </section>
            ${navButtons('Начать →')}`);
        return;
    }
    if (step.type === 'word' || step.type === 'phrase') {
        const w = step.word;
        const head = step.type === 'word'
            ? `<div class="pic">${pic(w.pic)}</div>
               <p class="word-en" lang="en">${esc(w.en)}</p>
               <p class="word-say">${esc(w.ru_say)} <span class="tr">${esc(w.tr)}</span></p>`
            : `<p class="muted">Фраза</p>
               <p class="phrase-en" lang="en">${esc(w.en)}</p>
               <p class="word-say">${esc(w.ru_say)}</p>`;
        render(`${progress}
            <section class="card word-card">
                ${head}
                <p class="word-ru">${esc(w.ru)}</p>
                ${listenButtons()}
                <p class="muted">${step.type === 'word' ? 'Повторите вслух — так запоминается лучше.' : 'Скажите фразу вслух вместе с голосом.'}</p>
                <div id="rec" class="rec">${recHtml()}</div>
            </section>
            ${navButtons()}`);
        if (!noSound) speak(w, false);
        return;
    }
    if (step.type === 'choice') {
        const opts = step.options.map((o, i) => {
            const isWrong = step.wrong.includes(o.en);
            const isRight = step.done && o.en === step.word.en;
            // после двух ошибок подсвечиваем правильный ответ, чтобы никто не застрял
            const hint = !step.done && step.wrong.length >= 2 && o.en === step.word.en;
            return `<button class="btn option${isWrong ? ' wrong' : ''}${isRight ? ' right' : ''}${hint ? ' hint' : ''}"
                        data-act="choose" data-i="${i}" ${isWrong || step.done ? 'disabled' : ''}>
                        <span class="opt-pic">${pic(o.pic)}</span><span>${esc(o.ru)}</span></button>`;
        }).join('');
        let feedback = '';
        if (step.done) feedback = `<p class="feedback ok">Верно! <b lang="en">${esc(step.word.en)}</b> (${esc(sayOf(step.word))}) — ${esc(step.word.ru)} 👍</p>`;
        else if (step.wrong.length) feedback = `<p class="feedback soft">${step.wrong.length >= 2 ? 'Правильный ответ подсвечен. Послушайте ещё раз.' : 'Почти! Послушайте ещё раз.'}</p>`;
        render(`${progress}
            <section class="card word-card">
                <p class="big-text">Послушайте и выберите картинку</p>
                ${listenButtons(true)}
                <div class="options">${opts}</div>
                ${feedback}
            </section>
            ${navButtons(null, !step.done)}`);
        if (!noSound) speak(step.word, false);
        return;
    }
    if (step.type === 'tiles') {
        // под каждой плиткой — как читать слово русскими буквами (если число слов сходится)
        const say = sayTokens(step.word, step.words.length);
        const label = wi => `<span class="t-en">${esc(step.words[wi])}</span>${say ? `<span class="t-ru">${esc(say[wi])}</span>` : ''}`;
        const placed = step.placed.map((wi, pi) =>
            `<button class="tile placed" data-act="unplace" data-i="${pi}" ${step.done ? 'disabled' : ''}>${label(wi)}</button>`).join('');
        const pool = step.pool.map(wi => step.placed.includes(wi) ? ''
            : `<button class="tile" data-act="place" data-i="${wi}">${label(wi)}</button>`).join('');
        let feedback = '';
        if (step.done) feedback = `<p class="feedback ok">Верно! <b lang="en">${esc(step.word.en)}</b> (${esc(sayOf(step.word))}) — ${esc(step.word.ru)} 👍</p>`;
        else if (step.mistake) feedback = `<p class="feedback soft">Почти! Порядок немного другой. Нажмите на слово сверху, чтобы убрать его, или возьмите подсказку.</p>`;
        render(`${progress}
            <section class="card word-card">
                <p class="big-text">Соберите фразу:<br><b>${esc(step.word.ru)}</b></p>
                ${listenButtons()}
                <div class="tiles-line" lang="en">${placed || '<span class="muted">нажимайте на слова внизу по порядку</span>'}</div>
                <div class="tiles-pool" lang="en">${pool}</div>
                ${!step.done ? '<button class="btn btn-quiet" data-act="tile-hint">💡 Подсказка</button>' : ''}
                ${feedback}
            </section>
            ${navButtons(null, !step.done)}`);
        return;
    }
    if (step.type === 'dialog-intro') {
        const d = step.dlg;
        render(`${progress}
            <section class="card word-card">
                <div class="pic">${pic(d.pic)}</div>
                <h2>Небольшой разговор</h2>
                <p class="big-text">${esc(d.scene)}</p>
                <p>Послушайте, что вам говорят, и выберите ответ.</p>
            </section>
            ${navButtons('Начать →')}`);
        return;
    }
    if (step.type === 'dialog') {
        const d = step.dlg, t = step.turn;
        const opts = t.answers.map((a, i) => {
            const isWrong = step.wrong.includes(i);
            const isChosen = step.done && step.chosen === i;
            return `<button class="btn option answer-opt${isWrong ? ' wrong' : ''}${isChosen ? ' right' : ''}"
                        data-act="answer" data-i="${i}" ${isWrong || step.done ? 'disabled' : ''}>
                        <span><span class="ans-en" lang="en">${esc(a.en)}</span>${sayOf(a) ? `<span class="ans-say">${esc(sayOf(a))}</span>` : ''}<span class="ans-ru">${esc(a.ru)}</span></span></button>`;
        }).join('');
        let feedback = '';
        if (step.done) feedback = `<p class="feedback ok">Отлично, так и отвечают! 👍</p>`;
        else if (step.wrong.length) feedback = `<p class="feedback soft">${esc(t.answers[step.wrong[step.wrong.length - 1]].hint || 'Почти! Попробуйте другой ответ.')}</p>`;
        render(`${progress}
            <section class="card">
                <div class="bubble">
                    <p class="who"><span class="avatar">${pic(d.pic)}</span> ${esc(d.who)}:</p>
                    <p class="line-en" lang="en">${esc(t.en)}</p>
                    ${sayOf(t) ? `<p class="line-say">${esc(sayOf(t))}</p>` : ''}
                    <p class="line-ru">${esc(t.ru)}</p>
                </div>
                ${listenButtons(true)}
                <p class="big-text center">Что ответить?</p>
                <div class="options">${opts}</div>
                ${feedback}
            </section>
            ${navButtons(null, !step.done)}`);
        if (!noSound) speak(t, false);
        return;
    }
    if (step.type === 'remember') {
        const w = step.word;
        const opts = step.options.map((o, i) => {
            const isWrong = step.wrong.includes(i);
            const isRight = step.done && o === w;
            const hint = !step.done && step.wrong.length >= 2 && o === w;
            return `<button class="btn option${isWrong ? ' wrong' : ''}${isRight ? ' right' : ''}${hint ? ' hint' : ''}"
                        data-act="translate" data-i="${i}" ${isWrong || step.done ? 'disabled' : ''}><span>${esc(o.ru)}</span></button>`;
        }).join('');
        let feedback = '';
        if (step.done) feedback = step.firstTry
            ? `<p class="feedback ok">Верно! Вы это помните 👍</p>`
            : `<p class="feedback ok">Верно! Это мы повторим ещё раз в конце.</p>`;
        else if (step.wrong.length) feedback = `<p class="feedback soft">${step.wrong.length >= 2 ? 'Правильный ответ подсвечен.' : 'Почти! Послушайте ещё раз и попробуйте другой вариант.'}</p>`;
        render(`${progress}
            <section class="card word-card">
                <p class="${step.kind === 'word' ? 'word-en' : 'phrase-en'}" lang="en">${esc(w.en)}</p>
                <p class="word-say">${esc(w.ru_say)}</p>
                ${listenButtons()}
                <p class="big-text">Как это перевести?</p>
                <div class="options">${opts}</div>
                ${feedback}
            </section>
            ${navButtons(null, !step.done)}`);
        if (!noSound) speak(w, false);
        return;
    }
    // итог: слова урока сразу попадают в выученные (повторно не добавятся)
    if (lesson && !session.replay) { lesson.words.concat(lesson.phrases || []).forEach(learn); saveState(); }
    const learned = learnedCount();
    // что было в уроке — с чтением русскими буквами
    const recap = lesson ? `<div class="recap">${lesson.words.concat(lesson.phrases || []).map(w =>
        `<p><b lang="en">${esc(w.en)}</b> — <span class="row-say">${esc(sayOf(w))}</span><br><span class="muted">${esc(w.ru)}</span></p>`).join('')}</div>` : '';
    if (!noSound) chime(true);
    render(`${progress}
        <section class="card finish">
            <div class="pic">${pic('🌟')}</div>
            <h2>Отлично!</h2>
            <p class="big-text">${lesson ? esc(lesson.skill) : 'Повторение закончено. Слова не забудутся.'}</p>
            <p>Вы знаете уже ${learned} ${plural(learned, 'слово и фразу', 'слова и фразы', 'слов и фраз')}.</p>
            ${recap}
        </section>
        <nav class="nav">
            <button class="btn btn-next wide" data-act="finish" data-focus>На главную</button>
        </nav>`);
}

// «Ещё не помню» — карточка вернётся в конце этого же занятия (один раз)
function requeue(step) {
    if (step.again) return;
    const copy = rememberStep(step.word, step.kind, step.review);
    copy.again = true;
    steps.splice(steps.length - 1, 0, copy);
}

// занятие для итога недели: сколько новых слов и фраз выучено (повтор и «минутка» — 0)
function logSession(words) {
    state.history.push({ t: Date.now(), words });
    if (state.history.length > 60) state.history = state.history.slice(-60);
}

function finishSession() {
    const lesson = session.lesson;
    if (session.replay) { logSession(0); saveState(); showTopic(lesson.id); return; }   // повтор пройденного: прогресс не меняем
    let words = 0;
    if (lesson) {
        if (!state.done.includes(lesson.id)) {
            state.done.push(lesson.id);
            words = lesson.words.length + (lesson.phrases || []).length;
        }
        lesson.words.concat(lesson.phrases || []).forEach(learn);
        if (state.lessonIndex < LESSONS.length - 1) state.lessonIndex++;
    }
    logSession(words);
    state.resume = null;   // занятие закончено — «Продолжить» больше не нужно
    saveState();
    showHome();
}

function next() { if (stepIndex < steps.length - 1) { stepIndex++; showStep(); } }

// Все кнопки — через один обработчик по data-act
app.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn || btn.disabled) return;
    const act = btn.dataset.act;
    const step = steps[stepIndex];
    if (act === 'start') startSession();
    else if (act === 'continue') continueSession();
    else if (act === 'restart') { state.resume = null; saveState(); startSession(); }
    else if (act === 'minute') startMinute();
    else if (act === 'intro-ok') { state.seenIntro = true; saveState(); startSession(); }
    else if (act === 'next') next();
    else if (act === 'back') {
        if (stepIndex > 0) { stepIndex--; showStep(true); }
        else showExitConfirm();   // на первом шаге «Назад» — это выход, спрашиваем
    }
    else if (act === 'exit') showExitConfirm();
    else if (act === 'stay') showStep(true);
    else if (act === 'leave') leaveSession();
    else if (act === 'rec-start') startRecording();
    else if (act === 'rec-stop') finishRecording();
    else if (act === 'rec-play') playRecording();
    else if (act === 'topics') showTopics();
    else if (act === 'topic') showTopic(btn.dataset.id);
    else if (act === 'replay') { const l = lessonById(btn.dataset.id); if (l) replayLesson(l); }
    else if (act === 'say-item' || act === 'say-slow') {
        const c = CATALOG[btn.dataset.k];
        if (c) speak(c.item, act === 'say-slow');
    }
    else if (act === 'sound') {
        state.sound = !state.sound;
        saveState();
        if (state.sound) chime(false);
        showHome();
    }
    else if (act === 'listen' && step && step.word) speak(step.word, false);
    else if (act === 'slow' && step && step.word) speak(step.word, true);
    else if (act === 'choose') {
        const o = step.options[Number(btn.dataset.i)];
        if (o.en === step.word.en) {
            step.done = true;
            if (step.review) grade(step.word, step.firstTry);
            showStep(true, true);
            speakAfterChime(step.word, step);
        } else {
            if (step.firstTry && !step.review) addWeakWord(step.word);
            step.firstTry = false;
            step.wrong.push(o.en);
            showStep(true, true);
            speak(step.word, false);
        }
    }
    else if (act === 'place' || act === 'tile-hint') {
        if (act === 'place') step.placed.push(Number(btn.dataset.i));
        else {
            // подсказка: убираем неверный хвост и ставим следующее правильное слово
            let ok = 0;
            while (ok < step.placed.length && step.words[step.placed[ok]] === step.words[ok]) ok++;
            step.placed = step.placed.slice(0, ok);
            const nextWord = step.words[ok];
            const wi = step.pool.find(i => !step.placed.includes(i) && step.words[i] === nextWord);
            if (wi !== undefined) step.placed.push(wi);
        }
        step.mistake = false;
        if (step.placed.length === step.words.length) {
            const right = step.placed.every((wi, i) => step.words[wi] === step.words[i]);
            if (right) step.done = true;
            else step.mistake = true;
        }
        showStep(true, true);
        if (step.done) speakAfterChime(step.word, step);
    }
    else if (act === 'unplace') {
        step.placed.splice(Number(btn.dataset.i), 1);
        step.mistake = false;
        showStep(true, true);
    }
    else if (act === 'answer') {
        const i = Number(btn.dataset.i);
        const a = step.turn.answers[i];
        if (a.ok) { step.done = true; step.chosen = i; showStep(true, true); speakAfterChime(a, step); }
        else { step.wrong.push(i); showStep(true, true); speak(step.turn, false); }
    }
    else if (act === 'translate') {
        const i = Number(btn.dataset.i);
        if (step.options[i] === step.word) {
            step.done = true;
            if (step.review && !step.again) grade(step.word, step.firstTry);
            if (!step.firstTry) requeue(step);
            showStep(true, true);
            speakAfterChime(step.word, step);
        } else {
            step.firstTry = false;
            step.wrong.push(i);
            showStep(true, true);
            speak(step.word, false);
        }
    }
    else if (act === 'finish') finishSession();
    else if (act === 'about') showAbout();
    else if (act === 'home') showHome();
    else if (act === 'font') {
        const i = FONT_SIZES.findIndex(f => f.id === state.fontSize);
        state.fontSize = FONT_SIZES[(i + 1) % FONT_SIZES.length].id;
        saveState();
        applyFontSize();
        showHome();
    }
});

// Для проверки контента: index.html?lesson=5 открывает сразу пятый урок
// (после прохождения прогресс продолжится с шестого)
const askedLesson = Number(new URLSearchParams(location.search).get('lesson'));
if (askedLesson >= 1 && askedLesson <= LESSONS.length) { state.lessonIndex = askedLesson - 1; state.resume = null; state.seenIntro = true; }

applyFontSize();
showHome();

// Офлайн-режим
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

