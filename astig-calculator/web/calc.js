/*
 * Расчётное ядро ОптиКалк. Без DOM: подключается и в WebView (window.OptiCalc),
 * и в Node-тестах (module.exports).
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.OptiCalc = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var EPS = 1e-9;

  // Округление до сотых без «-0».
  function r2(x) {
    var v = Math.round(x * 100) / 100;
    return v === 0 ? 0 : v;
  }

  // Разбор ввода: допускает запятую, «−» (U+2212) и пробелы.
  function parseNum(text) {
    if (typeof text === 'number') return text;
    if (text == null) return NaN;
    var s = String(text).trim().replace(/\u2212/g, '-').replace(',', '.').replace(/\s+/g, '');
    if (s === '' || s === '-' || s === '+' || s === '.') return NaN;
    if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
    return parseFloat(s);
  }

  // Ось в диапазоне 1…180 (0° и 180° — одна и та же ось).
  function normAxis(a) {
    var v = Math.round(a) % 180;
    if (v <= 0) v += 180;
    return v;
  }

  // Правило транспозиции: ось ≤ 90 → +90, ось ≥ 91 → −90.
  function perpAxis(a) {
    var v = normAxis(a);
    return v <= 90 ? v + 90 : v - 90;
  }

  var LIMITS = {
    sph: { min: -30, max: 30 },
    cyl: { min: -10, max: 10 },
    axis: { min: 0, max: 180 }
  };

  function validateRx(rx) {
    var errors = {};
    if (!isFinite(rx.sph)) errors.sph = 'Введите число';
    else if (rx.sph < LIMITS.sph.min || rx.sph > LIMITS.sph.max) errors.sph = 'От −30 до +30 D';
    if (!isFinite(rx.cyl)) errors.cyl = 'Введите число';
    else if (rx.cyl < LIMITS.cyl.min || rx.cyl > LIMITS.cyl.max) errors.cyl = 'От −10 до +10 D';
    var needAxis = isFinite(rx.cyl) && Math.abs(rx.cyl) > EPS;
    if (!isFinite(rx.axis)) {
      if (needAxis) errors.axis = 'Укажите ось';
    } else if (rx.axis < LIMITS.axis.min || rx.axis > LIMITS.axis.max || Math.round(rx.axis) !== rx.axis) {
      errors.axis = 'Целое от 0 до 180°';
    }
    return errors;
  }

  /**
   * Транспозиция: та же линза, записанная с цилиндром противоположного знака.
   * sph' = sph + cyl; cyl' = −cyl; ось' = ось ± 90.
   */
  function transpose(rx) {
    if (Math.abs(rx.cyl) < EPS) {
      return { sph: r2(rx.sph), cyl: 0, axis: null, spherical: true };
    }
    return {
      sph: r2(rx.sph + rx.cyl),
      cyl: r2(-rx.cyl),
      axis: perpAxis(rx.axis),
      spherical: false
    };
  }

  function normalize(rx) {
    if (Math.abs(rx.cyl) < EPS) return { sph: r2(rx.sph), cyl: 0, axis: null, spherical: true };
    return { sph: r2(rx.sph), cyl: r2(rx.cyl), axis: normAxis(rx.axis), spherical: false };
  }

  function toMinusCyl(rx) {
    return rx.cyl > EPS ? transpose(rx) : normalize(rx);
  }

  function toPlusCyl(rx) {
    return rx.cyl < -EPS ? transpose(rx) : normalize(rx);
  }

  // Силы в главных сечениях («крест сил»).
  function meridians(rx) {
    if (Math.abs(rx.cyl) < EPS) return null;
    var a = normAxis(rx.axis);
    return [
      { axis: a, power: r2(rx.sph) },
      { axis: perpAxis(a), power: r2(rx.sph + rx.cyl) }
    ];
  }

  function sphericalEquivalent(rx) {
    return r2(rx.sph + rx.cyl / 2);
  }

  /**
   * Полный разбор рецепта одного глаза.
   */
  function analyzeRx(rx) {
    var errors = validateRx(rx);
    if (Object.keys(errors).length) return { ok: false, errors: errors };
    var input = normalize(rx);
    return {
      ok: true,
      errors: {},
      input: input,
      transposed: transpose(rx),
      minusCyl: toMinusCyl(rx),
      plusCyl: toPlusCyl(rx),
      meridians: meridians(rx),
      se: sphericalEquivalent(rx),
      inputForm: input.spherical ? 'sph' : (input.cyl < 0 ? 'minus' : 'plus')
    };
  }

  /* ---------------- Диаметр очковой линзы ---------------- */

  var BLANKS = [50, 55, 60, 65, 70, 75, 80, 85];

  var DIAM_LIMITS = {
    ed: { min: 30, max: 80 },
    dbl: { min: 8, max: 30 },
    pd: { min: 40, max: 80 },
    mpd: { min: 20, max: 40 },
    allowance: { min: 0, max: 6 }
  };

  /**
   * Минимальный диаметр заготовки:
   *   децентрация на глаз  d = (ED + DBL) / 2 − PD/2   (или − моно-PD глаза)
   *   минимальный диаметр  D = ED + 2·|d| + запас
   * При бинокулярном PD это то же самое, что 2·ED + DBL − PD + запас.
   *
   * p = { ed, dbl, pdMode: 'bino'|'mono', pd, pdR, pdL, allowance }
   */
  function lensDiameter(p) {
    var errors = {};
    function check(key, val, lim, msg) {
      if (!isFinite(val)) errors[key] = 'Введите число';
      else if (val < lim.min || val > lim.max) errors[key] = msg;
    }
    check('ed', p.ed, DIAM_LIMITS.ed, 'От 30 до 80 мм');
    check('dbl', p.dbl, DIAM_LIMITS.dbl, 'От 8 до 30 мм');
    check('allowance', p.allowance, DIAM_LIMITS.allowance, 'От 0 до 6 мм');
    if (p.pdMode === 'mono') {
      check('pdR', p.pdR, DIAM_LIMITS.mpd, 'От 20 до 40 мм');
      check('pdL', p.pdL, DIAM_LIMITS.mpd, 'От 20 до 40 мм');
    } else {
      check('pd', p.pd, DIAM_LIMITS.pd, 'От 40 до 80 мм');
    }
    if (Object.keys(errors).length) return { ok: false, errors: errors };

    var framePd = p.ed + p.dbl; // межцентровое расстояние оправы (по «боксу»)
    var halfFrame = framePd / 2;
    var monoR = p.pdMode === 'mono' ? p.pdR : p.pd / 2;
    var monoL = p.pdMode === 'mono' ? p.pdL : p.pd / 2;

    function eye(mono) {
      var dec = halfFrame - mono; // > 0 — центр смещается к носу
      var min = p.ed + 2 * Math.abs(dec) + p.allowance;
      var blank = null;
      for (var i = 0; i < BLANKS.length; i++) {
        if (BLANKS[i] + EPS >= min) { blank = BLANKS[i]; break; }
      }
      return {
        mono: r2(mono),
        decentration: r2(dec),
        direction: Math.abs(dec) < EPS ? 'none' : (dec > 0 ? 'in' : 'out'),
        minDiameter: r2(min),
        blank: blank
      };
    }

    var right = eye(monoR);
    var left = eye(monoL);
    var warnings = [];
    if (right.blank === null || left.blank === null) {
      warnings.push('Нужен диаметр больше 85 мм — подберите оправу с меньшим межцентровым расстоянием или линзы под заказ.');
    }
    var maxDec = Math.max(Math.abs(right.decentration), Math.abs(left.decentration));
    if (maxDec > 5) {
      warnings.push('Децентрация больше 5 мм: края плюсовых линз станут заметно толще. Лучше оправа с межцентровым расстоянием ближе к PD.');
    }

    return {
      ok: true,
      errors: {},
      framePd: r2(framePd),
      right: right,
      left: left,
      minDiameter: Math.max(right.minDiameter, left.minDiameter),
      warnings: warnings
    };
  }

  /* ---------------- Форматирование ---------------- */

  function fmtD(x) {
    var v = r2(x);
    var s = Math.abs(v).toFixed(2).replace('.', ',');
    if (v > 0) return '+' + s;
    if (v < 0) return '\u2212' + s;
    return s;
  }

  function fmtMm(x) {
    var v = r2(x);
    var s = (Math.round(v * 10) / 10).toString().replace('.', ',');
    return s.replace('-', '\u2212');
  }

  function fmtRx(rx) {
    if (rx.spherical) return 'Sph ' + fmtD(rx.sph);
    return 'Sph ' + fmtD(rx.sph) + ' Cyl ' + fmtD(rx.cyl) + ' Ax ' + rx.axis + '\u00b0';
  }

  return {
    parseNum: parseNum,
    normAxis: normAxis,
    perpAxis: perpAxis,
    validateRx: validateRx,
    transpose: transpose,
    toMinusCyl: toMinusCyl,
    toPlusCyl: toPlusCyl,
    meridians: meridians,
    sphericalEquivalent: sphericalEquivalent,
    analyzeRx: analyzeRx,
    lensDiameter: lensDiameter,
    fmtD: fmtD,
    fmtMm: fmtMm,
    fmtRx: fmtRx,
    BLANKS: BLANKS,
    LIMITS: LIMITS,
    DIAM_LIMITS: DIAM_LIMITS
  };
});
