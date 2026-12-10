// app.js — «Английский кому за 40».
// Один главный экран с кнопкой «Заниматься», урок по шагам кнопками «Назад» / «Дальше» (без свайпов и таймеров).
// Все ключи localStorage начинаются с efs_, чтобы не мешать VocabMaster на том же сайте.

const STORE_KEY = 'efs_state_v1';
const FONT_SIZES = [
    { id: 'normal', label: 'Обычный', px: 22 },
    { id: 'large',  label: 'Крупный', px: 26 },
    { id: 'huge',   label: 'Очень крупный', px: 31 }
];

function loadState() {
    const def = { lessonIndex: 0, done: [], fontSize: 'large' };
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

function currentLesson() {
    return LESSONS[Math.min(state.lessonIndex, LESSONS.length - 1)];
}

function showHome() {
    const lesson = currentLesson();
    const allDone = state.done.length >= LESSONS.length;
    render(`
        <header class="top">
            <h1>Английский<br>кому за 40</h1>
        </header>
        <section class="home">
            <p class="big-text">${allDone ? 'Все уроки пройдены. Можно повторить.' : 'Сегодня: <b>' + esc(lesson.title) + '</b>'}</p>
            <button class="btn btn-main" data-act="start" data-focus>Заниматься</button>
            <p class="muted">Урок ${Math.min(state.lessonIndex + 1, LESSONS.length)} из ${LESSONS.length} · 5–10 минут</p>
        </section>
        <footer class="bottom">
            <button class="btn btn-quiet" data-act="font">Размер текста: ${esc((FONT_SIZES.find(f => f.id === state.fontSize) || FONT_SIZES[1]).label)}</button>
        </footer>
    `);
}

// Урок — список шагов: вступление, по карточке на слово, по карточке на фразу, итог.
let lessonSteps = [], stepIndex = 0;
function startLesson() {
    const lesson = currentLesson();
    lessonSteps = [{ type: 'intro' }]
        .concat(lesson.words.map(w => ({ type: 'word', word: w })))
        .concat((lesson.phrases || []).map(p => ({ type: 'phrase', word: p })))
        .concat([{ type: 'finish' }]);
    stepIndex = 0;
    showStep();
}

function navButtons(nextLabel) {
    return `
        <nav class="nav">
            <button class="btn btn-back" data-act="back">← Назад</button>
            <button class="btn btn-next" data-act="next" data-focus>${esc(nextLabel || 'Дальше →')}</button>
        </nav>`;
}

function showStep() {
    const lesson = currentLesson();
    const step = lessonSteps[stepIndex];
    const progress = `<p class="progress" aria-label="Шаг ${stepIndex + 1} из ${lessonSteps.length}">Шаг ${stepIndex + 1} из ${lessonSteps.length}</p>`;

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
    if (step.type === 'word') {
        const w = step.word;
        render(`${progress}
            <section class="card word-card">
                <div class="pic" aria-hidden="true">${w.pic}</div>
                <p class="word-en" lang="en">${esc(w.en)}</p>
                <p class="word-say">${esc(w.ru_say)} <span class="tr">${esc(w.tr)}</span></p>
                <p class="word-ru">${esc(w.ru)}</p>
                <div class="listen">
                    <button class="btn btn-listen" data-act="listen">🔊 Послушать</button>
                    <button class="btn btn-listen slow" data-act="slow">🐢 Медленно</button>
                </div>
                <p class="muted">Повторите вслух — так запоминается лучше.</p>
            </section>
            ${navButtons()}`);
        speak(w, false);
        return;
    }
    if (step.type === 'phrase') {
        const p = step.word;
        render(`${progress}
            <section class="card word-card">
                <p class="muted">Фраза</p>
                <p class="phrase-en" lang="en">${esc(p.en)}</p>
                <p class="word-say">${esc(p.ru_say)}</p>
                <p class="word-ru">${esc(p.ru)}</p>
                <div class="listen">
                    <button class="btn btn-listen" data-act="listen">🔊 Послушать</button>
                    <button class="btn btn-listen slow" data-act="slow">🐢 Медленно</button>
                </div>
                <p class="muted">Скажите фразу вслух вместе с голосом.</p>
            </section>
            ${navButtons()}`);
        speak(p, false);
        return;
    }
    // итог
    render(`${progress}
        <section class="card finish">
            <div class="pic" aria-hidden="true">🌟</div>
            <h2>Отлично!</h2>
            <p class="big-text">${esc(lesson.skill)}</p>
        </section>
        <nav class="nav">
            <button class="btn btn-next wide" data-act="finish" data-focus>На главную</button>
        </nav>`);
}

function finishLesson() {
    const lesson = currentLesson();
    if (!state.done.includes(lesson.id)) state.done.push(lesson.id);
    if (state.lessonIndex < LESSONS.length - 1) state.lessonIndex++;
    saveState();
    showHome();
}

// Все кнопки — через один обработчик по data-act
app.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act;
    const step = lessonSteps[stepIndex];
    if (act === 'start') startLesson();
    else if (act === 'next') { if (stepIndex < lessonSteps.length - 1) { stepIndex++; showStep(); } }
    else if (act === 'back') { if (stepIndex > 0) { stepIndex--; showStep(); } else showHome(); }
    else if (act === 'listen' && step && step.word) speak(step.word, false);
    else if (act === 'slow' && step && step.word) speak(step.word, true);
    else if (act === 'finish') finishLesson();
    else if (act === 'font') {
        const i = FONT_SIZES.findIndex(f => f.id === state.fontSize);
        state.fontSize = FONT_SIZES[(i + 1) % FONT_SIZES.length].id;
        saveState();
        applyFontSize();
        showHome();
    }
});

// Для проверки контента: index.html?lesson=5 открывает сразу пятый урок (прогресс не трогает)
const askedLesson = Number(new URLSearchParams(location.search).get('lesson'));
if (askedLesson >= 1 && askedLesson <= LESSONS.length) state.lessonIndex = askedLesson - 1;

applyFontSize();
showHome();

// Офлайн-режим
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
