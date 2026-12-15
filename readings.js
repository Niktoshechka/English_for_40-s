// readings.js — как читать русскими буквами реплики разговоров (dialogs.js), которых нет в lessons.js.
// Ключ — английский текст, в app.js он превращается в имя записи через audioName(), так что
// «Hello!» и «hello» — одна запись. Слова и фразы из уроков берут чтение из lessons.js (ru_say).
// Ударение — знак ́ после ударной гласной, только в словах из двух и больше слогов.
const READINGS = {};
[
    ['Do you want some water?',                  'ду ю уо́нт сам уо́тэр'],
    ['Hello! What is your name?',                'хэло́у! уат из ёр нэйм'],
    ['Where are you from?',                      'уэр ар ю фрам'],
    ['Hello! What would you like?',              'хэло́у! уат вуд ю лайк'],
    ['With milk?',                               'уиз милк'],
    ['And sugar?',                               'энд шу́гэр'],
    ['Hello! How many people?',                  'хэло́у! ха́у мэ́ни пи́пл'],
    ['What would you like?',                     'уат вуд ю лайк'],
    ['Anything else?',                           'э́нисинг элс'],
    ['Hello! Can I help you?',                   'хэло́у! кэн ай хэлп ю'],
    ['Bread and two apples. Three dollars.',     'брэд энд ту э́плз. сри до́лэрз'],
    ['Yes, of course. Do you need a bag?',       'йес, ов корс. ду ю нид э бэг'],
    ['Hi! How are you?',                         'хай! ха́у ар ю'],
    ['Look! I made a picture for you.',          'лук! ай мэйд э пи́кчэр фор ю'],
    ['Beautiful! Well done!',                    'бью́тифул! уэл дан'],
    ['Hello? Can you hear me?',                  'хэло́у? кэн ю хир ми'],
    ['Sorry! And now?',                          'со́ри! энд нау'],
    ['Yes, thank you.',                          'йес, сэ́нк ю'],
    ['I have to go. Bye!',                       'ай хэв ту гоу. бай'],
    ['Excuse me, where is the exit?',            'икскью́з ми, уэр из зи э́гзит'],
    ['It is here.',                              'ит из хир'],
    ['Push or pull?',                            'пуш ор пул'],
    ['Is this shop open?',                       'из зис шоп о́упэн'],
    ['No. It is closed.',                        'ноу. ит из клоузд'],
    ['Hello! Your passport, please.',            'хэло́у! ёр пэ́спорт, плиз'],
    ['Window or aisle?',                         'уи́ндоу ор айл'],
    ['Here is your ticket. Gate five.',          'хир из ёр ти́кит. гейт файв'],
    ['Good evening! Can I help you?',            'гуд и́внинг! кэн ай хэлп ю'],
    ['Your name, please?',                       'ёр нэйм, плиз'],
    ['Room ten. Here is your key.',              'рум тэн. хир из ёр ки'],
    ['Hello! Where to?',                         'хэло́у! уэр ту'],
    ['OK. Fifty dollars.',                       'оукэ́й. фи́фти до́лэрз'],
    ['Yes, of course.',                          'йес, ов корс'],
    ['Take this medicine. One in the morning.',  'тэйк зис мэ́дисин. уан ин зэ мо́рнинг'],
    ['If it still hurts, see a doctor.',         'иф ит стил хёртс, си э до́ктэр'],
    ['Thank you. Goodbye!',                      'сэ́нк ю. гудба́й']
].forEach(([en, say]) => { READINGS[audioName(en)] = say; });
