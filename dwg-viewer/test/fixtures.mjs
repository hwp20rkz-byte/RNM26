// Синтетический чертёж: два слоя трубопроводов, подпись диаметра с выноской, стояк, разрыв трубы.
export function makeDb({ gap = 0, tags = [] } = {}) {
  const MS = 'MS';
  const ent = (type, layer, extra) => ({ type, layer, ownerBlockRecordSoftId: MS, colorIndex: 256, lineweight: 29, handle: String(Math.random()).slice(2, 8), ...extra });
  const line = (layer, x0, y0, x1, y1) => ent('LINE', layer, { startPoint: { x: x0, y: y0, z: 0 }, endPoint: { x: x1, y: y1, z: 0 } });
  const text = (layer, s, x, y, h = 300) => ent('TEXT', layer, { text: s, startPoint: { x, y, z: 0 }, textHeight: h, styleName: 'Standard', rotation: 0, xScale: 1 });
  const circle = (layer, x, y, r) => ent('CIRCLE', layer, { center: { x, y, z: 0 }, radius: r });
  const entities = [
    line('MEK_SOGUKSU', 0, 0, 10000, 0),
    line('MEK_SOGUKSU', 10000 + gap, 0, 20000, 0),
    line('MEK_SICAKSU', 0, 300, 20000, 300),
    line('MEK_SIRKULASYON', 0, 600, 20000, 600),
    // подпись диаметра: выноска с точками на трубах
    line('MEK_TCAP', 5000, 0, 5000, 1500),
    circle('MEK_TCAP', 5000, 0, 15),
    text('MEK_TCAP', 'Ø32', 5100, 1300),
    ...tags.flatMap(([tag, x, y]) => [circle('MEK_CHZNO', x, y, 500), text('MEK_CHZNO', tag, x - 200, y - 100, 150)]),
  ];
  return {
    header: { INSUNITS: 4 },
    tables: {
      LAYER: { entries: ['0', 'MEK_SOGUKSU', 'MEK_SICAKSU', 'MEK_SIRKULASYON', 'MEK_TCAP', 'MEK_CHZNO'].map((name, i) => ({ name, colorIndex: i + 1, lineType: 'Continuous', lineweight: -3, handle: `L${i}` })) },
      BLOCK_RECORD: { entries: [{ name: '*Model_Space', handle: MS }] },
      STYLE: { entries: [{ name: 'Standard', font: 'txt.shx' }] },
      LTYPE: { entries: [] },
    },
    objects: { LAYOUT: [] },
    entities,
  };
}
