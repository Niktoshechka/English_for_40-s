// sw.js — офлайн-режим «Английский кому за 40».
//
// ВАЖНО: при каждом изменении файлов приложения увеличивайте номер в CACHE_VERSION,
// иначе у пользователей останется старая версия из кэша.
// Новый файл (скрипт, картинку) добавляйте в FILES; записи слов и фраз берутся из lessons.js сами.
// Имена кэшей начинаются с «efs-»: удаляем только свои старые кэши, чужие (VocabMaster на том же сайте) не трогаем.
const CACHE_PREFIX = 'efs-';
const CACHE_VERSION = CACHE_PREFIX + '4';

importScripts('lessons.js');
const AUDIO_FILES = [];
LESSONS.forEach(l => [...l.words, ...(l.phrases || [])].forEach(w => AUDIO_FILES.push('./audio/words/' + audioName(w.en) + '.mp3')));

const FILES = [
    './',
    './index.html',
    './style.css',
    './lessons.js',
    './app.js',
    './manifest.json',
    './icons/icon.svg'
].concat(AUDIO_FILES);

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_VERSION)
            .then(cache => cache.addAll(FILES.map(url => new Request(url, { cache: 'reload' }))))
            .then(() => self.skipWaiting())
    );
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
