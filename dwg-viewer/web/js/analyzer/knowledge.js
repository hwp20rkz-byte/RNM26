// Справочные данные анализатора: классификация слоёв, трубы, нагрузки, терминология.
// Значения, взятые из норм по памяти, помечены в отчёте уровнем уверенности «Вероятно».

/** Системы по имени слоя (турецкая, английская, русская практика). Порядок важен. */
export const SYSTEMS = [
  { id: 'T4', name: 'Т4 — циркуляция ГВС', kind: 'circ', re: /SIRK|CIRC|ЦИРК|RECIRC|(^|[^A-Z])T4([^0-9]|$)|Т4/i },
  { id: 'T3', name: 'Т3 — горячая вода (подача)', kind: 'hot', re: /SICAK|SICAKSU|DHW|HOT.?W|ГВС|ГОРЯЧ|(^|[^A-Z])T3([^0-9]|$)|Т3/i },
  { id: 'B1', name: 'В1 — холодная вода', kind: 'cold', re: /SOGUK|SOĞUK|SOGSU|SOĞSU|COLD|ХВС|ХОЛОД|POTABLE|(^|[^A-Z])B1([^0-9]|$)|В1/i },
  { id: 'T1', name: 'Т1 — теплоснабжение, подача', kind: 'heat-s', re: /GIDIS|GİDİŞ|SUPPLY|ПОДАЧ|(^|[^A-Z])T1([^0-9]|$)|Т1/i },
  { id: 'T2', name: 'Т2 — теплоснабжение, обратка', kind: 'heat-r', re: /DONUS|DÖNÜŞ|RETURN|ОБРАТ|(^|[^A-Z])T2([^0-9]|$)|Т2/i },
  { id: 'B2', name: 'В2 — противопожарный водопровод', kind: 'fire', re: /YANGIN|FIRE|SPRINK|ПОЖАР|ПТ|(^|[^A-Z])B2([^0-9]|$)|В2/i },
];

/** Слои, которые НЕ являются трубопроводами, даже если похожи по имени. */
export const NOT_PIPE = /YAZ|TEXT|TXT|NOT|CAP|HATYAZI|KOLYAZ|ИЗОЛ|IZOLASYON|INSUL|VANA|VALVE|KOLON|RISER|СТОЯК|CHZ|ÇIZ|SEMBOL|SYMBOL|LEGEND|TYB|DIM|ARITMA|KOLLEKTOR|YONOK|ARROW/i;

export const LAYER_ROLES = {
  riser: /KOLON|RISER|СТОЯК/i,
  valve: /VANA|VALVE|АРМАТ|КРАН|ЗАДВ/i,
  fixture: /BATARYA|ARMATUR|FIXTURE|ПРИБОР|SIHCHZ|ISICHZ|CHZ|YNGCHZ|YANCHZ|EQUIP|ОБОРУД|KOLLEKTOR|ARITMA|LMEN|RADYATOR|IZGR|IZGARA/i,
  insulation: /IZOLASYON|INSUL|ИЗОЛ/i,
  load: /TYB|LOAD|НАГРУЗ|YUK|YÜK/i,
  architecture: /^MIM_|^A-|^AR[-_]|АРХ|^0-|DUVAR|WALL|Kapı|DOOR/i,
};

// Внутренние диаметры, мм.
export const STEEL_ID = { 10: 12.6, 15: 16.0, 20: 21.6, 25: 27.2, 32: 35.9, 40: 41.8, 50: 53.0, 65: 68.8, 80: 80.8, 100: 105.3, 125: 130.0, 150: 155.4, 200: 207.3, 250: 260.4 };
// PP-R PN20 (SDR 6): наружный диаметр → внутренний
export const PPR_ID = { 16: 10.6, 20: 13.2, 25: 16.6, 32: 21.2, 40: 26.6, 50: 33.2, 63: 42.0, 75: 50.0, 90: 60.0, 110: 73.2 };
export const PPR_SIZES = Object.keys(PPR_ID).map(Number);
export const STEEL_SIZES = Object.keys(STEEL_ID).map(Number);

// EN 806-3, табл. 3 (сталь оцинкованная): максимальная нагрузка в LU для DN.
export const EN806_STEEL_MAX_LU = [
  { dn: 15, id: 16.0, lu: 6 }, { dn: 20, id: 21.6, lu: 16 }, { dn: 25, id: 27.2, lu: 40 },
  { dn: 32, id: 35.9, lu: 160 }, { dn: 40, id: 41.8, lu: 300 }, { dn: 50, id: 53.0, lu: 600 },
  { dn: 65, id: 68.8, lu: 1600 },
];

