import { DEFAULT_TAX, FixedCost, TaxRegime } from "../core/economics";
import { money } from "../core/format";
import { DEFAULT_TARIFFS, Tariffs } from "../core/tariffs";
import { CITIES } from "../kaspi/client";
import { DEFAULT_SETTINGS, mergeSettings, useStore } from "../store";
import { Callout, NumField, SelectField, Switch, TextField } from "./common";
import { pickFile, shareText } from "./files";
import { IconPlus, IconShare, IconTrash } from "./icons";

const REGIMES: { value: TaxRegime; label: string }[] = [
  { value: "simplified", label: "Упрощёнка (% от дохода)" },
  { value: "ip_our", label: "ИП на ОУР (ИПН)" },
  { value: "too_our", label: "ТОО на ОУР (КПН)" },
  { value: "none", label: "Без налога на доход" },
];

export function SettingsScreen() {
  const { settings, updateSettings, products, replaceAll } = useStore();
  const { tax, tariffs } = settings;
  const setTax = (patch: Partial<typeof tax>) => updateSettings({ tax: { ...tax, ...patch } });
  const setTariffs = (patch: Partial<Tariffs>) => updateSettings({ tariffs: { ...tariffs, ...patch } });
  const fixedTotal = settings.fixedCosts.reduce((s, f) => s + f.amount, 0);

  const setFixed = (list: FixedCost[]) => updateSettings({ fixedCosts: list });
  const cityOptions = [...CITIES.map((c) => ({ value: c.cityCode, label: c.cityName })), ...(CITIES.some((c) => c.cityCode === settings.location.cityCode) ? [] : [{ value: settings.location.cityCode, label: settings.location.cityName }])];

  return (
    <>
      <section className="card stack">
        <h2>Налоги</h2>
        <SelectField label="Режим налогообложения" value={tax.regime} options={REGIMES} onChange={(regime) => setTax({ regime })} />
        {tax.regime === "simplified" && (
          <NumField label="Ставка упрощёнки" suffix="%" value={tax.simplifiedRate} onChange={(simplifiedRate) => setTax({ simplifiedRate })} hint="С 2026 г. базовая 4%, маслихат может изменить на ±50% (2–6%)" />
        )}
        {tax.regime === "ip_our" && <NumField label="ИПН" suffix="%" value={tax.ipRate} onChange={(ipRate) => setTax({ ipRate })} />}
        {tax.regime === "too_our" && <NumField label="КПН" suffix="%" value={tax.tooRate} onChange={(tooRate) => setTax({ tooRate })} />}
        <Switch
          label="Я плательщик НДС"
          checked={tax.vatPayer}
          onChange={(vatPayer) => setTax({ vatPayer })}
          hint="Выделяет НДС из цены продажи и зачитывает НДС с комиссии и доставки Kaspi. Порог постановки на учёт с 2026 г. — 10 000 МРП в год."
        />
        <NumField label="Целевая маржа" suffix="%" value={settings.targetMargin} onChange={(targetMargin) => updateSettings({ targetMargin })} />
      </section>

      <section className="card stack">
        <h2>Постоянные расходы в месяц</h2>
        <p className="small muted" style={{ margin: 0 }}>Аренда, зарплаты, бухгалтер, соцплатежи ИП, сервисы. Распределяются по товарам пропорционально выручке.</p>
        {settings.fixedCosts.map((f, i) => (
          <div key={f.id} style={{ display: "grid", gridTemplateColumns: "1fr 120px auto", gap: 8, alignItems: "end" }}>
            <TextField label="Статья" value={f.name} onChange={(name) => setFixed(settings.fixedCosts.map((x, j) => (j === i ? { ...x, name } : x)))} />
            <NumField label="₸/мес" value={f.amount} onChange={(amount) => setFixed(settings.fixedCosts.map((x, j) => (j === i ? { ...x, amount } : x)))} />
            <button className="icon-btn" aria-label="Удалить статью" onClick={() => setFixed(settings.fixedCosts.filter((_, j) => j !== i))}><IconTrash /></button>
          </div>
        ))}
        <button className="btn ghost" onClick={() => setFixed([...settings.fixedCosts, { id: `f_${Date.now()}`, name: "", amount: 0 }])}><IconPlus /> Добавить статью</button>
        <p className="small"><b>Итого: {money(fixedTotal)}</b> в месяц</p>
      </section>

      <section className="card stack">
        <h2>Город и магазин</h2>
        <SelectField
          label="Город для цен и доставки"
          value={settings.location.cityCode}
          options={cityOptions}
          onChange={(code) => {
            const c = CITIES.find((x) => x.cityCode === code);
            if (c) updateSettings({ location: c });
          }}
        />
        <TextField label="Код города Kaspi (если вашего нет в списке)" value={settings.location.cityCode} onChange={(cityCode) => updateSettings({ location: { ...settings.location, cityCode: cityCode.replace(/\D/g, ""), cityName: CITIES.find((c) => c.cityCode === cityCode)?.cityName ?? `Код ${cityCode}`, zone: CITIES.find((c) => c.cityCode === cityCode)?.zone ?? null } })} hint="Параметр c= в ссылке kaspi.kz. Точный адрес не нужен и не сохраняется." />
        <TextField label="Название вашего магазина на Kaspi" value={settings.shopName} onChange={(shopName) => updateSettings({ shopName })} hint="Чтобы не считать себя конкурентом в списке продавцов" />
      </section>

      <section className="card stack">
        <h2>Оценка спроса</h2>
        <NumField label="Доля покупателей, оставляющих отзыв" suffix="%" value={settings.demand.reviewRate} onChange={(reviewRate) => updateSettings({ demand: { ...settings.demand, reviewRate } })} hint="Типично 3–10%. Чем меньше значение, тем выше оценка продаж" />
        <NumField label="Возраст карточки по умолчанию" suffix="мес" value={settings.demand.defaultAgeMonths} onChange={(defaultAgeMonths) => updateSettings({ demand: { ...settings.demand, defaultAgeMonths } })} hint="Используется, пока нет истории снимков. Обновляйте рынок раз в неделю — оценка перейдёт на прирост отзывов" />
      </section>

      <section className="card stack">
        <h2>Kaspi Merchant API</h2>
        <TextField label="Токен API" type="password" value={settings.merchantToken} onChange={(merchantToken) => updateSettings({ merchantToken: merchantToken.trim() })} hint="Kaspi MC → Настройки → Токен API. Хранится только на этом телефоне, отправляется только на kaspi.kz" />
      </section>

      <section className="card stack">
        <h2>Тарифы Kaspi</h2>
        <Callout status="warning">
          Ставки по умолчанию — {tariffs.version}, собраны из Kaspi Гида и открытых источников. Kaspi меняет их без предупреждения: сверьте с кабинетом Kaspi MC и поправьте здесь. Значения со знаком «≈» в таблице доставки не подтверждены официальной таблицей.
        </Callout>
        <NumField label="НДС на услуги Kaspi" suffix="%" value={tariffs.vatRate} onChange={(vatRate) => setTariffs({ vatRate })} />
        <NumField label="Комиссия при рассрочке 0-0-24" suffix="% без НДС" value={tariffs.installment24Rate} onChange={(installment24Rate) => setTariffs({ installment24Rate })} />
        <h3>Комиссия по категориям, % без НДС</h3>
        {tariffs.categories.map((c, i) => (
          <NumField key={c.id} label={c.name} value={c.rate} hint={c.note} onChange={(rate) => setTariffs({ categories: tariffs.categories.map((x, j) => (j === i ? { ...x, rate } : x)) })} />
        ))}
        <h3>Kaspi Доставка до {money(tariffs.sumThreshold)} — по сумме заказа, ₸ без НДС</h3>
        <TariffGrid
          rows={tariffs.deliveryBySum.map((r, i) => ({ label: `до ${money(r.maxSum)}${i > 0 ? ` (от ${money(tariffs.deliveryBySum[i - 1].maxSum)})` : ""}`, city: r.city, kz: r.kz, express: r.express }))}
          onChange={(i, k, v) => setTariffs({ deliveryBySum: tariffs.deliveryBySum.map((r, j) => (j === i ? { ...r, [k]: v } : r)) })}
        />
        <h3>От {money(tariffs.sumThreshold)} — по весу заказа, ₸ без НДС</h3>
        <TariffGrid
          rows={tariffs.deliveryByWeight.map((r, i) => ({ label: `${r.estimated ? "≈ " : ""}${Number.isFinite(r.maxKg) ? `до ${r.maxKg} кг` : `свыше ${tariffs.deliveryByWeight[i - 1]?.maxKg ?? 0} кг`}`, city: r.city, kz: r.kz, express: r.express }))}
          onChange={(i, k, v) => setTariffs({ deliveryByWeight: tariffs.deliveryByWeight.map((r, j) => (j === i ? { ...r, [k]: v, estimated: false } : r)) })}
        />
        <button className="btn danger" onClick={() => confirm("Вернуть тарифы по умолчанию?") && updateSettings({ tariffs: DEFAULT_TARIFFS, tax: { ...DEFAULT_TAX, ...tax } })}>Сбросить тарифы</button>
      </section>

      <section className="card stack">
        <h2>Данные</h2>
        <div className="btn-row">
          <button className="btn ghost" onClick={() => shareText(`kaspi-analyzer-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ version: 1, products, settings: { ...settings, merchantToken: "" } }, null, 2), "application/json")}>
            <IconShare /> Резервная копия
          </button>
          <button
            className="btn ghost"
            onClick={async () => {
              const text = await pickFile("application/json,.json");
              if (!text) return;
              try {
                const data = JSON.parse(text);
                if (!Array.isArray(data.products)) throw new Error("нет списка товаров");
                if (confirm(`Заменить текущие данные: ${data.products.length} товаров?`)) {
                  replaceAll({ products: data.products, settings: mergeSettings({ ...data.settings, merchantToken: settings.merchantToken }) });
                }
              } catch (e) {
                alert(`Файл не подходит: ${(e as Error).message}`);
              }
            }}
          >
            Восстановить
          </button>
        </div>
        <button className="btn danger" onClick={() => confirm("Удалить все товары и настройки?") && replaceAll({ products: [], settings: DEFAULT_SETTINGS })}>Очистить всё</button>
        <p className="hint">Все данные хранятся только на телефоне. Токен API в резервную копию не попадает.</p>
      </section>

      <section className="card">
        <h2>О приложении</h2>
        <p className="small muted">
          Поиск, продавцы, сроки доставки и официальный QR работают по логике открытого скилла Kaspi-skill (MIT). Kaspi не публикует продажи:
          спрос оценивается по отзывам, точные цифры — только из ваших заказов через Merchant API. Приложение не связано с АО «Kaspi.kz».
        </p>
      </section>
    </>
  );
}

function TariffGrid({ rows, onChange }: { rows: { label: string; city: number; kz: number; express: number }[]; onChange: (i: number, k: "city" | "kz" | "express", v: number) => void }) {
  return (
    <div className="scroll-x">
      <table className="t">
        <thead><tr><th></th><th className="n">Город</th><th className="n">Казахстан</th><th className="n">Express</th></tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td className="small">{r.label}</td>
              {(["city", "kz", "express"] as const).map((k) => (
                <td key={k} className="n">
                  <input
                    aria-label={`${r.label} ${k}`}
                    inputMode="decimal"
                    defaultValue={String(r[k]).replace(".", ",")}
                    onBlur={(e) => {
                      const v = Number(e.target.value.replace(/\s/g, "").replace(",", "."));
                      if (Number.isFinite(v)) onChange(i, k, v);
                    }}
                    style={{ width: 84, minHeight: 40, textAlign: "right", border: "1px solid var(--border)", borderRadius: 8, padding: "0 8px" }}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
