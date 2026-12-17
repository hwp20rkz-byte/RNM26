'use strict';
// Тексты игры на трёх языках: русский (ru), английский (en), казахский (kk).
window.AQ_I18N = {
  ru: {
    learning: 'Изучаю',
    chooseTarget: 'Какой язык будем изучать?',
    change: 'сменить',
    dictionary: 'Словарь',
    training: 'Тренировка',
    timerOn: 'Таймер 45 мин: вкл',
    timerOff: 'Таймер 45 мин: выкл',
    newWord: 'Новое слово!',
    listen: 'Слушать',
    next: 'Дальше',
    runeTitle: 'Рунные ворота',
    spellTitle: 'Заклинание Қарахана!',
    reviewTitle: 'Экзамен толмача',
    trainTitle: 'Тренировка',
    askToTarget: (l) => `Как сказать по-${l}:`,
    askFromTarget: 'Что означает:',
    correct: 'Верно!',
    wrong: 'Неверно. Правильно:',
    reviewResult: (c, n) => `Правильных ответов: ${c} из ${n}`,
    score: (c, n) => `Счёт: ${c} из ${n}`,
    needMoreWords: 'Соберите в игре хотя бы 3 слова',
    bossStunned: 'Қарахан оглушён — бей!',
    bossHealed: 'Қарахан восстановил силы',
    words: 'Слова',
    noVoice: 'Голос для этого языка не установлен на устройстве',
    learnedWords: (n) => `Выучено слов: ${n} из 64`,
    starsTotal: (n) => `Звёзды: ${n} из 15`,
    locked: '? ? ?',
    tapToHear: 'Нажмите на слово, чтобы послушать',
    langAdverb: { en: 'английски', kk: 'казахски', pl: 'польски' },
    langName: 'Русский',
    title: 'ЗОЛОТАЯ КРЕПОСТЬ',
    subtitle: 'Алтын Қамал',
    newGame: 'Новая игра',
    cont: 'Продолжить',
    language: 'Язык',
    controls: 'Управление',
    story: 'Сюжет',
    soundOn: 'Звук: вкл',
    soundOff: 'Звук: выкл',
    back: 'Назад',
    tapToStart: 'Коснитесь экрана или нажмите Enter',
    storyText: [
      'Отырар — город Шёлкового пути, где купцы говорили на многих языках.',
      'Колдун Қарахан наложил на него Проклятие безмолвия:',
      'украл слова и спрятал их свитками в Золотой крепости.',
      '',
      'Ерлан — ученик толмача. Собирай свитки со словами,',
      'открывай рунные ворота правильными ответами',
      'и ударь в Небесный колокол — его звон вернёт городу речь.',
      'Читай надписи на зельях: одно лечит, другое — яд!'
    ],
    controlsText: [
      'СЕНСОР:  ◀ ▶ — бег,  ▲ — прыжок вверх / подтянуться / дверь,',
      '▼ — присесть, взять предмет, выпить зелье, спуститься с уступа,',
      'ПРЫЖОК — прыжок вперёд,  МЕЧ — удар / хвататься за уступ,',
      'ШАГ — осторожная ходьба (шипы не сработают).',
      'В бою: ◀ ▶ — шаг, МЕЧ — удар, ▲ или ПРЫЖОК — блок.',
      '',
      'КЛАВИАТУРА: стрелки / WASD, Пробел — прыжок, Ctrl / J — меч,',
      'Shift — осторожный шаг, H или «?» — подсказка, P / Esc — пауза.'
    ],
    levelNames: ['Подземелье', 'Дворцовые залы', 'Лунный сад', 'Огненные чертоги', 'Небесная башня'],
    level: 'Уровень',
    minutesLeft: (m) => `Осталось ${m} мин.`,
    secondsLeft: (s) => `Осталось ${s} сек.`,
    died: 'Ерлан погиб',
    timeUp: 'Время вышло! Отырар обратился в камень…',
    pressToContinue: 'Нажмите, чтобы продолжить',
    swordFound: 'Меч найден!',
    healed: 'Здоровье +1',
    lifeUp: 'Жизненная сила увеличена!',
    poison: 'Яд!',
    gateOpened: 'Где-то поднялись ворота…',
    exitOpened: 'Путь наверх открыт!',
    needSword: 'Без меча не победить стражника!',
    paused: 'Пауза',
    resume: 'Продолжить',
    restartLevel: 'Начать уровень заново',
    mainMenu: 'Главное меню',
    victoryTitle: 'ПОБЕДА!',
    victoryText: [
      'Ерлан ударил в Небесный колокол.',
      'Тьма затмения рассеялась, чары Қарахана разрушены,',
      'и Отырар снова живёт.'
    ],
    timeLeftFinal: (m, s) => `Оставшееся время: ${m}:${s}`,
    bossName: 'Қарахан',
    guard: 'Стражник',
    btnJump: 'ПРЫЖОК',
    btnSword: 'МЕЧ',
    btnWalk: 'ШАГ'
  },
  en: {
    learning: 'Learning',
    chooseTarget: 'Which language will you learn?',
    change: 'change',
    dictionary: 'Dictionary',
    training: 'Practice',
    timerOn: '45-min timer: on',
    timerOff: '45-min timer: off',
    newWord: 'New word!',
    listen: 'Listen',
    next: 'Next',
    runeTitle: 'Rune gate',
    spellTitle: 'Qarakhan casts a spell!',
    reviewTitle: 'Interpreter\'s exam',
    trainTitle: 'Practice',
    askToTarget: (l) => `How do you say it in ${l}:`,
    askFromTarget: 'What does it mean:',
    correct: 'Correct!',
    wrong: 'Wrong. The answer is:',
    reviewResult: (c, n) => `Correct answers: ${c} of ${n}`,
    score: (c, n) => `Score: ${c} of ${n}`,
    needMoreWords: 'Collect at least 3 words in the game first',
    bossStunned: 'Qarakhan is stunned — strike!',
    bossHealed: 'Qarakhan regains his strength',
    words: 'Words',
    noVoice: 'No voice for this language is installed on the device',
    learnedWords: (n) => `Words learned: ${n} of 64`,
    starsTotal: (n) => `Stars: ${n} of 15`,
    locked: '? ? ?',
    tapToHear: 'Tap a word to hear it',
    langAdverb: { en: 'English', kk: 'Kazakh', pl: 'Polish' },
    langName: 'English',
    title: 'THE GOLDEN FORTRESS',
    subtitle: 'Altyn Qamal',
    newGame: 'New game',
    cont: 'Continue',
    language: 'Language',
    controls: 'Controls',
    story: 'Story',
    soundOn: 'Sound: on',
    soundOff: 'Sound: off',
    back: 'Back',
    tapToStart: 'Tap the screen or press Enter',
    storyText: [
      'Otyrar is a Silk Road city where merchants spoke many languages.',
      'The sorcerer Qarakhan cast the Curse of Silence upon it:',
      'he stole the words and hid them as scrolls in the Golden Fortress.',
      '',
      'Erlan is an interpreter\'s apprentice. Collect the word scrolls,',
      'open the rune gates with correct answers',
      'and ring the Sky Bell — its sound will give the city its voice back.',
      'Read the potion labels: one heals, another is poison!'
    ],
    controlsText: [
      'TOUCH:  ◀ ▶ — run,  ▲ — jump up / climb / enter door,',
      '▼ — crouch, pick up, drink a potion, climb down a ledge,',
      'JUMP — leap forward,  SWORD — strike / grab a ledge,',
      'STEP — careful walk (spikes stay hidden).',
      'In a fight: ◀ ▶ — step, SWORD — strike, ▲ or JUMP — parry.',
      '',
      'KEYBOARD: arrows / WASD, Space — jump, Ctrl / J — sword,',
      'Shift — careful step, H or “?” — hint, P / Esc — pause.'
    ],
    levelNames: ['The Dungeon', 'Palace Halls', 'Moon Garden', 'Halls of Fire', 'The Sky Tower'],
    level: 'Level',
    minutesLeft: (m) => `${m} min left`,
    secondsLeft: (s) => `${s} sec left`,
    died: 'Erlan has fallen',
    timeUp: 'Time is up! Otyrar has turned to stone…',
    pressToContinue: 'Press to continue',
    swordFound: 'You found a sword!',
    healed: 'Health +1',
    lifeUp: 'Life force increased!',
    poison: 'Poison!',
    gateOpened: 'Somewhere a gate rises…',
    exitOpened: 'The way up is open!',
    needSword: 'You cannot beat a guard without a sword!',
    paused: 'Paused',
    resume: 'Resume',
    restartLevel: 'Restart level',
    mainMenu: 'Main menu',
    victoryTitle: 'VICTORY!',
    victoryText: [
      'Erlan has rung the Sky Bell.',
      'The darkness of the eclipse fades, Qarakhan\'s spell is broken,',
      'and Otyrar lives again.'
    ],
    timeLeftFinal: (m, s) => `Time remaining: ${m}:${s}`,
    bossName: 'Qarakhan',
    guard: 'Guard',
    btnJump: 'JUMP',
    btnSword: 'SWORD',
    btnWalk: 'STEP'
  },
  kk: {
    learning: 'Үйренемін',
    chooseTarget: 'Қай тілді үйренеміз?',
    change: 'өзгерту',
    dictionary: 'Сөздік',
    training: 'Жаттығу',
    timerOn: '45 мин таймер: қосулы',
    timerOff: '45 мин таймер: өшірулі',
    newWord: 'Жаңа сөз!',
    listen: 'Тыңдау',
    next: 'Әрі қарай',
    runeTitle: 'Руна қақпасы',
    spellTitle: 'Қарахан сиқыр жасады!',
    reviewTitle: 'Тілмаш емтиханы',
    trainTitle: 'Жаттығу',
    askToTarget: (l) => `${l} қалай айтылады:`,
    askFromTarget: 'Мағынасы қандай:',
    correct: 'Дұрыс!',
    wrong: 'Қате. Дұрысы:',
    reviewResult: (c, n) => `Дұрыс жауап: ${n} ішінен ${c}`,
    score: (c, n) => `Ұпай: ${n} ішінен ${c}`,
    needMoreWords: 'Алдымен ойында кемінде 3 сөз жинаңыз',
    bossStunned: 'Қарахан есеңгіреді — соқ!',
    bossHealed: 'Қарахан күшін қалпына келтірді',
    words: 'Сөздер',
    noVoice: 'Құрылғыда бұл тілдің дауысы орнатылмаған',
    learnedWords: (n) => `Үйренілген сөз: 64 ішінен ${n}`,
    starsTotal: (n) => `Жұлдыз: 15 ішінен ${n}`,
    locked: '? ? ?',
    tapToHear: 'Тыңдау үшін сөзді басыңыз',
    langAdverb: { en: 'Ағылшынша', kk: 'Қазақша', pl: 'Полякша' },
    langName: 'Қазақша',
    title: 'АЛТЫН ҚАМАЛ',
    subtitle: 'Golden Fortress',
    newGame: 'Жаңа ойын',
    cont: 'Жалғастыру',
    language: 'Тіл',
    controls: 'Басқару',
    story: 'Хикая',
    soundOn: 'Дыбыс: қосулы',
    soundOff: 'Дыбыс: өшірулі',
    back: 'Артқа',
    tapToStart: 'Экранды түртіңіз немесе Enter басыңыз',
    storyText: [
      'Отырар — Ұлы Жібек жолындағы қала, саудагерлері көп тілде сөйлеген.',
      'Сиқыршы Қарахан оған Үнсіздік қарғысын салды:',
      'сөздерді ұрлап, Алтын қамалға шиыршық етіп жасырды.',
      '',
      'Ерлан — тілмаштың шәкірті. Сөз шиыршықтарын жина,',
      'дұрыс жауап беріп, руна қақпаларын аш',
      'және Көк қоңырауды соқ — оның үні қалаға тілін қайтарады.',
      'Сусындағы жазуды оқы: бірі емдейді, бірі — у!'
    ],
    controlsText: [
      'СЕНСОР:  ◀ ▶ — жүгіру,  ▲ — жоғары секіру / өрмелеу / есік,',
      '▼ — отыру, затты алу, сусынды ішу, жиектен түсу,',
      'СЕКІРУ — алға секіру,  СЕМСЕР — соққы / жиекке жабысу,',
      'ҚАДАМ — абайлап жүру (шаншулар шықпайды).',
      'Шайқаста: ◀ ▶ — қадам, СЕМСЕР — соққы, ▲ не СЕКІРУ — қорғану.',
      '',
      'ПЕРНЕТАҚТА: бағыттауыштар / WASD, Бос орын — секіру, Ctrl / J — семсер,',
      'Shift — абайлап қадам, H не «?» — кеңес, P / Esc — үзіліс.'
    ],
    levelNames: ['Зындан', 'Сарай залдары', 'Ай бағы', 'Отты сарайлар', 'Аспан мұнарасы'],
    level: 'Деңгей',
    minutesLeft: (m) => `${m} минут қалды`,
    secondsLeft: (s) => `${s} секунд қалды`,
    died: 'Ерлан қаза тапты',
    timeUp: 'Уақыт бітті! Отырар тасқа айналды…',
    pressToContinue: 'Жалғастыру үшін басыңыз',
    swordFound: 'Семсер табылды!',
    healed: 'Денсаулық +1',
    lifeUp: 'Өмір күші артты!',
    poison: 'У!',
    gateOpened: 'Бір жерде қақпа көтерілді…',
    exitOpened: 'Жоғарыға жол ашық!',
    needSword: 'Семсерсіз күзетшіні жеңе алмайсың!',
    paused: 'Үзіліс',
    resume: 'Жалғастыру',
    restartLevel: 'Деңгейді қайта бастау',
    mainMenu: 'Басты мәзір',
    victoryTitle: 'ЖЕҢІС!',
    victoryText: [
      'Ерлан Көк қоңырауды соқты.',
      'Күн тұтылуының қараңғылығы сейілді, Қараханның сиқыры жойылды,',
      'Отырар қайта тірілді.'
    ],
    timeLeftFinal: (m, s) => `Қалған уақыт: ${m}:${s}`,
    bossName: 'Қарахан',
    guard: 'Күзетші',
    btnJump: 'СЕКІРУ',
    btnSword: 'СЕМСЕР',
    btnWalk: 'ҚАДАМ'
  }
};

