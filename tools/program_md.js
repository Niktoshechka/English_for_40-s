// Обзор программы для проверки глазами: собирает PROGRAM.md из lessons.js.
// Запуск: node D:\english-for-seniors\tools\program_md.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const ctx = {};
vm.runInNewContext(fs.readFileSync(path.join(root, 'lessons.js'), 'utf8') + '\nthis.LESSONS = LESSONS;', ctx);

const out = ['# Программа уроков', '',
    'Собрано из `lessons.js` скриптом `tools/program_md.js` — правки вносить в `lessons.js`, потом пересобрать.', ''];
ctx.LESSONS.forEach((l, i) => {
    out.push(`## ${i + 1}. ${l.title}`, '', `_${l.intro}_`, '',
        '| | Слово | Как читать | Транскрипция | Перевод |', '|---|---|---|---|---|');
    l.words.forEach(w => out.push(`| ${w.pic} | **${w.en}** | ${w.ru_say} | ${w.tr} | ${w.ru} |`));
    out.push('', '| Фраза | Как читать | Перевод |', '|---|---|---|');
    (l.phrases || []).forEach(p => out.push(`| **${p.en}** | ${p.ru_say} | ${p.ru} |`));
    out.push('', `Итог: «${l.skill}»`, '');
});
fs.writeFileSync(path.join(root, 'PROGRAM.md'), out.join('\n'), 'utf8');
console.log('PROGRAM.md:', ctx.LESSONS.length, 'уроков');
