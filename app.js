// app.js — «Английский кому за 40».
// Один главный экран с кнопкой «Заниматься»: приложение само решает, что повторить и что дать нового.
// Занятие — шаги с кнопками «Назад» / «Дальше» (без свайпов и таймеров):
//   повторение старого → вступление → карточки новых слов → «услышал → выбрал картинку» →
//   карточки фраз → «помню / ещё не помню» → итог.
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
const REVIEW_MAX = 8;   // не больше стольких повторений перед уроком

// items: { <audioName>: { box, due } } — выученные слова и фразы
function loadState() {
    const def = { lessonIndex: 0, done: [], fontSize: 'large', items: {} };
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
function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
}

// Все слова и фразы по ключу: { item, kind: 'word' | 'phrase', lesson }
const CATALOG = {};
LESSONS.forEach(l => {
    l.words.forEach(w => { CATALOG[audioName(w.en)] = { item: w, kind: 'word', lesson: l }; });
    (l.phrases || []).forEach(p => { CATALOG[audioName(p.en)] = { item: p, kind: 'phrase', lesson: l }; });
});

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
const AUDIO_V = '?v=3';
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
function render(html) {
    app.innerHTML = html;
    window.scrollTo(0, 0);
    const first = app.querySelector('[data-focus]');
    if (first) first.focus();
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
    render(`
        <header class="top">
            <h1>Английский<br>кому за 40</h1>
        </header>
        <section class="home">
            <p class="big-text">${today}</p>
            <button class="btn btn-main" data-act="start" data-focus>Заниматься</button>
            <p class="muted">${allLessonsDone() ? 'Пройдено уроков: ' + LESSONS.length : 'Урок ' + (state.lessonIndex + 1) + ' из ' + LESSONS.length + ' · 5–10 минут'}</p>
            ${learned ? `<p class="muted">Вы знаете уже ${learned} ${plural(learned, 'слово и фразу', 'слова и фразы', 'слов и фраз')}</p>` : ''}
        </section>
        <footer class="bottom">
            <button class="btn btn-quiet" data-act="font">Размер текста: ${esc((FONT_SIZES.find(f => f.id === state.fontSize) || FONT_SIZES[1]).label)}</button>
        </footer>
    `);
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
function rememberStep(word, kind, review) {
    return { type: 'remember', word, kind, revealed: false, review };
}

function reviewSteps() {
    const keys = dueKeys().slice(0, REVIEW_MAX);
    const knownWords = Object.keys(state.items).filter(k => CATALOG[k] && CATALOG[k].kind === 'word').map(k => CATALOG[k].item);
    return keys.map(k => {
        const c = CATALOG[k];
        // слово — выбрать картинку (если есть из чего выбирать), фраза — «помню / не помню»
        if (c.kind === 'word' && knownWords.length >= 3) return choiceStep(c.item, knownWords, true);
        return rememberStep(c.item, c.kind, true);
    });
}

function startSession() {
    const review = reviewSteps();
    steps = [];
    if (allLessonsDone()) {
        session = { lesson: null };
        // всё пройдено и всё повторено — берём несколько случайных выученных
        let r = review;
        if (!r.length) {
            const keys = shuffle(Object.keys(state.items).filter(k => CATALOG[k])).slice(0, REVIEW_MAX);
            const knownWords = keys.map(k => CATALOG[k]).filter(c => c.kind === 'word').map(c => c.item);
            r = keys.map(k => {
                const c = CATALOG[k];
                return c.kind === 'word' && knownWords.length >= 3 ? choiceStep(c.item, knownWords, true) : rememberStep(c.item, c.kind, true);
            });
        }
        steps = [{ type: 'review-intro', count: r.length }, ...r, { type: 'finish' }];
    } else {
        const lesson = currentLesson();
        session = { lesson };
        if (review.length) steps.push({ type: 'review-intro', count: review.length }, ...review);
        steps.push({ type: 'intro' });
        lesson.words.forEach(w => steps.push({ type: 'word', word: w }));
        steps.push({ type: 'exercise-intro' });
        shuffle(lesson.words).forEach(w => steps.push(choiceStep(w, lesson.words, false)));
        (lesson.phrases || []).forEach(p => steps.push({ type: 'phrase', word: p }));
        steps.push({ type: 'remember-intro' });
        lesson.words.concat(lesson.phrases || []).forEach(w =>
            steps.push(rememberStep(w, lesson.words.includes(w) ? 'word' : 'phrase', false)));
        steps.push({ type: 'finish' });
    }
    stepIndex = 0;
    showStep();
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

function showStep(noSound) {
    const step = steps[stepIndex];
    const progress = `<p class="progress">Шаг ${stepIndex + 1} из ${steps.length}</p>`;
    const lesson = session.lesson;

    if (step.type === 'review-intro') {
        render(`${progress}
            <section class="card">
                <h2>Сначала повторим</h2>
                <p class="big-text">${step.count} ${plural(step.count, 'карточка', 'карточки', 'карточек')} из прошлых уроков. Так слова не забудутся.</p>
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
                <p class="big-text">Посмотрите на слово и вспомните перевод. Потом нажмите «Показать перевод».</p>
                <p>Отвечайте честно: что не запомнилось, приложение покажет ещё раз.</p>
            </section>
            ${navButtons('Начать →')}`);
        return;
    }
    if (step.type === 'word' || step.type === 'phrase') {
        const w = step.word;
        const head = step.type === 'word'
            ? `<div class="pic" aria-hidden="true">${w.pic}</div>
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
                        <span class="opt-pic" aria-hidden="true">${o.pic}</span><span>${esc(o.ru)}</span></button>`;
        }).join('');
        let feedback = '';
        if (step.done) feedback = `<p class="feedback ok">Верно! <b lang="en">${esc(step.word.en)}</b> — ${esc(step.word.ru)} 👍</p>`;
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
    if (step.type === 'remember') {
        const w = step.word;
        const back = step.revealed
            ? `${w.pic ? `<div class="pic small" aria-hidden="true">${w.pic}</div>` : ''}
               <p class="word-ru big">${esc(w.ru)}</p>
               <div class="answer">
                   <button class="btn btn-yes" data-act="remember-yes" data-focus>✅ Помню</button>
                   <button class="btn btn-no" data-act="remember-no">🔁 Ещё не помню</button>
               </div>`
            : `<button class="btn btn-next wide reveal" data-act="reveal" data-focus>Показать перевод</button>`;
        render(`${progress}
            <section class="card word-card">
                <p class="${step.kind === 'word' ? 'word-en' : 'phrase-en'}" lang="en">${esc(w.en)}</p>
                <p class="word-say">${esc(w.ru_say)}</p>
                ${listenButtons()}
                ${back}
            </section>
            ${navButtons(null, true)}`);
        if (!noSound) speak(w, false);
        return;
    }
    // итог: слова урока сразу попадают в выученные (повторно не добавятся)
    if (lesson) { lesson.words.concat(lesson.phrases || []).forEach(learn); saveState(); }
    const learned = learnedCount();
    render(`${progress}
        <section class="card finish">
            <div class="pic" aria-hidden="true">🌟</div>
            <h2>Отлично!</h2>
            <p class="big-text">${lesson ? esc(lesson.skill) : 'Повторение закончено. Слова не забудутся.'}</p>
            <p>Вы знаете уже ${learned} ${plural(learned, 'слово и фразу', 'слова и фразы', 'слов и фраз')}.</p>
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

function finishSession() {
    const lesson = session.lesson;
    if (lesson) {
        lesson.words.concat(lesson.phrases || []).forEach(learn);
        if (!state.done.includes(lesson.id)) state.done.push(lesson.id);
        if (state.lessonIndex < LESSONS.length - 1) state.lessonIndex++;
    }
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
    else if (act === 'next') next();
    else if (act === 'back') {
        if (stepIndex > 0) { stepIndex--; showStep(true); } else showHome();
    }
    else if (act === 'listen' && step && step.word) speak(step.word, false);
    else if (act === 'slow' && step && step.word) speak(step.word, true);
    else if (act === 'choose') {
        const o = step.options[Number(btn.dataset.i)];
        if (o.en === step.word.en) {
            step.done = true;
            if (step.review) grade(step.word, step.firstTry);
            showStep(true);
            speak(step.word, false);
        } else {
            step.firstTry = false;
            step.wrong.push(o.en);
            showStep(true);
            speak(step.word, false);
        }
    }
    else if (act === 'reveal') { step.revealed = true; showStep(true); }
    else if (act === 'remember-yes' || act === 'remember-no') {
        const ok = act === 'remember-yes';
        // повторное нажатие после «Назад» не считаем второй раз
        if (!step.answered) {
            step.answered = true;
            if (step.review && !step.again) grade(step.word, ok);
            if (!ok) requeue(step);
        }
        next();
    }
    else if (act === 'finish') finishSession();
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
if (askedLesson >= 1 && askedLesson <= LESSONS.length) state.lessonIndex = askedLesson - 1;

applyFontSize();
showHome();

// Офлайн-режим
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