// Подсказки наставника и главы сюжета (v3)
(function (T) {
  T.ru.mentor = 'Ұстаз';
  T.ru.hints = {
    start: 'Цель уровня: найди плиту выхода, затем дверь. Свитки со словами помогут у рунных ворот.',
    sword: 'Меч у тебя! МЕЧ — удар, ПРЫЖОК или ▲ — блок. Теперь ищи выход.',
    gatePlate: 'Ворота поднялись на 9 секунд — беги к ним по стрелке!',
    rune: 'Руна разгадана, проход открыт. Иди дальше.',
    exitPlate: 'Путь наверх открыт! Возвращайся к двери — стрелка покажет дорогу.',
    curtain: 'Завеса горит по ритму. Подожди, пока погаснет, и проходи. Мигание — знак, что она сейчас вспыхнет.',
    allWords: 'Все 8 слов собраны! Экзамен толмача будет лёгким.',
    firstWord: 'Первое слово! Его спросят у рунных ворот и на экзамене.',
    doorLocked: 'Дверь заперта. Сначала наступи на плиту выхода — следуй за стрелкой.',
    boss: 'Это Қарахан! Бей мечом. Когда он колдует — отвечай быстро и верно.',
    bossDown: 'Колдун повержен! Поднимись к Небесному колоколу.',
    guard: 'Стражник повержен. Путь свободен.',
    lowHp: (w) => `Мало жизней. Ищи зелье с надписью «${w}» и нажми ▼.`,
    goal: { sword: 'Найди меч', plate: 'Найди плиту выхода', exit: 'Иди к двери выхода', boss: 'Победи Қарахана', bell: 'Ударь в колокол' },
    tapHint: 'Подсказка'
  };
  T.ru.chapters = [
    null,
    { title: 'Глава 2. Дворцовые залы', lines: ['Ерлан выбрался из подземелья.', 'Во дворце хана тишина: купцы не могут сосчитать товар —', 'Қарахан украл у них числа.', 'Верни числа от одного до восьми!'] },
    { title: 'Глава 3. Лунный сад', lines: ['Сад за дворцом поблёк:', 'цветы и деревья потеряли свои имена и краски.', 'Назови их на чужом языке —', 'и сад оживёт под луной.'] },
    { title: 'Глава 4. Огненные чертоги', lines: ['В кузницах колдуна куют замки из украденных слов:', '«беги», «прыгай», «стой», «открой».', 'Освободи слова-действия —', 'и двери перестанут слушаться Қарахана.'] },
    { title: 'Глава 5. Небесная башня', lines: ['Внизу ждут мать, отец и друзья Ерлана.', 'На вершине башни — Небесный колокол и сам Қарахан.', 'Собери последние слова', 'и ударь в колокол, чтобы город снова заговорил!'] }
  ];
  T.ru.chapterNext = 'В путь';
  T.ru.music = { some: 'Музыка: иногда', always: 'Музыка: всегда', off: 'Музыка: выкл' };

  T.en.mentor = 'Ustaz';
  T.en.hints = {
    start: 'Level goal: find the exit plate, then the door. Word scrolls will help at the rune gates.',
    sword: 'You have a sword! SWORD — strike, JUMP or ▲ — block. Now find the exit.',
    gatePlate: 'The gate is up for 9 seconds — follow the arrow and run!',
    rune: 'Rune solved, the way is open. Keep going.',
    exitPlate: 'The way up is open! Go back to the door — follow the arrow.',
    curtain: 'The curtain pulses in rhythm. Wait until it goes dark, then pass. Flickering means it is about to flare.',
    allWords: 'All 8 words collected! The interpreter\'s exam will be easy.',
    firstWord: 'Your first word! It will be asked at the rune gates and in the exam.',
    doorLocked: 'The door is locked. Step on the exit plate first — follow the arrow.',
    boss: 'It\'s Qarakhan! Strike with the sword. When he casts a spell, answer fast.',
    bossDown: 'The sorcerer is defeated! Climb to the Sky Bell.',
    guard: 'Guard defeated. The way is clear.',
    lowHp: (w) => `Low on lives. Find a potion labelled “${w}” and press ▼.`,
    goal: { sword: 'Find the sword', plate: 'Find the exit plate', exit: 'Go to the exit door', boss: 'Defeat Qarakhan', bell: 'Ring the bell' },
    tapHint: 'Hint'
  };
  T.en.chapters = [
    null,
    { title: 'Chapter 2. The Palace Halls', lines: ['Erlan has escaped the dungeon.', 'The khan\'s palace is silent: merchants cannot count their goods —', 'Qarakhan stole their numbers.', 'Bring back the numbers from one to eight!'] },
    { title: 'Chapter 3. The Moon Garden', lines: ['The garden behind the palace has faded:', 'flowers and trees have lost their names and colours.', 'Name them in a new language', 'and the garden will bloom under the moon.'] },
    { title: 'Chapter 4. The Fire Halls', lines: ['In the sorcerer\'s forges, locks are made of stolen words:', '“run”, “jump”, “stop”, “open”.', 'Free the action words', 'and the doors will stop obeying Qarakhan.'] },
    { title: 'Chapter 5. The Sky Tower', lines: ['Erlan\'s mother, father and friends wait below.', 'At the top of the tower: the Sky Bell — and Qarakhan himself.', 'Gather the last words', 'and ring the bell so the city can speak again!'] }
  ];
  T.en.chapterNext = 'Onward';
  T.en.music = { some: 'Music: sometimes', always: 'Music: always', off: 'Music: off' };

  T.kk.mentor = 'Ұстаз';
  T.kk.hints = {
    start: 'Деңгей мақсаты: шығу тақтасын тап, содан кейін есікке бар. Сөз жазылған шиыршықтар руна қақпаларында көмектеседі.',
    sword: 'Семсер қолыңда! СЕМСЕР — соққы, СЕКІРУ немесе ▲ — қорғану. Енді шығуды ізде.',
    gatePlate: 'Қақпа 9 секундқа көтерілді — бағыттауышпен жүгір!',
    rune: 'Руна шешілді, жол ашық. Алға!',
    exitPlate: 'Жоғарыға жол ашылды! Есікке қайт — бағыттауыш жол көрсетеді.',
    curtain: 'Перде ырғақпен жанады. Сөнгенін күтіп, өт. Жыпылықтаса — қазір жанады деген белгі.',
    allWords: 'Барлық 8 сөз жиналды! Тілмаш емтиханы оңай болады.',
    firstWord: 'Алғашқы сөз! Оны руна қақпаларында және емтиханда сұрайды.',
    doorLocked: 'Есік жабық. Алдымен шығу тақтасын бас — бағыттауышқа ер.',
    boss: 'Бұл — Қарахан! Семсермен соқ. Ол сиқыр жасағанда — тез әрі дұрыс жауап бер.',
    bossDown: 'Сиқыршы жеңілді! Көк қоңырауға көтеріл.',
    guard: 'Күзетші жеңілді. Жол бос.',
    lowHp: (w) => `Өмір аз. «${w}» деп жазылған сусынды тауып, ▼ бас.`,
    goal: { sword: 'Семсерді тап', plate: 'Шығу тақтасын тап', exit: 'Шығу есігіне бар', boss: 'Қараханды жең', bell: 'Қоңырауды соқ' },
    tapHint: 'Кеңес'
  };
  T.kk.chapters = [
    null,
    { title: '2-тарау. Сарай залдары', lines: ['Ерлан зынданнан шықты.', 'Хан сарайы үнсіз: саудагерлер тауарын санай алмайды —', 'Қарахан олардың сандарын ұрлаған.', 'Бірден сегізге дейінгі сандарды қайтар!'] },
    { title: '3-тарау. Ай бағы', lines: ['Сарайдың артындағы бақ солып қалды:', 'гүлдер мен ағаштар аттары мен түстерін жоғалтты.', 'Оларды жаңа тілде ата —', 'сонда бақ ай астында қайта гүлдейді.'] },
    { title: '4-тарау. Отты сарайлар', lines: ['Сиқыршының ұстаханасында ұрланған сөздерден құлып соғылады:', '«жүгір», «секір», «тоқта», «аш».', 'Әрекет сөздерін босат —', 'сонда есіктер Қараханға бағынбайды.'] },
    { title: '5-тарау. Көк мұнара', lines: ['Төменде Ерланның анасы, әкесі мен достары күтіп тұр.', 'Мұнараның басында — Көк қоңырау және Қараханның өзі.', 'Соңғы сөздерді жина', 'да, қала қайта сөйлеуі үшін қоңырауды соқ!'] }
  ];
  T.kk.chapterNext = 'Алға';
  T.kk.music = { some: 'Әуен: кейде', always: 'Әуен: үнемі', off: 'Әуен: өшірулі' };
})(window.AQ_I18N);

