// sw.js — офлайн-режим «Английский кому за 40».
//
// ВАЖНО: при каждом изменении файлов приложения увеличивайте номер в CACHE_VERSION,
// иначе у пользователей останется старая версия из кэша.
// Новый файл (скрипт, картинку) добавляйте в FILES; записи слов и фраз берутся из lessons.js сами.
// Имена кэшей начинаются с «efs-»: удаляем только свои старые кэши, чужие (VocabMaster на том же сайте) не трогаем.
const CACHE_PREFIX = 'efs-';
const CACHE_VERSION = CACHE_PREFIX + '11';

// записи и рисунки берём из уроков и диалогов — список не нужно вести руками
importScripts('lessons.js', 'dialogs.js');
const texts = [], pics = ['🌟'];
LESSONS.forEach(l => {
    [...l.words, ...(l.phrases || [])].forEach(w => { texts.push(w.en); if (w.pic) pics.push(w.pic); });
    const d = DIALOGS[l.id];
    if (d) {
        pics.push(d.pic);
        d.turns.forEach(t => { texts.push(t.en); t.answers.forEach(a => texts.push(a.en)); });
    }
});
function twemojiName(e) {   // как в app.js
    const cps = [...e].map(c => c.codePointAt(0));
    const zwj = cps.includes(0x200d);
    return cps.filter(c => zwj || c !== 0xfe0f).map(c => c.toString(16)).join('-');
}
const MEDIA = [...new Set([
    ...texts.map(t => './audio/words/' + audioName(t) + '.mp3'),
    ...pics.map(p => './assets/pics/' + twemojiName(p) + '.svg')
])];

const FILES = [
    './',
    './index.html',
    './style.css',
    './lessons.js',
    './dialogs.js',
    './readings.js',
    './app.js',
    './manifest.json',
    './icons/icon.svg',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/icon-maskable-512.png',
    './icons/apple-touch-icon.png'
].concat(MEDIA);

function precache() {
    return caches.open(CACHE_VERSION)
        .then(cache => cache.addAll(FILES.map(url => new Request(url, { cache: 'reload' }))));
}

self.addEventListener('install', (event) => {
    event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(keys
                .filter(k => k.startsWith(CACHE_PREFIX) && k !== CACHE_VERSION)
                .map(k => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

// Свои файлы — из кэша, иначе из сети с докладыванием в кэш.
self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;

    // Кэш могло удалить другое приложение на том же сайте (sw.js VocabMaster удаляет все чужие кэши):
    // при открытии приложения проверяем и, если кэша нет, скачиваем всё заново в фоне.
    if (req.mode === 'navigate') {
        event.waitUntil(caches.has(CACHE_VERSION).then(has => has || precache()).catch(() => {}));
    }

    event.respondWith(
        caches.match(req, { ignoreSearch: true }).then(cached => {
            // Safari просит аудио частями (Range): отдаём часть из кэша (206), как в VocabMaster
            const range = cached && /^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range') || '');
            if (range) {
                return cached.arrayBuffer().then(buf => {
                    const from = Number(range[1]);
                    const to = range[2] ? Math.min(Number(range[2]), buf.byteLength - 1) : buf.byteLength - 1;
                    return new Response(buf.slice(from, to + 1), {
                        status: 206,
                        headers: {
                            'Content-Type': cached.headers.get('Content-Type') || 'audio/mpeg',
                            'Content-Range': `bytes ${from}-${to}/${buf.byteLength}`,
                            'Content-Length': String(to - from + 1)
                        }
                    });
                });
            }
            if (cached) return cached;
            return fetch(req).then(res => {
                if (res && res.ok && res.type === 'basic') {
                    const copy = res.clone();
                    event.waitUntil(caches.open(CACHE_VERSION).then(c => c.put(req, copy)).catch(() => {}));
                }
                return res;
            }).catch(() => {
                if (req.mode === 'navigate') return caches.match('./index.html');
                return Response.error();
            });
        })
    );
});