/** Допустимая нагрузка (LU) для внутреннего диаметра: лог-интерполяция по таблице EN 806-3. */
export function maxLuForId(id) {
  const t = EN806_STEEL_MAX_LU;
  if (id <= t[0].id) {
    const k = Math.log(t[1].lu / t[0].lu) / Math.log(t[1].id / t[0].id);
    return t[0].lu * Math.pow(id / t[0].id, k);
  }
  for (let i = 1; i < t.length; i++) {
    if (id <= t[i].id) {
      const k = Math.log(t[i].lu / t[i - 1].lu) / Math.log(t[i].id / t[i - 1].id);
      return t[i - 1].lu * Math.pow(id / t[i - 1].id, k);
    }
  }
  return Infinity;
}

export function innerDiameter(d, material) {
  if (material === 'ppr') return PPR_ID[d] ?? d * 0.66;
  return STEEL_ID[d] ?? d;
}

/** Литров на метр трубы. */
export function litresPerMetre(d, material) {
  const id = innerDiameter(d, material) / 1000;
  return (Math.PI * id * id) / 4 * 1000;
}

export const MATERIAL_HINTS = [
  { material: 'steel', re: /GALVAN|ОЦИНК|STEEL|ÇELİK|CELIK|СТАЛЬ|ВГП/i },
  { material: 'ppr', re: /PPR|PP-R|PLAST|ПЛАСТИК|ПОЛИПРОП|ПП-Р|PE-X|PEX|METAL.?PLAST/i },
];

/** Распознавание диаметра в подписи. Возвращает массив чисел (для «Ø25-Ø20-Ø15» — три). */
export function parseDiameters(str) {
  const out = [];
  // «d» засчитываем только строчной и в форме «d=20»/«d20 мм» не в составе обозначений вроде D10 (двери)
  const re = /(?:[Øø⌀]|\bDN|\bДу|\bd=|(?<![A-Za-zА-Яа-я])d(?=\d{2,3}\b))\s*(\d{2,3})(?:\s*[x×х]\s*[\d.,]+)?/g;
  let m;
  while ((m = re.exec(str))) out.push(Number(m[1]));
  return out;
}

/** «34-23,5» → {cold: 34, hot: 23.5}; «45,25» → {cold: 45.25}. */
export function parseLoadUnits(str) {
  const s = String(str).trim().replace(/\s+/g, '');
  const m = /^(\d+(?:[.,]\d+)?)(?:-(\d+(?:[.,]\d+)?))?$/.exec(s);
  if (!m) return null;
  const n = (v) => (v === undefined ? undefined : Number(v.replace(',', '.')));
  return { cold: n(m[1]), hot: n(m[2]) };
}

/** Марки оборудования: префикс → ожидаемые слова в наименовании. */
export const EQUIPMENT_PREFIX = [
  { prefix: /^SF$/, words: /kum|sand|песч|multimedia|filtr/i, name: 'песчаный (механический) фильтр' },
  { prefix: /^WS$/, words: /yum|soft|умягч/i, name: 'умягчитель' },
  { prefix: /^(CFS|ACF|CF)$/, words: /karbon|carbon|уголь|угол/i, name: 'угольный фильтр' },
  { prefix: /^ST$/, words: /tuz|salt|сол/i, name: 'солевой бак' },
  { prefix: /^AT$/, words: /akü|aku|accum|storage|накоп|аккум/i, name: 'бак-аккумулятор' },
  { prefix: /^(ET|PT)$/, words: /genle|expan|pressure|расшир|мембр|hidrofor|booster/i, name: 'расширительный/напорный бак' },
  { prefix: /^(PWBS|BS)$/, words: /hidrofor|booster|повыс|насос/i, name: 'насосная станция' },
  { prefix: /^(UV|UVS)$/, words: /uv|ультраф/i, name: 'УФ-стерилизатор' },
];

/** Типичные ошибки русской терминологии в переводных проектах ВК/ОВ. */
export const TERMINOLOGY = [
  { re: /ЦИРКУЛЯЧ/i, fix: 'ЦИРКУЛЯЦИЯ', why: 'орфографическая ошибка (ч вместо ц) в обозначении системы Т4' },
  { re: /ЗАДВИЖКА\s+ШАРНИРН/i, fix: 'КРАН ШАРОВОЙ', why: 'ball valve — это кран шаровой; задвижка — другой тип арматуры (клиновая/шиберная), «шарнирная» — неверный перевод' },
  { re: /ВОДОХРАНИ[ЛД]ИЩ/i, fix: 'РЕЗЕРВУАР (БАК) ЗАПАСА ВОДЫ', why: '«водохранилище» — гидротехническое сооружение; для su deposu / water tank корректно «резервуар запаса воды»' },
  { re: /ВОДОХРАНИДИЩ/i, fix: 'ВОДОХРАНИЛИЩЕ → РЕЗЕРВУАР', why: 'опечатка «водохранидище»' },
  { re: /ОЦИНКОВАННА`|ПЛАСТИКОВА`/i, fix: '—', why: 'символ «`» не перекодирован: текст набран под шрифт cyrillic.shx' },
];