// ── Версия 4: новые уровни, задания, гардероб, фразы, киноэффекты ──
(function (T) {
  const keepTower = (lang, title) => { const old = T[lang].chapters[4]; return { title, lines: old.lines }; };
  // ru
  Object.assign(T.ru, {
    levelNames: ['Подземелье', 'Дворцовые залы', 'Лунный сад', 'Огненные чертоги', 'Пальмовый оазис', 'Царский зверинец', 'Зимний царский сад', 'Небесная башня'],
    starsTotal: (n) => `Звёзды: ${n} из 24`,
    taskLabel: 'Задание',
    tasks: { words: 'Собери все 8 свитков', guards: 'Победи всех стражников', coins: 'Собери все монеты', lanterns: 'Разожги все горны', lanternsIce: 'Зажги все ледяные фонари', fruit: 'Накорми обезьян гранатами', cages: 'Освободи сказочных зверей' },
    taskDone: 'Задание выполнено!',
    reward: (n) => `+${n} монет`,
    coins: 'Монеты',
    freed: (n) => `${n} на свободе!`,
    creatures: { tulpar: 'Тулпар', barys: 'Барс', samruk: 'Самрук', deer: 'Золотой олень' },
    buildTitle: 'Собери фразу',
    buildAsk: 'Нажимай слова по порядку',
    phrasesNew: 'Новые фразы — в словаре, вкладка «Фразы»',
    tabWords: 'Слова', tabPhrases: 'Фразы', lockedPhrase: 'Откроется за задание уровня',
    wardrobe: 'Гардероб',
    wardTabs: ['Наряды', 'След меча', 'Спутник'],
    buy: 'Купить', equip: 'Надеть', equipped: 'Надето', notEnough: 'Не хватает монет',
    skinNames: { erlan: 'Ерлан', batyr: 'Батыр', nomad: 'Кочевник', winter: 'Зимний', sultan: 'Султан', shadow: 'Тень' },
    trailNames: { none: 'Обычный', fire: 'Огненный', ice: 'Ледяной', rainbow: 'Радуга' },
    petNames: { none: 'Нет', eagle: 'Беркут', monkey: 'Обезьянка' },
    fx: { film: 'Кино: старая плёнка', crt: 'Кино: ретро-ТВ', off: 'Кино: выкл' }
  });
  Object.assign(T.ru.hints, {
    croc: 'Под мостком крокодил! Пока он щёлкает пастью — стой, когда нырнул — проходи.',
    ice: 'Лёд скользкий! С разбега не остановиться — иди осторожным шагом.',
    fruit: 'Гранат! Отнеси его голодной обезьяне.',
    monkeyFed: 'Обезьяна сыта — и бросила тебе монету!',
    key: 'Ключ! Подойди к клетке и освободи зверя.',
    needKey: 'Клетка заперта. Сначала найди ключ.',
    needFruit: 'Обезьяна голодная. Найди гранат.',
    lantern: 'Огонь горит! Зажги и остальные.',
    task: (t) => `Задание уровня: ${t}. Награда — монеты для гардероба и новые фразы.`
  });
  T.ru.chapters = T.ru.chapters.slice(0, 4).concat([
    { title: 'Глава 5. Пальмовый оазис', lines: ['За огненными чертогами — оазис караванщиков.', 'Слоны, верблюды и обезьяны забыли свои имена.', 'Голодные обезьяны ждут угощения,', 'а в каналах дремлют крокодилы. Будь осторожен!'] },
    { title: 'Глава 6. Царский зверинец', lines: ['Қарахан запер в золотые клетки сказочных зверей:', 'крылатого Тулпара, Барса, птицу Самрук и Золотого оленя.', 'Найди ключи и освободи их —', 'а заодно узнай, чем здесь угощают гостей.'] },
    { title: 'Глава 7. Зимний царский сад', lines: ['Колдун заморозил царский сад.', 'Ели под снегом, на дорожках — скользкий лёд.', 'Зажги ледяные фонари —', 'и путь к Небесной башне откроется.'] },
    keepTower('ru', 'Глава 8. Небесная башня')
  ]);
  // en
  Object.assign(T.en, {
    levelNames: ['The Dungeon', 'Palace Halls', 'Moon Garden', 'Halls of Fire', 'Palm Oasis', 'Royal Menagerie', 'Royal Winter Garden', 'The Sky Tower'],
    starsTotal: (n) => `Stars: ${n} of 24`,
    taskLabel: 'Task',
    tasks: { words: 'Collect all 8 scrolls', guards: 'Defeat all the guards', coins: 'Collect all the coins', lanterns: 'Light all the forges', lanternsIce: 'Light all the ice lanterns', fruit: 'Feed the monkeys pomegranates', cages: 'Free the fabulous beasts' },
    taskDone: 'Task complete!',
    reward: (n) => `+${n} coins`,
    coins: 'Coins',
    freed: (n) => `${n} is free!`,
    creatures: { tulpar: 'Tulpar', barys: 'Snow leopard', samruk: 'Samruk', deer: 'Golden deer' },
    buildTitle: 'Build the phrase',
    buildAsk: 'Tap the words in order',
    phrasesNew: 'New phrases are in the dictionary, “Phrases” tab',
    tabWords: 'Words', tabPhrases: 'Phrases', lockedPhrase: 'Complete the level task to unlock',
    wardrobe: 'Wardrobe',
    wardTabs: ['Outfits', 'Sword trail', 'Companion'],
    buy: 'Buy', equip: 'Wear', equipped: 'Equipped', notEnough: 'Not enough coins',
    skinNames: { erlan: 'Erlan', batyr: 'Batyr', nomad: 'Nomad', winter: 'Winter', sultan: 'Sultan', shadow: 'Shadow' },
    trailNames: { none: 'Plain', fire: 'Fire', ice: 'Ice', rainbow: 'Rainbow' },
    petNames: { none: 'None', eagle: 'Golden eagle', monkey: 'Little monkey' },
    fx: { film: 'Film: old reel', crt: 'Film: retro TV', off: 'Film: off' }
  });
  Object.assign(T.en.hints, {
    croc: 'A crocodile under the bridge! Wait while it snaps, cross when it dives.',
    ice: 'Ice is slippery! You can\'t stop from a run — use the careful step.',
    fruit: 'A pomegranate! Bring it to a hungry monkey.',
    monkeyFed: 'The monkey is full — and tossed you a coin!',
    key: 'A key! Go to a cage and set the beast free.',
    needKey: 'The cage is locked. Find a key first.',
    needFruit: 'The monkey is hungry. Find a pomegranate.',
    lantern: 'The fire is lit! Light the others too.',
    task: (t) => `Level task: ${t}. Reward: coins for the wardrobe and new phrases.`
  });
  T.en.chapters = T.en.chapters.slice(0, 4).concat([
    { title: 'Chapter 5. The Palm Oasis', lines: ['Beyond the Fire Halls lies the caravan oasis.', 'Elephants, camels and monkeys have forgotten their names.', 'Hungry monkeys wait for a treat,', 'and crocodiles doze in the canals. Watch your step!'] },
    { title: 'Chapter 6. The Royal Menagerie', lines: ['Qarakhan locked fabulous beasts in golden cages:', 'winged Tulpar, the snow leopard, Samruk the sun bird and the golden deer.', 'Find the keys and set them free —', 'and learn how guests are treated here.'] },
    { title: 'Chapter 7. The Royal Winter Garden', lines: ['The sorcerer has frozen the khan\'s garden.', 'Fir trees under snow, slippery ice on every path.', 'Light the ice lanterns', 'and the way to the Sky Tower will open.'] },
    keepTower('en', 'Chapter 8. The Sky Tower')
  ]);
  // kk
  Object.assign(T.kk, {
    levelNames: ['Зындан', 'Сарай залдары', 'Ай бағы', 'Отты сарайлар', 'Пальма оазисі', 'Хан хайуанаттар бағы', 'Қысқы хан бағы', 'Аспан мұнарасы'],
    starsTotal: (n) => `Жұлдыз: 24 ішінен ${n}`,
    taskLabel: 'Тапсырма',
    tasks: { words: 'Барлық 8 шиыршықты жина', guards: 'Барлық күзетшіні жең', coins: 'Барлық тиынды жина', lanterns: 'Барлық ошақты тұтат', lanternsIce: 'Барлық мұз шамын жақ', fruit: 'Маймылдарды анармен тамақтандыр', cages: 'Ертегі аңдарын босат' },
    taskDone: 'Тапсырма орындалды!',
    reward: (n) => `+${n} тиын`,
    coins: 'Тиын',
    freed: (n) => `${n} бостандықта!`,
    creatures: { tulpar: 'Тұлпар', barys: 'Барыс', samruk: 'Самұрық', deer: 'Алтын бұғы' },
    buildTitle: 'Сөйлемді құра',
    buildAsk: 'Сөздерді ретімен бас',
    phrasesNew: 'Жаңа сөйлемдер — сөздікте, «Сөйлемдер» қойындысында',
    tabWords: 'Сөздер', tabPhrases: 'Сөйлемдер', lockedPhrase: 'Деңгей тапсырмасын орында',
    wardrobe: 'Киім-кешек',
    wardTabs: ['Киімдер', 'Семсер ізі', 'Серік'],
    buy: 'Сатып алу', equip: 'Кию', equipped: 'Киілген', notEnough: 'Тиын жетпейді',
    skinNames: { erlan: 'Ерлан', batyr: 'Батыр', nomad: 'Көшпенді', winter: 'Қысқы', sultan: 'Сұлтан', shadow: 'Көлеңке' },
    trailNames: { none: 'Қарапайым', fire: 'Отты', ice: 'Мұзды', rainbow: 'Кемпірқосақ' },
    petNames: { none: 'Жоқ', eagle: 'Бүркіт', monkey: 'Маймылжан' },
    fx: { film: 'Кино: ескі таспа', crt: 'Кино: ретро-ТД', off: 'Кино: өшірулі' }
  });
  Object.assign(T.kk.hints, {
    croc: 'Көпірдің астында қолтырауын! Ол аузын ашып-жапқанда тоқта, суға сүңгігенде — өт.',
    ice: 'Мұз тайғақ! Жүгіріп келе жатып тоқтай алмайсың — абайлап жүр.',
    fruit: 'Анар! Оны аш маймылға апар.',
    monkeyFed: 'Маймыл тойды — саған тиын лақтырды!',
    key: 'Кілт! Торға жақында да, аңды босат.',
    needKey: 'Тор құлыптаулы. Алдымен кілт тап.',
    needFruit: 'Маймыл аш. Анар тауып әкел.',
    lantern: 'От жанды! Қалғандарын да тұтат.',
    task: (t) => `Деңгей тапсырмасы: ${t}. Сыйлық — киімге арналған тиын және жаңа сөйлемдер.`
  });
  T.kk.chapters = T.kk.chapters.slice(0, 4).concat([
    { title: '5-тарау. Пальма оазисі', lines: ['Отты сарайлардың ар жағында — керуен оазисі.', 'Пілдер, түйелер мен маймылдар аттарын ұмытты.', 'Аш маймылдар дәм күтіп отыр,', 'ал арықтарда қолтырауындар мүлгіп жатыр. Абай бол!'] },
    { title: '6-тарау. Хан хайуанаттар бағы', lines: ['Қарахан ертегі аңдарын алтын торға қамады:', 'қанатты Тұлпарды, Барысты, Самұрық құсты және Алтын бұғыны.', 'Кілттерді тауып, оларды босат —', 'әрі мұнда қонақты немен сыйлайтынын біл.'] },
    { title: '7-тарау. Қысқы хан бағы', lines: ['Сиқыршы хан бағын мұздатып тастады.', 'Шыршалар қар астында, жолдарда — тайғақ мұз.', 'Мұз шамдарын жақ —', 'сонда Аспан мұнарасына жол ашылады.'] },
    keepTower('kk', '8-тарау. Көк мұнара')
  ]);
})(window.AQ_I18N);
// ───────────── Версия 5: джунгли, река водопадов, черепаший остров, Дворец песен ─────────────
(function (T) {
  const towerLines5 = { ru: T.ru.chapters[7].lines, en: T.en.chapters[7].lines, kk: T.kk.chapters[7].lines };
  const tower = (lang, title) => ({ title, lines: towerLines5[lang] });
  const ins = (arr, items) => arr.slice(0, 7).concat(items, arr.slice(7));
  // ru
  Object.assign(T.ru, {
    levelNames: ins(T.ru.levelNames, ['Изумрудные джунгли', 'Река водопадов', 'Черепаший остров', 'Дворец песен']),
    starsTotal: (n) => `Звёзды: ${n} из 36`,
    learnedWords: (n) => `Выучено слов: ${n} из 96`,
    mapPiece: (n, t) => `Часть карты ${n}/${t}`,
    parrotThanks: 'Попугай снова заговорил! +10 монет',
    musicianThanks: 'Музыка вернулась! +10 монет',
    npcTryAgain: 'Не то слово… Подумай и попробуй ещё раз.',
    parrotTitle: (n) => `Попугай ${n} спрашивает`,
    musicianTitle: (n) => `${n} молчит — верни песню!`,
    npcNames: { 0: 'Ара', 1: 'Изумрудик', 2: 'Синька', dombra: 'Домбрист', kobyz: 'Кобызист', sybyzgy: 'Сыбызгист' }
  });
  Object.assign(T.ru.tasks, { parrots: 'Ответь всем попугаям', pearls: 'Собери весь жемчуг', treasure: 'Собери карту и открой сундук', musicians: 'Верни песни музыкантам' });
  Object.assign(T.ru.skinNames, { ranger: 'Следопыт', sailor: 'Мореход', khan: 'Хан' });
  Object.assign(T.ru.trailNames, { water: 'Водный', notes: 'Ноты' });
  Object.assign(T.ru.petNames, { parrot: 'Попугай' });
  Object.assign(T.ru.hints, {
    leaf: 'Лист-батут! С разбега он подбросит тебя на ярус выше. Осторожным шагом пройдёшь по нему спокойно.',
    snake: 'В кустах змея! Куст шуршит — сейчас бросится. Проходи, когда она спряталась.',
    waterfall: 'Водопад! Во время прилива он сталкивает назад. Дождись, пока поток ослабнет.',
    water: 'Течение вынесло тебя на берег. Воду перепрыгивай с разбега.',
    pad: 'Кувшинки и плоты тонут под ногами — не задерживайся!',
    pearl: 'Жемчужина! Собери все — и река снова засмеётся.',
    needMap: 'Сундук запечатан заклятием. Собери все части карты.',
    crab: 'Краб щиплется! Перепрыгни его или прыгни прямо на него.'
  });
  T.ru.chapters = ins(T.ru.chapters, [
    { title: 'Глава 8. Изумрудные джунгли', lines: ['За зимним садом — жаркие джунгли.', 'Қарахан отнял голоса у говорящих попугаев:', 'они помнят слова только на чужом языке.', 'Ответь каждому — и джунгли запоют снова!'] },
    { title: 'Глава 9. Река водопадов', lines: ['Река несёт жемчуг — это смех водяных духов,', 'украденный колдуном и рассыпанный по перекатам.', 'Прыгай по кувшинкам, жди, пока стихнет водопад,', 'и собери весь жемчуг.'] },
    { title: 'Глава 10. Черепаший остров', lines: ['Старая черепаха Тасбақа хранит сундук хана.', 'Карта к нему разорвана на три части,', 'а по берегу бегают сердитые крабы.', 'Собери карту — и сундук откроется.'] },
    { title: 'Глава 11. Дворец песен', lines: ['В Дворце песен замолчали домбра, кобыз и сыбызгы.', 'Музыканты забыли слова своих песен.', 'Подскажи им — и над дворцом', 'загремит праздничный салют!'] }
  ]);
  T.ru.chapters[11] = tower('ru', 'Глава 12. Небесная башня');
  // en
  Object.assign(T.en, {
    levelNames: ins(T.en.levelNames, ['Emerald Jungle', 'River of Waterfalls', 'Turtle Island', 'Palace of Songs']),
    starsTotal: (n) => `Stars: ${n} of 36`,
    learnedWords: (n) => `Words learned: ${n} of 96`,
    mapPiece: (n, t) => `Map piece ${n}/${t}`,
    parrotThanks: 'The parrot speaks again! +10 coins',
    musicianThanks: 'The music is back! +10 coins',
    npcTryAgain: 'Not that word… Think and try again.',
    parrotTitle: (n) => `${n} the parrot asks`,
    musicianTitle: (n) => `${n} is silent: bring the song back!`,
    npcNames: { 0: 'Ara', 1: 'Emerald', 2: 'Skye', dombra: 'The dombra player', kobyz: 'The kobyz player', sybyzgy: 'The sybyzgy player' }
  });
  Object.assign(T.en.tasks, { parrots: 'Answer all the parrots', pearls: 'Collect all the pearls', treasure: 'Assemble the map, open the chest', musicians: 'Give the musicians their songs back' });
  Object.assign(T.en.skinNames, { ranger: 'Ranger', sailor: 'Sailor', khan: 'Khan' });
  Object.assign(T.en.trailNames, { water: 'Water', notes: 'Notes' });
  Object.assign(T.en.petNames, { parrot: 'Parrot' });
  Object.assign(T.en.hints, {
    leaf: 'A leaf trampoline! A running start throws you up a level. Walk carefully to cross it calmly.',
    snake: 'A snake in the bush! When the bush rustles, it is about to strike. Pass while it hides.',
    waterfall: 'A waterfall! When it surges it pushes you back. Wait for the stream to weaken.',
    water: 'The current carried you ashore. Jump over water with a running start.',
    pad: 'Lily pads and rafts sink under your feet. Don\'t linger!',
    pearl: 'A pearl! Collect them all and the river will laugh again.',
    needMap: 'The chest is sealed by a spell. Collect every piece of the map.',
    crab: 'Crabs pinch! Jump over them or land right on top.'
  });
  T.en.chapters = ins(T.en.chapters, [
    { title: 'Chapter 8. Emerald Jungle', lines: ['Beyond the winter garden lies a steaming jungle.', 'Qarakhan stole the voices of the talking parrots:', 'they only remember words in a foreign tongue.', 'Answer each one and the jungle will sing again!'] },
    { title: 'Chapter 9. River of Waterfalls', lines: ['The river carries pearls: the laughter of the water spirits,', 'stolen by the sorcerer and scattered over the rapids.', 'Hop across the lily pads, wait for the waterfall to calm,', 'and gather every pearl.'] },
    { title: 'Chapter 10. Turtle Island', lines: ['Old Tasbaqa the turtle guards the Khan\'s chest.', 'Its map is torn into three pieces,', 'and grumpy crabs patrol the beach.', 'Put the map together and the chest will open.'] },
    { title: 'Chapter 11. Palace of Songs', lines: ['In the Palace of Songs the dombra, kobyz and sybyzgy fell silent.', 'The musicians forgot the words of their songs.', 'Prompt them, and fireworks', 'will thunder over the palace!'] }
  ]);
  T.en.chapters[11] = tower('en', 'Chapter 12. The Sky Tower');
  // kk
  Object.assign(T.kk, {
    levelNames: ins(T.kk.levelNames, ['Зүмірет джунгли', 'Сарқырамалы өзен', 'Тасбақа аралы', 'Әндер сарайы']),
    starsTotal: (n) => `Жұлдыз: 36 ішінен ${n}`,
    learnedWords: (n) => `Үйренілген сөз: 96 ішінен ${n}`,
    mapPiece: (n, t) => `Картаның бөлігі ${n}/${t}`,
    parrotThanks: 'Тотықұс қайта сөйледі! +10 тиын',
    musicianThanks: 'Әуен қайтты! +10 тиын',
    npcTryAgain: 'Бұл сөз емес… Ойланып, қайта көр.',
    parrotTitle: (n) => `Тотықұс ${n} сұрайды`,
    musicianTitle: (n) => `${n} үнсіз — әнін қайтар!`,
    npcNames: { 0: 'Ара', 1: 'Жасыл', 2: 'Көкше', dombra: 'Домбырашы', kobyz: 'Қобызшы', sybyzgy: 'Сыбызғышы' }
  });
  Object.assign(T.kk.tasks, { parrots: 'Барлық тотықұсқа жауап бер', pearls: 'Барлық інжуді жина', treasure: 'Картаны құрап, сандықты аш', musicians: 'Музыканттарға әнін қайтар' });
  Object.assign(T.kk.skinNames, { ranger: 'Ізшіл', sailor: 'Теңізші', khan: 'Хан' });
  Object.assign(T.kk.trailNames, { water: 'Сулы', notes: 'Ноталар' });
  Object.assign(T.kk.petNames, { parrot: 'Тотықұс' });
  Object.assign(T.kk.hints, {
    leaf: 'Серіппе жапырақ! Жүгіріп келсең, жоғарғы қабатқа лақтырады. Абайлап қадамдасаң, жай өтесің.',
    snake: 'Бұтада жылан бар! Бұта сыбдырласа — қазір атылады. Жасырынғанда өт.',
    waterfall: 'Сарқырама! Толқын кезінде кері итереді. Ағын әлсірегенше күт.',
    water: 'Ағыс сені жағаға шығарды. Судан жүгіріп келіп секір.',
    pad: 'Жапырақ пен сал аяқ астында батады — кідірме!',
    pearl: 'Інжу! Барлығын жина — өзен қайта күледі.',
    needMap: 'Сандық сиқырмен бекітілген. Картаның барлық бөлігін жина.',
    crab: 'Шаян шымшиды! Үстінен секіріп өт немесе тура үстіне қон.'
  });
  T.kk.chapters = ins(T.kk.chapters, [
    { title: '8-тарау. Зүмірет джунгли', lines: ['Қысқы бақтың арғы жағында — ыстық джунгли.', 'Қарахан сөйлейтін тотықұстардың үнін ұрлады:', 'олар сөздерді тек бөтен тілде есіне алады.', 'Әрқайсысына жауап бер — джунгли қайта ән салады!'] },
    { title: '9-тарау. Сарқырамалы өзен', lines: ['Өзен інжу ағызады — бұл су перілерінің күлкісі,', 'оны сиқыршы ұрлап, тасты өткелдерге шашқан.', 'Жапырақтармен секір, сарқырама басылғанша күт,', 'барлық інжуді жина.'] },
    { title: '10-тарау. Тасбақа аралы', lines: ['Кәрі Тасбақа ханның сандығын күзетеді.', 'Оның картасы үш бөлікке жыртылған,', 'ал жағалауда ашулы шаяндар жүр.', 'Картаны құрастыр — сандық ашылады.'] },
    { title: '11-тарау. Әндер сарайы', lines: ['Әндер сарайында домбыра, қобыз, сыбызғы үнсіз қалды.', 'Музыканттар әндерінің сөзін ұмытты.', 'Оларға көмектес — сонда сарай үстінде', 'мерекелік отшашу атылады!'] }
  ]);
  T.kk.chapters[11] = tower('kk', '12-тарау. Көк мұнара');
})(window.AQ_I18N);

