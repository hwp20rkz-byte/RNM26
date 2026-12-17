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
    // 12. Пещеры и кристаллы
    cave: { ru: 'пещера', en: 'cave', kk: 'үңгір', pl: 'jaskinia' },
    crystal: { ru: 'кристалл', en: 'crystal', kk: 'кристалл', pl: 'kryształ' },
    dark: { ru: 'тёмный', en: 'dark', kk: 'қараңғы', pl: 'ciemny' },
    shine: { ru: 'сиять', en: 'to shine', kk: 'жарқырау', pl: 'świecić' },
    deep: { ru: 'глубокий', en: 'deep', kk: 'терең', pl: 'głęboki' },
    purple: { ru: 'фиолетовый', en: 'purple', kk: 'күлгін', pl: 'fioletowy' },
    diamond: { ru: 'алмаз', en: 'diamond', kk: 'алмас', pl: 'diament' },
    echo: { ru: 'эхо', en: 'echo', kk: 'жаңғырық', pl: 'echo' },
    // 13. Ночь и размеры
    bat: { ru: 'летучая мышь', en: 'bat', kk: 'жарқанат', pl: 'nietoperz' },
    wing: { ru: 'крыло', en: 'wing', kk: 'қанат', pl: 'skrzydło' },
    night: { ru: 'ночь', en: 'night', kk: 'түн', pl: 'noc' },
    fly: { ru: 'летать', en: 'to fly', kk: 'ұшу', pl: 'latać' },
    quiet: { ru: 'тихо', en: 'quiet', kk: 'тыныш', pl: 'cicho' },
    ear: { ru: 'ухо', en: 'ear', kk: 'құлақ', pl: 'ucho' },
    small: { ru: 'маленький', en: 'small', kk: 'кішкентай', pl: 'mały' },
    big: { ru: 'большой', en: 'big', kk: 'үлкен', pl: 'duży' },
    // 14. Озеро и цвета
    lake: { ru: 'озеро', en: 'lake', kk: 'көл', pl: 'jezioro' },
    lantern: { ru: 'фонарь', en: 'lantern', kk: 'шам', pl: 'latarnia' },
    drop: { ru: 'капля', en: 'drop', kk: 'тамшы', pl: 'kropla' },
    shore: { ru: 'берег', en: 'shore', kk: 'жаға', pl: 'brzeg' },
    fog: { ru: 'туман', en: 'fog', kk: 'тұман', pl: 'mgła' },
    silver: { ru: 'серебро', en: 'silver', kk: 'күміс', pl: 'srebro' },
    white: { ru: 'белый', en: 'white', kk: 'ақ', pl: 'biały' },
    black: { ru: 'чёрный', en: 'black', kk: 'қара', pl: 'czarny' },
    // 15. Смелость и защита
    heart: { ru: 'сердце', en: 'heart', kk: 'жүрек', pl: 'serce' },
    strong: { ru: 'сильный', en: 'strong', kk: 'күшті', pl: 'silny' },
    brave: { ru: 'смелый', en: 'brave', kk: 'батыл', pl: 'odważny' },
    sword: { ru: 'меч', en: 'sword', kk: 'қылыш', pl: 'miecz' },
    shield: { ru: 'щит', en: 'shield', kk: 'қалқан', pl: 'tarcza' },
    fight: { ru: 'сражаться', en: 'to fight', kk: 'шайқасу', pl: 'walczyć' },
    help: { ru: 'помогать', en: 'to help', kk: 'көмектесу', pl: 'pomagać' },
    guard: { ru: 'стражник', en: 'guard', kk: 'күзетші', pl: 'strażnik' },
    // 16. Степь и кони
    steppe: { ru: 'степь', en: 'steppe', kk: 'дала', pl: 'step' },
    grass: { ru: 'трава', en: 'grass', kk: 'шөп', pl: 'trawa' },
    foal: { ru: 'жеребёнок', en: 'foal', kk: 'құлын', pl: 'źrebię' },
    saddle: { ru: 'седло', en: 'saddle', kk: 'ер', pl: 'siodło' },
    fast: { ru: 'быстрый', en: 'fast', kk: 'жылдам', pl: 'szybki' },
    slow: { ru: 'медленный', en: 'slow', kk: 'баяу', pl: 'powolny' },
    ride: { ru: 'ехать верхом', en: 'to ride', kk: 'ат міну', pl: 'jeździć konno' },
    far: { ru: 'далеко', en: 'far', kk: 'алыс', pl: 'daleko' },
    // 17. Семья и юрта
    yurt: { ru: 'юрта', en: 'yurt', kk: 'киіз үй', pl: 'jurta' },
    guest: { ru: 'гость', en: 'guest', kk: 'қонақ', pl: 'gość' },
    family: { ru: 'семья', en: 'family', kk: 'отбасы', pl: 'rodzina' },
    grandmother: { ru: 'бабушка', en: 'grandmother', kk: 'әже', pl: 'babcia' },
    grandfather: { ru: 'дедушка', en: 'grandfather', kk: 'ата', pl: 'dziadek' },
    child: { ru: 'ребёнок', en: 'child', kk: 'бала', pl: 'dziecko' },
    sleep: { ru: 'спать', en: 'to sleep', kk: 'ұйықтау', pl: 'spać' },
    eat: { ru: 'есть', en: 'to eat', kk: 'жеу', pl: 'jeść' },
    // 18. Горы и стороны света
    high: { ru: 'высокий', en: 'high', kk: 'биік', pl: 'wysoki' },
    rock: { ru: 'скала', en: 'rock', kk: 'жартас', pl: 'skała' },
    path: { ru: 'тропа', en: 'path', kk: 'соқпақ', pl: 'ścieżka' },
    climb: { ru: 'карабкаться', en: 'to climb', kk: 'өрмелеу', pl: 'wspinać się' },
    eagle: { ru: 'орёл', en: 'eagle', kk: 'бүркіт', pl: 'orzeł' },
    peak: { ru: 'вершина', en: 'peak', kk: 'шың', pl: 'szczyt' },
    north: { ru: 'север', en: 'north', kk: 'солтүстік', pl: 'północ' },
    south: { ru: 'юг', en: 'south', kk: 'оңтүстік', pl: 'południe' },
    // 19. Герои и история
    hero: { ru: 'герой', en: 'hero', kk: 'батыр', pl: 'bohater' },
    history: { ru: 'история', en: 'history', kk: 'тарих', pl: 'historia' },
    old: { ru: 'старый', en: 'old', kk: 'ескі', pl: 'stary' },
    new: { ru: 'новый', en: 'new', kk: 'жаңа', pl: 'nowy' },
    remember: { ru: 'помнить', en: 'to remember', kk: 'есте сақтау', pl: 'pamiętać' },
    word: { ru: 'слово', en: 'word', kk: 'сөз', pl: 'słowo' },
    name: { ru: 'имя', en: 'name', kk: 'есім', pl: 'imię' },
    people: { ru: 'люди', en: 'people', kk: 'адамдар', pl: 'ludzie' },
    // 20. Облака и время суток
    sheep: { ru: 'овца', en: 'sheep', kk: 'қой', pl: 'owca' },
    soft: { ru: 'мягкий', en: 'soft', kk: 'жұмсақ', pl: 'miękki' },
    morning: { ru: 'утро', en: 'morning', kk: 'таң', pl: 'rano' },
    evening: { ru: 'вечер', en: 'evening', kk: 'кеш', pl: 'wieczór' },
    shepherd: { ru: 'пастух', en: 'shepherd', kk: 'шопан', pl: 'pasterz' },
    dream: { ru: 'мечта', en: 'dream', kk: 'арман', pl: 'marzenie' },
    air: { ru: 'воздух', en: 'air', kk: 'ауа', pl: 'powietrze' },
    feather: { ru: 'перо', en: 'feather', kk: 'қауырсын', pl: 'pióro' },
    // 21. Движение
    up: { ru: 'вверх', en: 'up', kk: 'жоғары', pl: 'w górę' },
    down: { ru: 'вниз', en: 'down', kk: 'төмен', pl: 'w dół' },
    fall: { ru: 'падать', en: 'to fall', kk: 'құлау', pl: 'spadać' },
    wait: { ru: 'ждать', en: 'to wait', kk: 'күту', pl: 'czekać' },
    look: { ru: 'смотреть', en: 'to look', kk: 'қарау', pl: 'patrzeć' },
    careful: { ru: 'осторожный', en: 'careful', kk: 'абайлы', pl: 'ostrożny' },
    open: { ru: 'открывать', en: 'to open', kk: 'ашу', pl: 'otwierać' },
    close: { ru: 'закрывать', en: 'to close', kk: 'жабу', pl: 'zamykać' },
    // 22. Цвета радуги
    rainbow: { ru: 'радуга', en: 'rainbow', kk: 'кемпірқосақ', pl: 'tęcza' },
    colour: { ru: 'цвет', en: 'colour', kk: 'түс', pl: 'kolor' },
    yellow: { ru: 'жёлтый', en: 'yellow', kk: 'сары', pl: 'żółty' },
    orange: { ru: 'оранжевый', en: 'orange', kk: 'қызғылт сары', pl: 'pomarańczowy' },
    pink: { ru: 'розовый', en: 'pink', kk: 'қызғылт', pl: 'różowy' },
    brown: { ru: 'коричневый', en: 'brown', kk: 'қоңыр', pl: 'brązowy' },
    grey: { ru: 'серый', en: 'grey', kk: 'сұр', pl: 'szary' },
    beautiful: { ru: 'красивый', en: 'beautiful', kk: 'әдемі', pl: 'piękny' },
    // 23. Гроза и крепость
    thunder: { ru: 'гром', en: 'thunder', kk: 'күн күркіреуі', pl: 'grzmot' },
    lightning: { ru: 'молния', en: 'lightning', kk: 'найзағай', pl: 'błyskawica' },
    storm: { ru: 'буря', en: 'storm', kk: 'дауыл', pl: 'burza' },
    tower: { ru: 'башня', en: 'tower', kk: 'мұнара', pl: 'wieża' },
    wall: { ru: 'стена', en: 'wall', kk: 'қабырға', pl: 'ściana' },
    window: { ru: 'окно', en: 'window', kk: 'терезе', pl: 'okno' },
    fear: { ru: 'страх', en: 'fear', kk: 'қорқыныш', pl: 'strach' },
    win: { ru: 'побеждать', en: 'to win', kk: 'жеңу', pl: 'wygrywać' },
    // 24. Покупки
    market: { ru: 'рынок', en: 'market', kk: 'базар', pl: 'targ' },
    buy: { ru: 'покупать', en: 'to buy', kk: 'сатып алу', pl: 'kupować' },
    sell: { ru: 'продавать', en: 'to sell', kk: 'сату', pl: 'sprzedawać' },
    money: { ru: 'деньги', en: 'money', kk: 'ақша', pl: 'pieniądze' },
    price: { ru: 'цена', en: 'price', kk: 'баға', pl: 'cena' },
    cheap: { ru: 'дешёвый', en: 'cheap', kk: 'арзан', pl: 'tani' },
    expensive: { ru: 'дорогой', en: 'expensive', kk: 'қымбат', pl: 'drogi' },
    shop: { ru: 'магазин', en: 'shop', kk: 'дүкен', pl: 'sklep' },
    // 25. Путешествие
    caravan: { ru: 'караван', en: 'caravan', kk: 'керуен', pl: 'karawana' },
    journey: { ru: 'путешествие', en: 'journey', kk: 'саяхат', pl: 'podróż' },
    desert: { ru: 'пустыня', en: 'desert', kk: 'шөл', pl: 'pustynia' },
    well: { ru: 'колодец', en: 'well', kk: 'құдық', pl: 'studnia' },
    bag: { ru: 'сумка', en: 'bag', kk: 'сөмке', pl: 'torba' },
    rest: { ru: 'отдыхать', en: 'to rest', kk: 'демалу', pl: 'odpoczywać' },
    east: { ru: 'восток', en: 'east', kk: 'шығыс', pl: 'wschód' },
    west: { ru: 'запад', en: 'west', kk: 'батыс', pl: 'zachód' },
    // 26. Вкусы и пряности
    spice: { ru: 'пряность', en: 'spice', kk: 'дәмдеуіш', pl: 'przyprawa' },
    pepper: { ru: 'перец', en: 'pepper', kk: 'бұрыш', pl: 'pieprz' },
    sugar: { ru: 'сахар', en: 'sugar', kk: 'қант', pl: 'cukier' },
    sweet: { ru: 'сладкий', en: 'sweet', kk: 'тәтті', pl: 'słodki' },
    sour: { ru: 'кислый', en: 'sour', kk: 'қышқыл', pl: 'kwaśny' },
    spicy: { ru: 'острый', en: 'spicy', kk: 'ащы', pl: 'ostry' },
    smell: { ru: 'запах', en: 'smell', kk: 'иіс', pl: 'zapach' },
    rice: { ru: 'рис', en: 'rice', kk: 'күріш', pl: 'ryż' },
    // 27. Сокровища
    coin: { ru: 'монета', en: 'coin', kk: 'тиын', pl: 'moneta' },
    ring: { ru: 'кольцо', en: 'ring', kk: 'жүзік', pl: 'pierścień' },
    crown: { ru: 'корона', en: 'crown', kk: 'тәж', pl: 'korona' },
    rich: { ru: 'богатый', en: 'rich', kk: 'бай', pl: 'bogaty' },
    poor: { ru: 'бедный', en: 'poor', kk: 'кедей', pl: 'biedny' },
    box: { ru: 'ящик', en: 'box', kk: 'қорап', pl: 'pudełko' },
    secret: { ru: 'тайна', en: 'secret', kk: 'құпия', pl: 'tajemnica' },
    count: { ru: 'считать', en: 'to count', kk: 'санау', pl: 'liczyć' },
    // 28. Ночь и тени
    shadow: { ru: 'тень', en: 'shadow', kk: 'көлеңке', pl: 'cień' },
    candle: { ru: 'свеча', en: 'candle', kk: 'шырақ', pl: 'świeca' },
    gate: { ru: 'ворота', en: 'gate', kk: 'қақпа', pl: 'brama' },
    owl: { ru: 'сова', en: 'owl', kk: 'үкі', pl: 'sowa' },
    wolf: { ru: 'волк', en: 'wolf', kk: 'қасқыр', pl: 'wilk' },
    scary: { ru: 'страшный', en: 'scary', kk: 'қорқынышты', pl: 'straszny' },
    step: { ru: 'шаг', en: 'step', kk: 'қадам', pl: 'krok' },
    hand: { ru: 'рука', en: 'hand', kk: 'қол', pl: 'ręka' },
    // 29. Чувства и голос
    ghost: { ru: 'призрак', en: 'ghost', kk: 'елес', pl: 'duch' },
    hall: { ru: 'зал', en: 'hall', kk: 'зал', pl: 'sala' },
    clock: { ru: 'часы', en: 'clock', kk: 'сағат', pl: 'zegar' },
    listen: { ru: 'слушать', en: 'to listen', kk: 'тыңдау', pl: 'słuchać' },
    speak: { ru: 'говорить', en: 'to speak', kk: 'сөйлеу', pl: 'mówić' },
    sad: { ru: 'грустный', en: 'sad', kk: 'мұңды', pl: 'smutny' },
    happy: { ru: 'радостный', en: 'happy', kk: 'қуанышты', pl: 'szczęśliwy' },
    voice: { ru: 'голос', en: 'voice', kk: 'дауыс', pl: 'głos' },
    // 30. Мысли и знание
    mirror: { ru: 'зеркало', en: 'mirror', kk: 'айна', pl: 'lustro' },
    maze: { ru: 'лабиринт', en: 'maze', kk: 'лабиринт', pl: 'labirynt' },
    find: { ru: 'находить', en: 'to find', kk: 'табу', pl: 'znaleźć' },
    think: { ru: 'думать', en: 'to think', kk: 'ойлау', pl: 'myśleć' },
    know: { ru: 'знать', en: 'to know', kk: 'білу', pl: 'wiedzieć' },
    truth: { ru: 'правда', en: 'truth', kk: 'шындық', pl: 'prawda' },
    face: { ru: 'лицо', en: 'face', kk: 'бет', pl: 'twarz' },
    eye: { ru: 'глаз', en: 'eye', kk: 'көз', pl: 'oko' },
    // 31. Дворец и мир
    throne: { ru: 'трон', en: 'throne', kk: 'тақ', pl: 'tron' },
    queen: { ru: 'царица', en: 'queen', kk: 'патшайым', pl: 'królowa' },
    prince: { ru: 'царевич', en: 'prince', kk: 'ханзада', pl: 'książę' },
    princess: { ru: 'царевна', en: 'princess', kk: 'ханшайым', pl: 'księżniczka' },
    magic: { ru: 'волшебство', en: 'magic', kk: 'сиқыр', pl: 'magia' },
    free: { ru: 'свободный', en: 'free', kk: 'еркін', pl: 'wolny' },
    peace: { ru: 'мир', en: 'peace', kk: 'бейбітшілік', pl: 'pokój' },
    together: { ru: 'вместе', en: 'together', kk: 'бірге', pl: 'razem' },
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
    ['cave', 'crystal', 'dark', 'shine', 'deep', 'purple', 'diamond', 'echo'],
    ['bat', 'wing', 'night', 'fly', 'quiet', 'ear', 'small', 'big'],
    ['lake', 'lantern', 'drop', 'shore', 'fog', 'silver', 'white', 'black'],
    ['heart', 'strong', 'brave', 'sword', 'shield', 'fight', 'help', 'guard'],
    ['steppe', 'grass', 'foal', 'saddle', 'fast', 'slow', 'ride', 'far'],
    ['yurt', 'guest', 'family', 'grandmother', 'grandfather', 'child', 'sleep', 'eat'],
    ['high', 'rock', 'path', 'climb', 'eagle', 'peak', 'north', 'south'],
    ['hero', 'history', 'old', 'new', 'remember', 'word', 'name', 'people'],
    ['sheep', 'soft', 'morning', 'evening', 'shepherd', 'dream', 'air', 'feather'],
    ['up', 'down', 'fall', 'wait', 'look', 'careful', 'open', 'close'],
    ['rainbow', 'colour', 'yellow', 'orange', 'pink', 'brown', 'grey', 'beautiful'],
    ['thunder', 'lightning', 'storm', 'tower', 'wall', 'window', 'fear', 'win'],
    ['market', 'buy', 'sell', 'money', 'price', 'cheap', 'expensive', 'shop'],
    ['caravan', 'journey', 'desert', 'well', 'bag', 'rest', 'east', 'west'],
    ['spice', 'pepper', 'sugar', 'sweet', 'sour', 'spicy', 'smell', 'rice'],
    ['coin', 'ring', 'crown', 'rich', 'poor', 'box', 'secret', 'count'],
    ['shadow', 'candle', 'gate', 'owl', 'wolf', 'scary', 'step', 'hand'],
    ['ghost', 'hall', 'clock', 'listen', 'speak', 'sad', 'happy', 'voice'],
    ['mirror', 'maze', 'find', 'think', 'know', 'truth', 'face', 'eye'],
    ['throne', 'queen', 'prince', 'princess', 'magic', 'free', 'peace', 'together'],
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
    { ru: 'Пещеры и кристаллы', en: 'Caves and crystals', kk: 'Үңгірлер мен кристалдар' },
    { ru: 'Ночь и размеры', en: 'Night and sizes', kk: 'Түн мен өлшемдер' },
    { ru: 'Озеро и цвета', en: 'The lake and colours', kk: 'Көл мен түстер' },
    { ru: 'Смелость и защита', en: 'Courage and defence', kk: 'Ерлік пен қорғаныс' },
    { ru: 'Степь и кони', en: 'Steppe and horses', kk: 'Дала мен аттар' },
    { ru: 'Семья и юрта', en: 'Family and the yurt', kk: 'Отбасы мен киіз үй' },
    { ru: 'Горы и стороны света', en: 'Mountains and directions', kk: 'Таулар мен бағыттар' },
    { ru: 'Герои и история', en: 'Heroes and history', kk: 'Батырлар мен тарих' },
    { ru: 'Облака и время суток', en: 'Clouds and times of day', kk: 'Бұлттар мен тәулік' },
    { ru: 'Движение', en: 'Movement', kk: 'Қозғалыс' },
    { ru: 'Цвета радуги', en: 'Rainbow colours', kk: 'Кемпірқосақ түстері' },
    { ru: 'Гроза и крепость', en: 'Storms and fortresses', kk: 'Найзағай мен қамал' },
    { ru: 'Покупки', en: 'Shopping', kk: 'Сауда' },
    { ru: 'Путешествие', en: 'Travel', kk: 'Саяхат' },
    { ru: 'Вкусы и пряности', en: 'Tastes and spices', kk: 'Дәм мен дәмдеуіштер' },
    { ru: 'Сокровища', en: 'Treasures', kk: 'Қазына' },
    { ru: 'Ночь и тени', en: 'Night and shadows', kk: 'Түн мен көлеңкелер' },
    { ru: 'Чувства и голос', en: 'Feelings and voice', kk: 'Сезім мен дауыс' },
    { ru: 'Мысли и знание', en: 'Thinking and knowing', kk: 'Ой мен білім' },
    { ru: 'Дворец и мир', en: 'The palace and peace', kk: 'Сарай мен бейбітшілік' },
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
    [PH('В пещере темно.', 'It is dark in the cave.', 'Үңгірде қараңғы.', 'W jaskini jest ciemno.'), PH('Кристалл сияет.', 'The crystal shines.', 'Кристалл жарқырайды.', 'Kryształ świeci.'), PH('Слышишь эхо?', 'Do you hear the echo?', 'Жаңғырықты естисің бе?', 'Słyszysz echo?'), PH('Это настоящий алмаз!', 'This is a real diamond!', 'Бұл нағыз алмас!', 'To prawdziwy diament!')],
    [PH('Летучие мыши спят днём.', 'Bats sleep in the daytime.', 'Жарқанаттар күндіз ұйықтайды.', 'Nietoperze śpią w dzień.'), PH('Тише, пожалуйста!', 'Quiet, please!', 'Тыныш, өтінемін!', 'Cicho, proszę!'), PH('У птицы два крыла.', 'A bird has two wings.', 'Құстың екі қанаты бар.', 'Ptak ma dwa skrzydła.'), PH('Я не боюсь темноты.', 'I am not afraid of the dark.', 'Мен қараңғыдан қорықпаймын.', 'Nie boję się ciemności.')],
    [PH('Озеро очень глубокое.', 'The lake is very deep.', 'Көл өте терең.', 'Jezioro jest bardzo głębokie.'), PH('Зажги фонарь!', 'Light the lantern!', 'Шамды жақ!', 'Zapal latarnię!'), PH('Над водой туман.', 'There is fog over the water.', 'Су үстінде тұман.', 'Nad wodą jest mgła.'), PH('Подожди меня на берегу.', 'Wait for me on the shore.', 'Мені жағада күт.', 'Czekaj na mnie na brzegu.')],
    [PH('Будь смелым!', 'Be brave!', 'Батыл бол!', 'Bądź odważny!'), PH('Помоги мне, пожалуйста.', 'Help me, please.', 'Маған көмектесші, өтінемін.', 'Pomóż mi, proszę.'), PH('Возьми меч и щит.', 'Take the sword and the shield.', 'Қылыш пен қалқанды ал.', 'Weź miecz i tarczę.'), PH('У тебя доброе сердце.', 'You have a kind heart.', 'Сенің жүрегің мейірімді.', 'Masz dobre serce.')],
    [PH('Степь большая и красивая.', 'The steppe is big and beautiful.', 'Дала кең әрі әдемі.', 'Step jest duży i piękny.'), PH('Я еду верхом на коне.', 'I am riding a horse.', 'Мен ат мініп келемін.', 'Jadę konno.'), PH('Жеребёнок бежит быстро.', 'The foal runs fast.', 'Құлын жылдам жүгіреді.', 'Źrebię biegnie szybko.'), PH('Не бойся, я друг.', 'Don\'t be afraid, I am a friend.', 'Қорықпа, мен доспын.', 'Nie bój się, jestem przyjacielem.')],
    [PH('Добро пожаловать в нашу юрту!', 'Welcome to our yurt!', 'Біздің киіз үйге қош келдіңіз!', 'Witamy w naszej jurcie!'), PH('Это моя семья.', 'This is my family.', 'Бұл менің отбасым.', 'To jest moja rodzina.'), PH('Бабушка печёт хлеб.', 'Grandmother is baking bread.', 'Әжем нан пісіріп жатыр.', 'Babcia piecze chleb.'), PH('Дети спят.', 'The children are sleeping.', 'Балалар ұйықтап жатыр.', 'Dzieci śpią.')],
    [PH('Тропа ведёт на вершину.', 'The path leads to the peak.', 'Соқпақ шыңға апарады.', 'Ścieżka prowadzi na szczyt.'), PH('Орёл летает высоко.', 'The eagle flies high.', 'Бүркіт биік ұшады.', 'Orzeł lata wysoko.'), PH('Держись крепче!', 'Hold on tight!', 'Мықтап ұста!', 'Trzymaj się mocno!'), PH('Север там.', 'The north is that way.', 'Солтүстік ана жақта.', 'Północ jest tam.')],
    [PH('Это древний курган.', 'This is an ancient kurgan.', 'Бұл ежелгі қорған.', 'To jest starożytny kurhan.'), PH('Мы помним наших героев.', 'We remember our heroes.', 'Біз батырларымызды есте сақтаймыз.', 'Pamiętamy naszych bohaterów.'), PH('Расскажи мне историю.', 'Tell me a story.', 'Маған әңгіме айтып берші.', 'Opowiedz mi historię.'), PH('Слово — серебро, молчание — золото.', 'Speech is silver, silence is golden.', 'Сөз — күміс, үндемеу — алтын.', 'Mowa jest srebrem, a milczenie złotem.')],
    [PH('Доброе утро!', 'Good morning!', 'Қайырлы таң!', 'Dzień dobry!'), PH('Добрый вечер!', 'Good evening!', 'Қайырлы кеш!', 'Dobry wieczór!'), PH('Облака мягкие, как вата.', 'The clouds are soft like cotton.', 'Бұлттар мақтадай жұмсақ.', 'Chmury są miękkie jak wata.'), PH('Моя мечта — летать.', 'My dream is to fly.', 'Менің арманым — ұшу.', 'Moim marzeniem jest latać.')],
    [PH('Смотри вверх!', 'Look up!', 'Жоғары қара!', 'Patrz w górę!'), PH('Подожди ветер.', 'Wait for the wind.', 'Желді күт.', 'Poczekaj na wiatr.'), PH('Осторожно, не упади!', 'Careful, don\'t fall!', 'Абайла, құлап қалма!', 'Ostrożnie, nie spadnij!'), PH('Открой глаза.', 'Open your eyes.', 'Көзіңді аш.', 'Otwórz oczy.')],
    [PH('Какого цвета радуга?', 'What colour is the rainbow?', 'Кемпірқосақ қандай түсті?', 'Jakiego koloru jest tęcza?'), PH('В радуге семь цветов.', 'A rainbow has seven colours.', 'Кемпірқосақта жеті түс бар.', 'Tęcza ma siedem kolorów.'), PH('Мой любимый цвет — жёлтый.', 'My favourite colour is yellow.', 'Менің сүйікті түсім — сары.', 'Mój ulubiony kolor to żółty.'), PH('Как красиво!', 'How beautiful!', 'Қандай әдемі!', 'Jak pięknie!')],
    [PH('Гремит гром.', 'Thunder is rumbling.', 'Күн күркіреп тұр.', 'Grzmi.'), PH('Закрой окно, идёт буря.', 'Close the window, a storm is coming.', 'Терезені жап, дауыл келе жатыр.', 'Zamknij okno, nadchodzi burza.'), PH('Я не боюсь.', 'I am not afraid.', 'Мен қорықпаймын.', 'Nie boję się.'), PH('Мы победим!', 'We will win!', 'Біз жеңеміз!', 'Wygramy!')],
    [PH('Сколько стоит этот ковёр?', 'How much is this carpet?', 'Бұл кілем қанша тұрады?', 'Ile kosztuje ten dywan?'), PH('Это слишком дорого.', 'It is too expensive.', 'Бұл тым қымбат.', 'To jest za drogie.'), PH('Я хочу купить подарок.', 'I want to buy a gift.', 'Мен сыйлық сатып алғым келеді.', 'Chcę kupić prezent.'), PH('Можно дешевле?', 'Can it be cheaper?', 'Арзанырақ бола ма?', 'Może być taniej?')],
    [PH('Караван идёт на восток.', 'The caravan goes east.', 'Керуен шығысқа қарай жүріп барады.', 'Karawana idzie na wschód.'), PH('Где колодец?', 'Where is the well?', 'Құдық қайда?', 'Gdzie jest studnia?'), PH('Давай отдохнём.', 'Let\'s have a rest.', 'Демалайық.', 'Odpocznijmy.'), PH('Счастливого пути!', 'Have a good journey!', 'Жолың болсын!', 'Szczęśliwej podróży!')],
    [PH('Как вкусно пахнет!', 'It smells so good!', 'Қандай жақсы иіс!', 'Jak ładnie pachnie!'), PH('Чай с сахаром, пожалуйста.', 'Tea with sugar, please.', 'Қантты шай, өтінемін.', 'Herbatę z cukrem, proszę.'), PH('Этот перец очень острый.', 'This pepper is very hot.', 'Бұл бұрыш өте ащы.', 'Ten pieprz jest bardzo ostry.'), PH('Я люблю плов.', 'I love pilaf.', 'Мен палауды жақсы көремін.', 'Kocham pilaw.')],
    [PH('Сокровище хана спрятано здесь.', 'The khan\'s treasure is hidden here.', 'Ханның қазынасы осында жасырылған.', 'Skarb chana jest ukryty tutaj.'), PH('Посчитай монеты.', 'Count the coins.', 'Тиындарды сана.', 'Policz monety.'), PH('Это секрет.', 'It is a secret.', 'Бұл құпия.', 'To tajemnica.'), PH('Дружба дороже золота.', 'Friendship is worth more than gold.', 'Достық алтыннан қымбат.', 'Przyjaźń jest cenniejsza niż złoto.')],
    [PH('Не бойся тени.', 'Don\'t be afraid of the shadow.', 'Көлеңкеден қорықпа.', 'Nie bój się cienia.'), PH('Зажги свечу.', 'Light the candle.', 'Шырақты жақ.', 'Zapal świecę.'), PH('Дай мне руку.', 'Give me your hand.', 'Маған қолыңды бер.', 'Daj mi rękę.'), PH('Ворота открыты.', 'The gate is open.', 'Қақпа ашық.', 'Brama jest otwarta.')],
    [PH('Кто здесь?', 'Who\'s there?', 'Мұнда кім бар?', 'Kto tu jest?'), PH('Послушай меня.', 'Listen to me.', 'Мені тыңда.', 'Posłuchaj mnie.'), PH('Почему ты грустишь?', 'Why are you sad?', 'Неге мұңайып тұрсың?', 'Dlaczego jesteś smutny?'), PH('Я очень рад!', 'I am very happy!', 'Мен өте қуаныштымын!', 'Jestem bardzo szczęśliwy!')],
    [PH('Я знаю дорогу.', 'I know the way.', 'Мен жолды білемін.', 'Znam drogę.'), PH('Подумай хорошо.', 'Think carefully.', 'Жақсылап ойлан.', 'Pomyśl dobrze.'), PH('Посмотри в зеркало.', 'Look in the mirror.', 'Айнаға қара.', 'Spójrz w lustro.'), PH('Правда всегда побеждает.', 'The truth always wins.', 'Шындық әрқашан жеңеді.', 'Prawda zawsze zwycięża.')],
    [PH('Мир и дружба!', 'Peace and friendship!', 'Бейбітшілік пен достық!', 'Pokój i przyjaźń!'), PH('Вместе мы сильнее.', 'Together we are stronger.', 'Бірге біз күштіміз.', 'Razem jesteśmy silniejsi.'), PH('Ты свободен!', 'You are free!', 'Сен еркінсің!', 'Jesteś wolny!'), PH('Царевна спасена!', 'The princess is saved!', 'Ханшайым құтқарылды!', 'Księżniczka jest uratowana!')],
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
    let p; try { p = JSON.parse(localStorage.getItem('aq_prog_' + t)) || { w: {}, stars: [], v: 6 }; } catch (e) { p = { w: {}, stars: [], v: 6 }; }
    if (!p.ph) p.ph = {};
    const last = LEVEL_WORDS.length - 1;
    // v3: башня была 5-м уровнем; v4: 8-м. Теперь она последняя, звёзды и фразы башни переезжают
    if (!p.v) { if (p.stars[4]) p.stars[last] = p.stars[4]; p.stars[4] = 0; p.v = 5; }
    if (p.v === 4) {
      if (p.stars[7]) { p.stars[last] = Math.max(p.stars[last] || 0, p.stars[7]); p.stars[7] = 0; }
      for (const k of Object.keys(p.ph)) { const m = /^p7_(\d+)$/.exec(k); if (m) { delete p.ph[k]; p.ph['p' + last + '_' + m[1]] = 1; } }
      p.v = 5;
    }
    // v5: башня была 12-м уровнем (индекс 11); в v6 перед ней вставлены 20 уровней
    if (p.v === 5) {
      if (p.stars[11] && last !== 11) { p.stars[last] = Math.max(p.stars[last] || 0, p.stars[11]); p.stars[11] = 0; }
      for (const k of Object.keys(p.ph)) { const m = /^p11_(\d+)$/.exec(k); if (m && last !== 11) { delete p.ph[k]; p.ph['p' + last + '_' + m[1]] = 1; } }
      p.v = 6;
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
