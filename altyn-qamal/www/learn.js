'use strict';
/* Обучение: словарь (ru / en / kk / pl), прогресс, вопросы и озвучка.
   Изучаемые языки: en — английский, kk — казахский, pl — польский.
   Язык интерфейса (ru / kk / en) даёт перевод. */
window.AQ_Learn = (function () {
  const W = {
    // 1. Приветствия
    hello: { ru: 'привет', en: 'hello', kk: 'сәлем', pl: 'cześć' },
    goodbye: { ru: 'до свидания', en: 'goodbye', kk: 'сау болыңыз', pl: 'do widzenia' },
    thanks: { ru: 'спасибо', en: 'thank you', kk: 'рахмет', pl: 'dziękuję' },
    yes: { ru: 'да', en: 'yes', kk: 'иә', pl: 'tak' },
    no: { ru: 'нет', en: 'no', kk: 'жоқ', pl: 'nie' },
    please: { ru: 'пожалуйста', en: 'please', kk: 'өтінемін', pl: 'proszę' },
    sorry: { ru: 'извините', en: 'sorry', kk: 'кешіріңіз', pl: 'przepraszam' },
    friend: { ru: 'друг', en: 'friend', kk: 'дос', pl: 'przyjaciel' },
    // 2. Числа
    one: { ru: 'один', en: 'one', kk: 'бір', pl: 'jeden' },
    two: { ru: 'два', en: 'two', kk: 'екі', pl: 'dwa' },
    three: { ru: 'три', en: 'three', kk: 'үш', pl: 'trzy' },
    four: { ru: 'четыре', en: 'four', kk: 'төрт', pl: 'cztery' },
    five: { ru: 'пять', en: 'five', kk: 'бес', pl: 'pięć' },
    six: { ru: 'шесть', en: 'six', kk: 'алты', pl: 'sześć' },
    seven: { ru: 'семь', en: 'seven', kk: 'жеті', pl: 'siedem' },
    eight: { ru: 'восемь', en: 'eight', kk: 'сегіз', pl: 'osiem' },
    // 3. Природа и цвета
    moon: { ru: 'луна', en: 'moon', kk: 'ай', pl: 'księżyc' },
    sun: { ru: 'солнце', en: 'sun', kk: 'күн', pl: 'słońce' },
    water: { ru: 'вода', en: 'water', kk: 'су', pl: 'woda' },
    tree: { ru: 'дерево', en: 'tree', kk: 'ағаш', pl: 'drzewo' },
    flower: { ru: 'цветок', en: 'flower', kk: 'гүл', pl: 'kwiat' },
    red: { ru: 'красный', en: 'red', kk: 'қызыл', pl: 'czerwony' },
    green: { ru: 'зелёный', en: 'green', kk: 'жасыл', pl: 'zielony' },
    blue: { ru: 'синий', en: 'blue', kk: 'көк', pl: 'niebieski' },
    // 4. Действия и дом
    door: { ru: 'дверь', en: 'door', kk: 'есік', pl: 'drzwi' },
    key: { ru: 'ключ', en: 'key', kk: 'кілт', pl: 'klucz' },
    fire: { ru: 'огонь', en: 'fire', kk: 'от', pl: 'ogień' },
    run: { ru: 'бегать', en: 'to run', kk: 'жүгіру', pl: 'biegać' },
    jump: { ru: 'прыгать', en: 'to jump', kk: 'секіру', pl: 'skakać' },
    stop: { ru: 'стой', en: 'stop', kk: 'тоқта', pl: 'stój' },
    left: { ru: 'налево', en: 'left', kk: 'солға', pl: 'w lewo' },
    right: { ru: 'направо', en: 'right', kk: 'оңға', pl: 'w prawo' },
    // 5. Люди и небо
    sky: { ru: 'небо', en: 'sky', kk: 'аспан', pl: 'niebo' },
    bell: { ru: 'колокол', en: 'bell', kk: 'қоңырау', pl: 'dzwon' },
    city: { ru: 'город', en: 'city', kk: 'қала', pl: 'miasto' },
    mother: { ru: 'мать', en: 'mother', kk: 'ана', pl: 'matka' },
    father: { ru: 'отец', en: 'father', kk: 'әке', pl: 'ojciec' },
    home: { ru: 'дом', en: 'home', kk: 'үй', pl: 'dom' },
    light: { ru: 'свет', en: 'light', kk: 'жарық', pl: 'światło' },
    victory: { ru: 'победа', en: 'victory', kk: 'жеңіс', pl: 'zwycięstwo' },
    // 5. Животные (Пальмовый оазис)
    elephant: { ru: 'слон', en: 'elephant', kk: 'піл', pl: 'słoń' },
    monkey: { ru: 'обезьяна', en: 'monkey', kk: 'маймыл', pl: 'małpa' },
    crocodile: { ru: 'крокодил', en: 'crocodile', kk: 'қолтырауын', pl: 'krokodyl' },
    camel: { ru: 'верблюд', en: 'camel', kk: 'түйе', pl: 'wielbłąd' },
    horse: { ru: 'лошадь', en: 'horse', kk: 'жылқы', pl: 'koń' },
    bird: { ru: 'птица', en: 'bird', kk: 'құс', pl: 'ptak' },
    lion: { ru: 'лев', en: 'lion', kk: 'арыстан', pl: 'lew' },
    fish: { ru: 'рыба', en: 'fish', kk: 'балық', pl: 'ryba' },
    // 6. Еда и угощения (Царский зверинец)
    bread: { ru: 'хлеб', en: 'bread', kk: 'нан', pl: 'chleb' },
    apple: { ru: 'яблоко', en: 'apple', kk: 'алма', pl: 'jabłko' },
    milk: { ru: 'молоко', en: 'milk', kk: 'сүт', pl: 'mleko' },
    tea: { ru: 'чай', en: 'tea', kk: 'шай', pl: 'herbata' },
    honey: { ru: 'мёд', en: 'honey', kk: 'бал', pl: 'miód' },
    meat: { ru: 'мясо', en: 'meat', kk: 'ет', pl: 'mięso' },
    salt: { ru: 'соль', en: 'salt', kk: 'тұз', pl: 'sól' },
    egg: { ru: 'яйцо', en: 'egg', kk: 'жұмыртқа', pl: 'jajko' },
    // 7. Зима и погода (Зимний царский сад)
    snow: { ru: 'снег', en: 'snow', kk: 'қар', pl: 'śnieg' },
    ice: { ru: 'лёд', en: 'ice', kk: 'мұз', pl: 'lód' },
    cold: { ru: 'холодный', en: 'cold', kk: 'суық', pl: 'zimny' },
    warm: { ru: 'тёплый', en: 'warm', kk: 'жылы', pl: 'ciepły' },
    winter: { ru: 'зима', en: 'winter', kk: 'қыс', pl: 'zima' },
    wind: { ru: 'ветер', en: 'wind', kk: 'жел', pl: 'wiatr' },
    star: { ru: 'звезда', en: 'star', kk: 'жұлдыз', pl: 'gwiazda' },
    cloud: { ru: 'облако', en: 'cloud', kk: 'бұлт', pl: 'chmura' },
    // 8. Джунгли и лес (Изумрудные джунгли)
    parrot: { ru: 'попугай', en: 'parrot', kk: 'тотықұс', pl: 'papuga' },
    snake: { ru: 'змея', en: 'snake', kk: 'жылан', pl: 'wąż' },
    tiger: { ru: 'тигр', en: 'tiger', kk: 'жолбарыс', pl: 'tygrys' },
    frog: { ru: 'лягушка', en: 'frog', kk: 'бақа', pl: 'żaba' },
    leaf: { ru: 'лист', en: 'leaf', kk: 'жапырақ', pl: 'liść' },
    rain: { ru: 'дождь', en: 'rain', kk: 'жаңбыр', pl: 'deszcz' },
    forest: { ru: 'лес', en: 'forest', kk: 'орман', pl: 'las' },
    banana: { ru: 'банан', en: 'banana', kk: 'банан', pl: 'banan' },
    // 9. Вода и дорога (Река водопадов)
    river: { ru: 'река', en: 'river', kk: 'өзен', pl: 'rzeka' },
    waterfall: { ru: 'водопад', en: 'waterfall', kk: 'сарқырама', pl: 'wodospad' },
    boat: { ru: 'лодка', en: 'boat', kk: 'қайық', pl: 'łódka' },
    bridge: { ru: 'мост', en: 'bridge', kk: 'көпір', pl: 'most' },
    stone: { ru: 'камень', en: 'stone', kk: 'тас', pl: 'kamień' },
    mountain: { ru: 'гора', en: 'mountain', kk: 'тау', pl: 'góra' },
    road: { ru: 'дорога', en: 'road', kk: 'жол', pl: 'droga' },
    swim: { ru: 'плавать', en: 'to swim', kk: 'жүзу', pl: 'pływać' },
    // 10. Море и остров (Черепаший остров)
    sea: { ru: 'море', en: 'sea', kk: 'теңіз', pl: 'morze' },
    island: { ru: 'остров', en: 'island', kk: 'арал', pl: 'wyspa' },
    ship: { ru: 'корабль', en: 'ship', kk: 'кеме', pl: 'statek' },
    sand: { ru: 'песок', en: 'sand', kk: 'құм', pl: 'piasek' },
    wave: { ru: 'волна', en: 'wave', kk: 'толқын', pl: 'fala' },
    turtle: { ru: 'черепаха', en: 'turtle', kk: 'тасбақа', pl: 'żółw' },
    treasure: { ru: 'сокровище', en: 'treasure', kk: 'қазына', pl: 'skarb' },
    map: { ru: 'карта', en: 'map', kk: 'карта', pl: 'mapa' },
    // 11. Музыка и праздник (Дворец песен)
    music: { ru: 'музыка', en: 'music', kk: 'музыка', pl: 'muzyka' },
    song: { ru: 'песня', en: 'song', kk: 'ән', pl: 'piosenka' },
    dance: { ru: 'танцевать', en: 'to dance', kk: 'билеу', pl: 'tańczyć' },
    gift: { ru: 'подарок', en: 'gift', kk: 'сыйлық', pl: 'prezent' },
    holiday: { ru: 'праздник', en: 'holiday', kk: 'мереке', pl: 'święto' },
    king: { ru: 'царь', en: 'king', kk: 'патша', pl: 'król' },
    palace: { ru: 'дворец', en: 'palace', kk: 'сарай', pl: 'pałac' },
    gold: { ru: 'золото', en: 'gold', kk: 'алтын', pl: 'złoto' },
    // Надписи в мире (зелья, выход)
    heal: { ru: 'лекарство', en: 'HEAL', kk: 'ЕМ', pl: 'LEK' },
    life: { ru: 'жизнь', en: 'LIFE', kk: 'ӨМІР', pl: 'ŻYCIE' },
    poison: { ru: 'яд', en: 'POISON', kk: 'У', pl: 'TRUCIZNA' },
    exit: { ru: 'выход', en: 'EXIT', kk: 'ШЫҒУ', pl: 'WYJŚCIE' }
  };
  const LEVEL_WORDS = [
    ['hello', 'goodbye', 'thanks', 'yes', 'no', 'please', 'sorry', 'friend'],
    ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'],
    ['moon', 'sun', 'water', 'tree', 'flower', 'red', 'green', 'blue'],
    ['door', 'key', 'fire', 'run', 'jump', 'stop', 'left', 'right'],
    ['elephant', 'monkey', 'crocodile', 'camel', 'horse', 'bird', 'lion', 'fish'],
    ['bread', 'apple', 'milk', 'tea', 'honey', 'meat', 'salt', 'egg'],
    ['snow', 'ice', 'cold', 'warm', 'winter', 'wind', 'star', 'cloud'],
    ['parrot', 'snake', 'tiger', 'frog', 'leaf', 'rain', 'forest', 'banana'],
    ['river', 'waterfall', 'boat', 'bridge', 'stone', 'mountain', 'road', 'swim'],
    ['sea', 'island', 'ship', 'sand', 'wave', 'turtle', 'treasure', 'map'],
    ['music', 'song', 'dance', 'gift', 'holiday', 'king', 'palace', 'gold'],
    ['sky', 'bell', 'city', 'mother', 'father', 'home', 'light', 'victory']
  ];
  const TOPICS = [
    { ru: 'Приветствия', en: 'Greetings', kk: 'Амандасу' },
    { ru: 'Числа', en: 'Numbers', kk: 'Сандар' },
    { ru: 'Природа и цвета', en: 'Nature and colours', kk: 'Табиғат пен түстер' },
    { ru: 'Действия и дом', en: 'Actions and home', kk: 'Әрекет пен үй' },
    { ru: 'Животные', en: 'Animals', kk: 'Жануарлар' },
    { ru: 'Еда и угощения', en: 'Food and treats', kk: 'Тағам мен дәм' },
    { ru: 'Зима и погода', en: 'Winter and weather', kk: 'Қыс пен ауа райы' },
    { ru: 'Джунгли и лес', en: 'Jungle and forest', kk: 'Джунгли мен орман' },
    { ru: 'Вода и дорога', en: 'Water and roads', kk: 'Су мен жол' },
    { ru: 'Море и остров', en: 'Sea and island', kk: 'Теңіз бен арал' },
    { ru: 'Музыка и праздник', en: 'Music and celebration', kk: 'Музыка мен мереке' },
    { ru: 'Люди и небо', en: 'People and the sky', kk: 'Адамдар мен аспан' }
  ];
  // Разговорник: по 4 фразы на уровень. Открываются за выполненное задание уровня.
  const PH = (ru, en, kk, pl) => ({ ru, en, kk, pl });
  const PHRASES = [
    [PH('Привет, друг!', 'Hello, friend!', 'Сәлем, дос!', 'Cześć, przyjacielu!'), PH('Большое спасибо.', 'Thank you very much.', 'Көп рахмет.', 'Dziękuję bardzo.'),
      PH('Как тебя зовут?', 'What is your name?', 'Сенің атың кім?', 'Jak masz na imię?'), PH('Меня зовут Ерлан.', 'My name is Erlan.', 'Менің атым Ерлан.', 'Mam na imię Erlan.')],
    [PH('Сколько это стоит?', 'How much is it?', 'Бұл қанша тұрады?', 'Ile to kosztuje?'), PH('У меня два ключа.', 'I have two keys.', 'Менде екі кілт бар.', 'Mam dwa klucze.'),
      PH('Сколько тебе лет?', 'How old are you?', 'Сен неше жастасың?', 'Ile masz lat?'), PH('Раз, два, три — вперёд!', 'One, two, three — go!', 'Бір, екі, үш — алға!', 'Raz, dwa, trzy — naprzód!')],
    [PH('Луна яркая.', 'The moon is bright.', 'Ай жарық.', 'Księżyc jest jasny.'), PH('Я вижу красный цветок.', 'I see a red flower.', 'Мен қызыл гүлді көремін.', 'Widzę czerwony kwiat.'),
      PH('Вода холодная.', 'The water is cold.', 'Су суық.', 'Woda jest zimna.'), PH('Небо синее.', 'The sky is blue.', 'Аспан көк.', 'Niebo jest niebieskie.')],
    [PH('Открой дверь, пожалуйста.', 'Open the door, please.', 'Есікті ашшы, өтінемін.', 'Otwórz drzwi, proszę.'), PH('Беги налево!', 'Run to the left!', 'Солға жүгір!', 'Biegnij w lewo!'),
      PH('Осторожно, огонь!', 'Be careful, fire!', 'Абайла, от!', 'Uważaj, ogień!'), PH('Где ключ?', 'Where is the key?', 'Кілт қайда?', 'Gdzie jest klucz?')],
    [PH('Слон большой.', 'The elephant is big.', 'Піл үлкен.', 'Słoń jest duży.'), PH('Обезьяна голодная.', 'The monkey is hungry.', 'Маймыл аш.', 'Małpa jest głodna.'),
      PH('Не трогай крокодила!', 'Don\'t touch the crocodile!', 'Қолтырауынға тиме!', 'Nie dotykaj krokodyla!'), PH('Я люблю верблюдов.', 'I like camels.', 'Мен түйені жақсы көремін.', 'Lubię wielbłądy.')],
    [PH('Я голоден.', 'I am hungry.', 'Мен ашпын.', 'Jestem głodny.'), PH('Чай с молоком, пожалуйста.', 'Tea with milk, please.', 'Сүтті шай, өтінемін.', 'Herbatę z mlekiem, proszę.'),
      PH('Этот хлеб вкусный.', 'This bread is tasty.', 'Бұл нан дәмді.', 'Ten chleb jest smaczny.'), PH('Приятного аппетита!', 'Enjoy your meal!', 'Ас болсын!', 'Smacznego!')],
    [PH('Сегодня холодно.', 'It is cold today.', 'Бүгін суық.', 'Dziś jest zimno.'), PH('Идёт снег.', 'It is snowing.', 'Қар жауып тұр.', 'Pada śnieg.'),
      PH('С Новым годом!', 'Happy New Year!', 'Жаңа жылыңыз құтты болсын!', 'Szczęśliwego Nowego Roku!'), PH('Звёзды красивые.', 'The stars are beautiful.', 'Жұлдыздар әдемі.', 'Gwiazdy są piękne.')],
    [PH('Попугай умеет говорить.', 'The parrot can talk.', 'Тотықұс сөйлей алады.', 'Papuga umie mówić.'), PH('Осторожно, змея!', 'Watch out, a snake!', 'Абайла, жылан!', 'Uważaj, wąż!'),
      PH('Идёт сильный дождь.', 'It is raining hard.', 'Қатты жаңбыр жауып тұр.', 'Mocno pada deszcz.'), PH('В лесу много деревьев.', 'There are many trees in the forest.', 'Орманда ағаш көп.', 'W lesie jest dużo drzew.')],
    [PH('Река очень быстрая.', 'The river is very fast.', 'Өзен өте жылдам.', 'Rzeka jest bardzo szybka.'), PH('Я умею плавать.', 'I can swim.', 'Мен жүзе аламын.', 'Umiem pływać.'),
      PH('Где мост?', 'Where is the bridge?', 'Көпір қайда?', 'Gdzie jest most?'), PH('Какой красивый водопад!', 'What a beautiful waterfall!', 'Қандай әдемі сарқырама!', 'Jaki piękny wodospad!')],
    [PH('Море тёплое.', 'The sea is warm.', 'Теңіз жылы.', 'Morze jest ciepłe.'), PH('У меня есть карта.', 'I have a map.', 'Менде карта бар.', 'Mam mapę.'),
      PH('Корабль плывёт к острову.', 'The ship sails to the island.', 'Кеме аралға қарай жүзіп барады.', 'Statek płynie na wyspę.'), PH('Мы нашли сокровище!', 'We found the treasure!', 'Біз қазынаны таптық!', 'Znaleźliśmy skarb!')],
    [PH('Давай танцевать!', "Let's dance!", 'Билейік!', 'Zatańczmy!'), PH('Мне нравится эта песня.', 'I like this song.', 'Маған бұл ән ұнайды.', 'Podoba mi się ta piosenka.'),
      PH('Это подарок для тебя.', 'This is a gift for you.', 'Бұл саған сыйлық.', 'To jest prezent dla ciebie.'), PH('Добро пожаловать во дворец!', 'Welcome to the palace!', 'Сарайға қош келдіңіз!', 'Witamy w pałacu!')],
    [PH('Я люблю свой город.', 'I love my city.', 'Мен өз қаламды жақсы көремін.', 'Kocham moje miasto.'), PH('Где мой дом?', 'Where is my home?', 'Менің үйім қайда?', 'Gdzie jest mój dom?'),
      PH('Мы победили!', 'We won!', 'Біз жеңдік!', 'Wygraliśmy!'), PH('До свидания, до встречи!', 'Goodbye, see you soon!', 'Сау бол, кездескенше!', 'Do widzenia, do zobaczenia!')]
  ];
  const phraseId = (lvl, i) => `p${lvl}_${i}`;
  const phraseById = (id) => { const m = /^p(\d+)_(\d+)$/.exec(id); return m ? PHRASES[+m[1]][+m[2]] : null; };
  const TARGETS = ['en', 'kk', 'pl'];
  const NAMES = {
    ru: { en: 'Английский', kk: 'Казахский', pl: 'Польский' },
    en: { en: 'English', kk: 'Kazakh', pl: 'Polish' },
    kk: { en: 'Ағылшын тілі', kk: 'Қазақ тілі', pl: 'Поляк тілі' }
  };
  const NATIVE = { en: 'English', kk: 'Қазақша', pl: 'Polski' };

  // ── Прогресс (отдельно для каждого изучаемого языка) ──
  function load(t) {
    let p; try { p = JSON.parse(localStorage.getItem('aq_prog_' + t)) || { w: {}, stars: [], v: 5 }; } catch (e) { p = { w: {}, stars: [], v: 5 }; }
    if (!p.ph) p.ph = {};
    const last = LEVEL_WORDS.length - 1;
    // v3: башня была 5-м уровнем; v4: 8-м. Теперь она последняя, звёзды и фразы башни переезжают
    if (!p.v) { if (p.stars[4]) p.stars[last] = p.stars[4]; p.stars[4] = 0; p.v = 5; }
    if (p.v === 4) {
      if (p.stars[7]) { p.stars[last] = Math.max(p.stars[last] || 0, p.stars[7]); p.stars[7] = 0; }
      for (const k of Object.keys(p.ph)) { const m = /^p7_(\d+)$/.exec(k); if (m) { delete p.ph[k]; p.ph['p' + last + '_' + m[1]] = 1; } }
      p.v = 5;
    }
    return p;
  }
  function save(t, p) { try { localStorage.setItem('aq_prog_' + t, JSON.stringify(p)); } catch (e) { /* нет хранилища */ } }
  const cache = {};
  const prog = (t) => cache[t] || (cache[t] = load(t));
  function rec(t, id) { const p = prog(t); return p.w[id] || (p.w[id] = { s: 0, c: 0, x: 0 }); }
  function markSeen(t, id) { rec(t, id).s = 1; save(t, prog(t)); }
  function markAnswer(t, id, ok) { const r = rec(t, id); r.s = 1; if (ok) r.c++; else r.x++; save(t, prog(t)); }
  function mastery(t, id) { const r = prog(t).w[id]; if (!r || !r.s) return -1; return Math.max(0, Math.min(3, r.c - Math.floor(r.x / 2))); }
  function seenIds(t) { return Object.keys(prog(t).w).filter((k) => prog(t).w[k].s && W[k] && !['heal', 'life', 'poison', 'exit'].includes(k)); }
  // вопрос по фразе: выбрать верный перевод из трёх фраз
  function makePhraseQuestion(t, ui, pool, avoid) {
    let cand = pool.filter((id) => id !== avoid); if (!cand.length) cand = pool.slice();
    const id = cand[Math.floor(Math.random() * cand.length)];
    const all = []; PHRASES.forEach((l, li) => l.forEach((_, i) => all.push(phraseId(li, i))));
    const others = shuffle(all.filter((x) => x !== id)).slice(0, 2);
    const opts = shuffle([id, ...others]);
    const dir = Math.random() < 0.5 ? 'toTarget' : 'fromTarget';
    return { id, phrase: true, dir, options: opts, prompt: dir === 'toTarget' ? phraseById(id)[ui] : phraseById(id)[t],
      labels: opts.map((o) => (dir === 'toTarget' ? phraseById(o)[t] : phraseById(o)[ui])), answer: opts.indexOf(id) };
  }
  function setStars(t, lvl, n) { const p = prog(t); p.stars[lvl] = Math.max(p.stars[lvl] || 0, n); save(t, p); }
  function stars(t) { return prog(t).stars; }
  // фразы: открытие и список открытых
  function unlockPhrases(t, lvl) { const p = prog(t); let n = 0; PHRASES[lvl].forEach((_, i) => { if (!p.ph[phraseId(lvl, i)]) { p.ph[phraseId(lvl, i)] = 1; n++; } }); save(t, p); return n; }
  function phraseUnlocked(t, lvl, i) { return !!prog(t).ph[phraseId(lvl, i)]; }
  function unlockedPhrases(t) { return Object.keys(prog(t).ph).filter((id) => phraseById(id)); }
  function learnedCount(t) { return seenIds(t).filter((id) => mastery(t, id) >= 2).length; }

  // ── Вопросы ──
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  // pool — список id, откуда берётся ответ; слабые слова выпадают чаще
  function makeQuestion(t, ui, pool, avoid) {
    let cand = pool.filter((id) => id !== avoid);
    if (!cand.length) cand = pool.slice();
    const weight = (id) => 4 - Math.max(0, mastery(t, id));
    let sum = cand.reduce((s, id) => s + weight(id), 0), r = Math.random() * sum, id = cand[0];
    for (const c of cand) { r -= weight(c); if (r <= 0) { id = c; break; } }
    const lvl = LEVEL_WORDS.findIndex((l) => l.includes(id));
    const others = shuffle((lvl >= 0 ? LEVEL_WORDS[lvl] : Object.keys(W)).filter((x) => x !== id)).slice(0, 2);
    const opts = shuffle([id, ...others]);
    const dir = Math.random() < 0.5 ? 'toTarget' : 'fromTarget';
    return {
      id, dir, options: opts,
      prompt: dir === 'toTarget' ? W[id][ui] : W[id][t],
      labels: opts.map((o) => (dir === 'toTarget' ? W[o][t] : W[o][ui])),
      answer: opts.indexOf(id)
    };
  }

  // ── Озвучка: Android TextToSpeech через мост, в браузере — Web Speech API ──
  const LOCALE = { en: 'en-US', kk: 'kk-KZ', pl: 'pl-PL', ru: 'ru-RU' };
  function speak(text, lang) {
    const clean = String(text).toLowerCase();
    try {
      if (window.AndroidTTS && window.AndroidTTS.speak) return !!window.AndroidTTS.speak(clean, lang);
      if (window.speechSynthesis && window.SpeechSynthesisUtterance) {
        const u = new SpeechSynthesisUtterance(clean);
        u.lang = LOCALE[lang] || lang; u.rate = 0.85;
        const v = speechSynthesis.getVoices().find((x) => x.lang && x.lang.toLowerCase().replace('_', '-').startsWith(lang));
        if (v) u.voice = v;
        speechSynthesis.cancel(); speechSynthesis.speak(u);
        return !!v || speechSynthesis.getVoices().length === 0;
      }
    } catch (e) { /* озвучка не критична */ }
    return false;
  }

  return { W, LEVEL_WORDS, TOPICS, PHRASES, phraseId, phraseById, unlockPhrases, phraseUnlocked, unlockedPhrases, makePhraseQuestion, TARGETS, NAMES, NATIVE, markSeen, markAnswer, mastery, seenIds, setStars, stars, learnedCount, makeQuestion, speak };
})();