// ───────────── Версия 6: пять новых миров (уровни 12–31), башня становится 32-й ─────────────
(function (T) {
  const towerLines = { ru: T.ru.chapters[11].lines, en: T.en.chapters[11].lines, kk: T.kk.chapters[11].lines };
  const tower = (lang, title) => ({ title, lines: towerLines[lang] });
  const ins = (arr, items) => arr.slice(0, 11).concat(items, arr.slice(11));
  const CH = (title, a, b, c, d) => ({ title, lines: [a, b, c, d] });
  // ru
  Object.assign(T.ru, {
    levelNames: ins(T.ru.levelNames, ['Кристальный грот', 'Пещера летучих мышей', 'Подземное озеро', 'Сердце жеоды',
      'Ковыльная степь', 'Стойбище кочевников', 'Ветреный перевал', 'Курган батыров',
      'Облачные пастбища', 'Ущелье восходящих ветров', 'Радужный мост', 'Громовая цитадель',
      'Большой базар', 'Караван-сарай', 'Пряный ряд', 'Сокровищница хана',
      'Врата тени', 'Зал призраков', 'Зеркальный лабиринт', 'Трон теней']),
    starsTotal: (n) => `Звёзды: ${n} из 96`,
    learnedWords: (n) => `Выучено слов: ${n} из 256`,
    merchantThanks: 'Купец доволен — торг состоялся! +10 монет',
    merchantTitle: (n) => `${n} торгуется`,
    horseTamed: 'Конь приручён! +10 монет'
  });
  Object.assign(T.ru.npcNames, { m0: 'Купец Жомарт', m1: 'Ткачиха Айсулу', m2: 'Пряник-ага' });
  Object.assign(T.ru.tasks, { crystals: 'Собери все кристаллы', horses: 'Приручи всех коней', stars: 'Собери осколки звёзд', merchants: 'Поторгуйся со всеми купцами', ghosts: 'Освободи всех призраков',
    lanternsHearth: 'Разожги все очаги', lanternsCandle: 'Зажги все свечи', lanternsCrystal: 'Пробуди все кристальные лампы' });
  Object.assign(T.ru.hints, {
    bridge: 'Кристальный мост! Он мерцает и исчезает. Когда светится ярко — беги, когда тускнеет — жди.',
    bat: 'Летучая мышь! Она кружит туда-сюда. Взмах меча прогонит её, а можно и проскочить, пока она наверху.',
    wind: 'Порыв ветра! Он толкает тебя по земле. Переждать можно, присев или прижавшись к стене.',
    horse: 'Дикий конь! Если бежать — он испугается. Подойди к нему шагом, и он станет твоим другом.',
    horseShy: 'Конь испугался бега! Подходи медленно, шагом.',
    updraft: 'Восходящий поток! Шагни в него — и ветер поднимет тебя на два яруса вверх.',
    cloud: 'Облако держит недолго: постоял — и оно растаяло. Скоро оно вернётся.',
    carpet: 'Ковёр-дорожка едет сам! Иди по ходу — ускоришься, против хода — придётся потрудиться.',
    ghost: 'Призрак! Пока он прозрачный — не опасен. Когда проявится — бей мечом или обходи.',
    ghostNoSword: 'Призрак! Без меча его не прогнать — дождись, пока он побледнеет, и проходи.',
    crystal: 'Кристалл! Собери все — и грот засияет снова.',
    star: 'Осколок звезды! Собери все — и небо загорится.'
  });
  T.ru.chapters = ins(T.ru.chapters, [
    CH('Глава 12. Кристальный грот', 'Под Дворцом песен открылся тайный ход.', 'Он ведёт в гроты, где растут живые кристаллы.', 'Қарахан погасил их свет — собери кристаллы,', 'и пещера снова засияет.'),
    CH('Глава 13. Пещера летучих мышей', 'Глубже — пещера, полная летучих мышей.', 'Их крики сбивают с пути, а мосты из кристалла', 'то появляются, то исчезают.', 'Найди все монеты и путь наверх.'),
    CH('Глава 14. Подземное озеро', 'Тёмная вода спит под сводами пещеры.', 'Когда-то здесь горели кристальные лампы.', 'Пробуди их одну за другой —', 'и по озеру пройдёт свет.'),
    CH('Глава 15. Сердце жеоды', 'В сердце огромной жеоды —', 'стражи Қарахана в кристальной броне.', 'Победи их всех,', 'и выход из подземелья откроется.'),
    CH('Глава 16. Ковыльная степь', 'Из-под земли Ерлан вышел в бескрайнюю степь.', 'Дикие кони разбежались, испуганные колдуном.', 'Не гонись за ними — подойди спокойно,', 'и каждый конь вернётся в табун.'),
    CH('Глава 17. Стойбище кочевников', 'В стойбище погасли все очаги:', 'холодный ветер Қарахана задул огонь в юртах.', 'Разожги очаги — и кочевники', 'расскажут тебе дорогу дальше.'),
    CH('Глава 18. Ветреный перевал', 'Путь через горы лежит по узким тропам.', 'Здесь дуют злые ветра и летают мыши.', 'Собери монеты, держись за камни', 'и не дай ветру сбросить тебя.'),
    CH('Глава 19. Курган батыров', 'На кургане спят древние батыры.', 'Их свитки хранят слова мудрости.', 'Прочитай их все, чтобы получить', 'благословение героев.'),
    CH('Глава 20. Облачные пастбища', 'Восходящий ветер поднял Ерлана к облакам.', 'Здесь пасутся облачные овцы,', 'а звёзды рассыпались осколками.', 'Собери их — и небо загорится.'),
    CH('Глава 21. Ущелье восходящих ветров', 'Между облачными островами — глубокие ущелья.', 'Шагай в восходящие потоки,', 'и ветер поднимет тебя вверх.', 'Не упусти ни одной монеты!'),
    CH('Глава 22. Радужный мост', 'Над пропастью встала радуга,', 'но Қарахан разбил её на звёздные осколки.', 'Собери их все —', 'и мост снова станет целым.'),
    CH('Глава 23. Громовая цитадель', 'В грозовой крепости правят стражи бури.', 'Гром гремит, молнии сверкают.', 'Одолей всех стражей —', 'и небо очистится.'),
    CH('Глава 24. Большой базар', 'Спустившись с неба, Ерлан попал на базар.', 'Купцы забыли слова и не могут торговать.', 'Помоги каждому найти верное слово —', 'и базар снова зашумит.'),
    CH('Глава 25. Караван-сарай', 'В караван-сарае Қарахан запер', 'животных из каравана в клетки.', 'Освободи их всех,', 'и караван продолжит путь.'),
    CH('Глава 26. Пряный ряд', 'Ряды с пряностями тянутся без конца,', 'а ковры-дорожки сами везут покупателей.', 'Собери все монеты', 'и не заблудись среди лавок.'),
    CH('Глава 27. Сокровищница хана', 'Под базаром спрятана сокровищница хана.', 'Её карта разорвана на части.', 'Собери карту, открой сундук —', 'и сокровище вернётся народу.'),
    CH('Глава 28. Врата тени', 'Последний путь к башне лежит через замок теней.', 'Здесь вечная ночь и холодный мрак.', 'Зажги все свечи —', 'и ворота откроются.'),
    CH('Глава 29. Зал призраков', 'В замке бродят призраки —', 'заколдованные слуги старого хана.', 'Освободи их всех взмахом меча,', 'и они наконец обретут покой.'),
    CH('Глава 30. Зеркальный лабиринт', 'Зеркала путают дорогу.', 'Только мудрые слова', 'укажут верный путь —', 'прочитай все свитки.'),
    CH('Глава 31. Трон теней', 'Тёмный трон охраняют самые сильные стражи.', 'Победи их всех —', 'и путь к Небесной башне', 'наконец откроется.')
  ]);
  T.ru.chapters[31] = tower('ru', 'Глава 32. Небесная башня');
  // en
  Object.assign(T.en, {
    levelNames: ins(T.en.levelNames, ['Crystal Grotto', 'Bat Cavern', 'Underground Lake', 'Heart of the Geode',
      'Feather-Grass Steppe', 'Nomad Camp', 'Windy Pass', 'Kurgan of the Batyrs',
      'Cloud Pastures', 'Updraft Gorge', 'Rainbow Bridge', 'Thunder Citadel',
      'Grand Bazaar', 'Caravanserai', 'Spice Row', "The Khan's Treasury",
      'Gates of Shadow', 'Hall of Ghosts', 'Mirror Labyrinth', 'Throne of Shadows']),
    starsTotal: (n) => `Stars: ${n} of 96`,
    learnedWords: (n) => `Words learned: ${n} of 256`,
    merchantThanks: 'The merchant is happy: deal done! +10 coins',
    merchantTitle: (n) => `${n} is bargaining`,
    horseTamed: 'The horse is tamed! +10 coins'
  });
  Object.assign(T.en.npcNames, { m0: 'Zhomart the merchant', m1: 'Aisulu the weaver', m2: 'Uncle Spice' });
  Object.assign(T.en.tasks, { crystals: 'Collect all the crystals', horses: 'Tame all the horses', stars: 'Gather the star shards', merchants: 'Bargain with every merchant', ghosts: 'Free all the ghosts',
    lanternsHearth: 'Light every hearth', lanternsCandle: 'Light all the candles', lanternsCrystal: 'Wake all the crystal lamps' });
  Object.assign(T.en.hints, {
    bridge: 'A crystal bridge! It flickers and vanishes. Run while it glows bright; wait when it fades.',
    bat: 'A bat! It swoops back and forth. A sword swing drives it off, or slip past while it is up high.',
    wind: 'A gust of wind! It pushes you along the ground. Wait it out by crouching or pressing against a wall.',
    horse: 'A wild horse! If you run, it gets scared. Walk up to it and it will become your friend.',
    horseShy: 'The horse was scared by your running! Approach slowly, at a walk.',
    updraft: 'An updraft! Step into it and the wind will lift you two levels up.',
    cloud: 'A cloud only holds you briefly: stand on it and it melts. It will come back soon.',
    carpet: 'The carpet runner moves by itself! Go with it to speed up; against it is hard work.',
    ghost: 'A ghost! While it is see-through it is harmless. When it appears, strike with your sword or go around.',
    ghostNoSword: 'A ghost! Without a sword you cannot banish it. Wait for it to fade, then pass.',
    crystal: 'A crystal! Collect them all and the grotto will shine again.',
    star: 'A star shard! Collect them all and the sky will light up.'
  });
  T.en.chapters = ins(T.en.chapters, [
    CH('Chapter 12. Crystal Grotto', 'A secret passage opened under the Palace of Songs.', 'It leads to grottoes where living crystals grow.', 'Qarakhan put out their light. Collect the crystals', 'and the cave will shine again.'),
    CH('Chapter 13. Bat Cavern', 'Deeper down lies a cavern full of bats.', 'Their cries lead travellers astray, and crystal bridges', 'appear and disappear.', 'Find every coin and the way up.'),
    CH('Chapter 14. Underground Lake', 'Dark water sleeps beneath the cave vaults.', 'Crystal lamps once burned here.', 'Wake them one by one', 'and light will cross the lake.'),
    CH('Chapter 15. Heart of the Geode', 'In the heart of a giant geode stand', "Qarakhan's guards in crystal armour.", 'Defeat them all', 'and the way out of the deep will open.'),
    CH('Chapter 16. Feather-Grass Steppe', 'From under the ground Erlan stepped into the endless steppe.', 'The wild horses fled, frightened by the sorcerer.', "Don't chase them; approach calmly", 'and every horse will return to the herd.'),
    CH('Chapter 17. Nomad Camp', 'Every hearth in the camp has gone out:', "Qarakhan's cold wind blew out the fires in the yurts.", 'Light the hearths and the nomads', 'will show you the way on.'),
    CH('Chapter 18. Windy Pass', 'The way across the mountains follows narrow paths.', 'Fierce winds blow here and bats fly.', 'Collect the coins, hold on to the rocks', "and don't let the wind throw you off."),
    CH('Chapter 19. Kurgan of the Batyrs', 'Ancient batyrs sleep in the kurgan.', 'Their scrolls keep words of wisdom.', 'Read them all to receive', "the heroes' blessing."),
    CH('Chapter 20. Cloud Pastures', 'A rising wind carried Erlan up to the clouds.', 'Cloud sheep graze here,', 'and the stars have shattered into shards.', 'Gather them and the sky will light up.'),
    CH('Chapter 21. Updraft Gorge', 'Deep gorges lie between the cloud islands.', 'Step into the updrafts', 'and the wind will lift you high.', "Don't miss a single coin!"),
    CH('Chapter 22. Rainbow Bridge', 'A rainbow rose over the abyss,', 'but Qarakhan broke it into star shards.', 'Gather them all', 'and the bridge will be whole again.'),
    CH('Chapter 23. Thunder Citadel', 'Storm guards rule the thunder fortress.', 'Thunder roars and lightning flashes.', 'Defeat all the guards', 'and the sky will clear.'),
    CH('Chapter 24. Grand Bazaar', 'Coming down from the sky, Erlan reached the bazaar.', 'The merchants forgot their words and cannot trade.', 'Help each of them find the right word', 'and the bazaar will bustle again.'),
    CH('Chapter 25. Caravanserai', 'In the caravanserai Qarakhan locked', "the caravan's animals in cages.", 'Set them all free', 'and the caravan will go on its way.'),
    CH('Chapter 26. Spice Row', 'Rows of spice stalls stretch on and on,', 'and carpet runners carry the shoppers along.', 'Collect all the coins', "and don't get lost among the stalls."),
    CH("Chapter 27. The Khan's Treasury", "The khan's treasury is hidden beneath the bazaar.", 'Its map has been torn to pieces.', 'Assemble the map, open the chest', 'and the treasure will return to the people.'),
    CH('Chapter 28. Gates of Shadow', 'The last road to the tower runs through the castle of shadows.', 'Here it is always night and cold gloom.', 'Light all the candles', 'and the gates will open.'),
    CH('Chapter 29. Hall of Ghosts', 'Ghosts wander the castle:', "the bewitched servants of the old khan.", 'Free them all with a swing of your sword', 'and they will finally find peace.'),
    CH('Chapter 30. Mirror Labyrinth', 'Mirrors confuse the road.', 'Only words of wisdom', 'will show the true path:', 'read all the scrolls.'),
    CH('Chapter 31. Throne of Shadows', 'The strongest guards protect the dark throne.', 'Defeat them all', 'and the road to the Sky Tower', 'will finally open.')
  ]);
  T.en.chapters[31] = tower('en', 'Chapter 32. The Sky Tower');
  // kk
  Object.assign(T.kk, {
    levelNames: ins(T.kk.levelNames, ['Кристалл үңгір', 'Жарқанат үңгірі', 'Жерасты көлі', 'Жеода жүрегі',
      'Боз далалы қиыр', 'Көшпенділер қонысы', 'Желді асу', 'Батырлар қорғаны',
      'Бұлтты жайылым', 'Өрлеме жел шатқалы', 'Кемпірқосақ көпір', 'Найзағай қамалы',
      'Ұлы базар', 'Керуен сарай', 'Дәмдеуіш қатары', 'Хан қазынасы',
      'Көлеңке қақпасы', 'Елестер залы', 'Айналы лабиринт', 'Көлеңкелер тағы']),
    starsTotal: (n) => `Жұлдыз: 96 ішінен ${n}`,
    learnedWords: (n) => `Үйренілген сөз: 256 ішінен ${n}`,
    merchantThanks: 'Саудагер риза — сауда болды! +10 тиын',
    merchantTitle: (n) => `${n} саудаласып тұр`,
    horseTamed: 'Ат қолға үйретілді! +10 тиын'
  });
  Object.assign(T.kk.npcNames, { m0: 'Саудагер Жомарт', m1: 'Тоқымашы Айсұлу', m2: 'Дәмді аға' });
  Object.assign(T.kk.tasks, { crystals: 'Барлық кристалды жина', horses: 'Барлық атты қолға үйрет', stars: 'Жұлдыз сынықтарын жина', merchants: 'Барлық саудагермен саудалас', ghosts: 'Барлық елесті азат ет',
    lanternsHearth: 'Барлық ошақты жақ', lanternsCandle: 'Барлық шырақты жақ', lanternsCrystal: 'Барлық кристалл шамды ояту' });
  Object.assign(T.kk.hints, {
    bridge: 'Кристалл көпір! Ол жыпылықтап, жоғалады. Жарқырағанда жүгір, күңгірттенгенде күт.',
    bat: 'Жарқанат! Ол әрі-бері ұшады. Қылышпен сілтесең қашады, не ол жоғарыда тұрғанда өтіп кет.',
    wind: 'Екпінді жел! Ол сені жермен итереді. Отырып не қабырғаға тығылып күт.',
    horse: 'Асау ат! Жүгірсең, үркеді. Жаяу жақында — ол саған дос болады.',
    horseShy: 'Ат жүгіруден үркіп кетті! Ақырын, жаяу жақында.',
    updraft: 'Өрлеме ағын! Оған қадам бас — жел сені екі қабат жоғары көтереді.',
    cloud: 'Бұлт ұзақ ұстамайды: тұрсаң — еріп кетеді. Ол көп ұзамай қайтады.',
    carpet: 'Кілем-жол өзі жүреді! Бағытымен жүрсең — жылдамдайсың, қарсы жүрсең — қиын.',
    ghost: 'Елес! Мөлдір кезінде қауіпсіз. Көрінгенде қылышпен ұр не айналып өт.',
    ghostNoSword: 'Елес! Қылышсыз оны қуа алмайсың — ол бозарғанша күтіп, өт.',
    crystal: 'Кристалл! Барлығын жина — үңгір қайта жарқырайды.',
    star: 'Жұлдыз сынығы! Барлығын жина — аспан жанады.'
  });
  T.kk.chapters = ins(T.kk.chapters, [
    CH('12-тарау. Кристалл үңгір', 'Әндер сарайының астынан құпия жол ашылды.', 'Ол тірі кристалдар өсетін үңгірлерге апарады.', 'Қарахан олардың жарығын сөндірді — кристалдарды жина,', 'үңгір қайта жарқырайды.'),
    CH('13-тарау. Жарқанат үңгірі', 'Тереңде — жарқанатқа толы үңгір.', 'Олардың шуы адастырады, ал кристалл көпірлер', 'бірде пайда болып, бірде жоғалады.', 'Барлық тиынды тап та, жоғары шық.'),
    CH('14-тарау. Жерасты көлі', 'Үңгір күмбезінің астында қара су ұйықтап жатыр.', 'Бір кезде мұнда кристалл шамдар жанған.', 'Оларды бір-бірлеп ояту —', 'көл бетіне жарық түседі.'),
    CH('15-тарау. Жеода жүрегі', 'Алып жеоданың жүрегінде —', 'кристалл сауытты Қарахан күзетшілері.', 'Барлығын жең,', 'сонда жерастынан шығар жол ашылады.'),
    CH('16-тарау. Боз далалы қиыр', 'Жерастынан Ерлан шексіз далаға шықты.', 'Асау аттар сиқыршыдан үркіп, қашып кетті.', 'Оларды қума — байсалды жақында,', 'әр ат үйірге қайтады.'),
    CH('17-тарау. Көшпенділер қонысы', 'Қоныста барлық ошақ сөнді:', 'Қараханның суық желі киіз үйлердегі отты сөндірді.', 'Ошақтарды жақ — көшпенділер', 'саған әрі қарайғы жолды көрсетеді.'),
    CH('18-тарау. Желді асу', 'Тау асатын жол тар соқпақпен өтеді.', 'Мұнда қатты жел соғып, жарқанаттар ұшады.', 'Тиындарды жина, тасқа жабыс,', 'желге құлатпа.'),
    CH('19-тарау. Батырлар қорғаны', 'Қорғанда ежелгі батырлар ұйықтап жатыр.', 'Олардың шиыршықтары даналық сөздерін сақтайды.', 'Барлығын оқы, сонда', 'батырлардың батасын аласың.'),
    CH('20-тарау. Бұлтты жайылым', 'Өрлеме жел Ерланды бұлттарға көтерді.', 'Мұнда бұлт қойлар жайылып жүр,', 'ал жұлдыздар сынықтарға шашылған.', 'Оларды жина — аспан жанады.'),
    CH('21-тарау. Өрлеме жел шатқалы', 'Бұлт аралдарының арасында терең шатқалдар бар.', 'Өрлеме ағындарға қадам бас,', 'жел сені биікке көтереді.', 'Бір тиынды да қалдырма!'),
    CH('22-тарау. Кемпірқосақ көпір', 'Құздың үстінде кемпірқосақ тұрды,', 'бірақ Қарахан оны жұлдыз сынықтарына бөлді.', 'Барлығын жина —', 'көпір қайта бүтін болады.'),
    CH('23-тарау. Найзағай қамалы', 'Дауыл қамалын дауыл күзетшілері билейді.', 'Күн күркіреп, найзағай жарқылдайды.', 'Барлық күзетшіні жең —', 'аспан ашылады.'),
    CH('24-тарау. Ұлы базар', 'Аспаннан түскен Ерлан базарға келді.', 'Саудагерлер сөздерін ұмытып, сауда жасай алмайды.', 'Әрқайсысына дұрыс сөзді тауып бер —', 'базар қайта гуілдейді.'),
    CH('25-тарау. Керуен сарай', 'Керуен сарайда Қарахан', 'керуеннің жануарларын торға қамады.', 'Барлығын босат,', 'керуен жолын жалғастырады.'),
    CH('26-тарау. Дәмдеуіш қатары', 'Дәмдеуіш дүкендерінің қатары шексіз созылады,', 'ал кілем-жолдар сатып алушыларды өздері тасиды.', 'Барлық тиынды жина', 'және дүкендер арасында адасып қалма.'),
    CH('27-тарау. Хан қазынасы', 'Базар астында ханның қазынасы жасырылған.', 'Оның картасы бөліктерге жыртылған.', 'Картаны құрап, сандықты аш —', 'қазына халыққа қайтады.'),
    CH('28-тарау. Көлеңке қақпасы', 'Мұнараға соңғы жол көлеңке қамалы арқылы өтеді.', 'Мұнда мәңгі түн мен суық қараңғылық.', 'Барлық шырақты жақ —', 'қақпа ашылады.'),
    CH('29-тарау. Елестер залы', 'Қамалда елестер кезіп жүр —', 'кәрі ханның сиқырланған қызметшілері.', 'Барлығын қылышпен азат ет,', 'сонда олар ақыры тыныштық табады.'),
    CH('30-тарау. Айналы лабиринт', 'Айналар жолды шатастырады.', 'Тек даналық сөздері ғана', 'дұрыс жолды көрсетеді —', 'барлық шиыршықты оқы.'),
    CH('31-тарау. Көлеңкелер тағы', 'Қара тақты ең күшті күзетшілер қорғайды.', 'Барлығын жең —', 'сонда Аспан мұнарасына жол', 'ақыры ашылады.')
  ]);
  T.kk.chapters[31] = tower('kk', '32-тарау. Көк мұнара');
})(window.AQ_I18N);
