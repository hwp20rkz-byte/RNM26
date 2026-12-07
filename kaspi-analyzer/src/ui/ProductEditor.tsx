import { Currency, DeliveryMode, Product, unitEconomics } from "../core/economics";
import { money, pct } from "../core/format";
import { skuFromUrl } from "../kaspi/parse";
import { useStore } from "../store";
import { NumField, SelectField, StatusBadge, Switch, TextField, marginStatus } from "./common";

const DELIVERY: { value: DeliveryMode; label: string }[] = [
  { value: "kaspi_city", label: "Kaspi Доставка — по городу" },
  { value: "kaspi_kz", label: "Kaspi Доставка — по Казахстану" },
  { value: "kaspi_express", label: "Kaspi Express" },
  { value: "own", label: "Своя доставка" },
  { value: "pickup", label: "Самовывоз / постамат продавца" },
];

const CURRENCIES: { value: Currency; label: string }[] = [
  { value: "KZT", label: "₸ тенге" },
  { value: "CNY", label: "¥ юань" },
  { value: "USD", label: "$ доллар" },
  { value: "RUB", label: "₽ рубль" },
  { value: "EUR", label: "€ евро" },
];

export function ProductEditor({ product }: { product: Product }) {
  const { settings, upsertProduct } = useStore();
  const set = (patch: Partial<Product>) => upsertProduct({ ...product, ...patch });
  const ue = unitEconomics(product, settings.tariffs, settings.tax);
  const st = marginStatus(ue.margin, settings.targetMargin);
  const cats = settings.tariffs.categories.map((c) => ({ value: c.id, label: `${c.name} — ${String(c.rate).replace(".", ",")}%` }));

  return (
    <>
      <section className="card stack">
        <h2>Товар</h2>
        <TextField label="Название" value={product.name} onChange={(name) => set({ name })} placeholder="Например, термокружка 500 мл" />
        <SelectField label="Категория Kaspi (комиссия без НДС)" value={product.categoryId} options={cats} onChange={(categoryId) => set({ categoryId })} />
        <TextField
          label="Ссылка на карточку Kaspi"
          value={product.kaspiUrl ?? ""}
          onChange={(kaspiUrl) => set({ kaspiUrl, kaspiSku: skuFromUrl(kaspiUrl) ?? product.kaspiSku })}
          placeholder="https://kaspi.kz/shop/p/..."
          hint="Нужна для анализа рынка: конкуренты, цены, отзывы, спрос"
        />
        <TextField label="Ваш артикул в Kaspi MC" value={product.merchantSku ?? ""} onChange={(merchantSku) => set({ merchantSku })} hint="Для сверки с реальными заказами из Merchant API" />
      </section>

      <section className="card stack">
        <h2>Цена и закупка</h2>
        <NumField label="Цена продажи на Kaspi" suffix="₸" value={product.price} onChange={(price) => set({ price })} />
        <div className="grid2">
          <NumField label="Закупка за ед." value={product.costPrice} onChange={(costPrice) => set({ costPrice })} />
          <SelectField label="Валюта" value={product.costCurrency} options={CURRENCIES} onChange={(costCurrency) => set({ costCurrency, fxRate: costCurrency === "KZT" ? 1 : product.fxRate })} />
        </div>
        {product.costCurrency !== "KZT" && (
          <NumField label="Курс к тенге" value={product.fxRate} onChange={(fxRate) => set({ fxRate })} hint="Сколько тенге за 1 единицу валюты, с учётом комиссии за перевод" />
        )}
        <NumField label="Карго, таможня, сертификация на ед." suffix="₸" value={product.importPerUnit} onChange={(importPerUnit) => set({ importPerUnit })} />
        <Switch label="Закупка с НДС (есть счёт-фактура)" checked={product.purchaseWithVat} onChange={(purchaseWithVat) => set({ purchaseWithVat })} hint="Влияет на расчёт, только если вы плательщик НДС" />
      </section>

      <section className="card stack">
        <h2>Логистика</h2>
        <SelectField label="Способ доставки" value={product.deliveryMode} options={DELIVERY} onChange={(deliveryMode) => set({ deliveryMode })} />
        <div className="grid2">
          <NumField label="Вес ед. с упаковкой" suffix="кг" value={product.weightKg} onChange={(weightKg) => set({ weightKg })} />
          <NumField label="Штук в заказе" value={product.unitsPerOrder} onChange={(unitsPerOrder) => set({ unitsPerOrder })} />
        </div>
        {product.deliveryMode === "own" && (
          <NumField label="Своя доставка за заказ" suffix="₸" value={product.ownDeliveryCost} onChange={(ownDeliveryCost) => set({ ownDeliveryCost })} />
        )}
        <div className="grid2">
          <NumField label="Упаковка на ед." suffix="₸" value={product.packaging} onChange={(packaging) => set({ packaging })} />
          <NumField label="Прочие на ед." suffix="₸" value={product.otherPerUnit} onChange={(otherPerUnit) => set({ otherPerUnit })} hint="Фулфилмент, хранение" />
        </div>
        {ue.deliveryPerOrder > 0 && (
          <p className="hint">Тариф за заказ: {money(ue.deliveryPerOrder)} без НДС, {money(ue.deliveryPerOrder * (1 + settings.tariffs.vatRate / 100))} с НДС</p>
        )}
      </section>

      <section className="card stack">
        <h2>Реклама, возвраты, рассрочка</h2>
        <div className="grid2">
          <NumField label="Реклама (ДРР)" suffix="% выручки" value={product.adsPercent} onChange={(adsPercent) => set({ adsPercent })} />
          <NumField label="Реклама фикс." suffix="₸/мес" value={product.adsMonthly} onChange={(adsMonthly) => set({ adsMonthly })} />
        </div>
        <div className="grid2">
          <NumField label="Возвраты" suffix="%" value={product.returnRate} onChange={(returnRate) => set({ returnRate })} />
          <NumField label="Расход на возврат" suffix="₸" value={product.returnCost} onChange={(returnCost) => set({ returnCost })} />
        </div>
        <NumField label="Списание возвращённого" suffix="%" value={product.writeOffShare} onChange={(writeOffShare) => set({ writeOffShare })} hint="Какая часть возвратов не продаётся повторно" />
        <NumField
          label="Продажи в рассрочку 0-0-24"
          suffix="%"
          value={product.installment24Share}
          onChange={(installment24Share) => set({ installment24Share })}
          hint={`Комиссия при 0-0-24 — ${String(settings.tariffs.installment24Rate).replace(".", ",")}% без НДС; Kaspi Red и рассрочка до 0-0-12 — по ставке категории`}
        />
        <NumField
          label="Своя ставка комиссии (если отличается)"
          suffix="% без НДС"
          value={product.commissionOverride ?? 0}
          onChange={(v) => set({ commissionOverride: v > 0 ? v : null })}
          hint="0 — брать ставку категории"
        />
      </section>

      <section className="card stack">
        <h2>План продаж</h2>
        <NumField label="Продаж в месяц" suffix="шт" value={product.salesPerMonth} onChange={(salesPerMonth) => set({ salesPerMonth })} hint="Оцените спрос в карточке товара → «Данные рынка»" />
      </section>

      <section className="card" style={{ position: "sticky", bottom: 0 }} aria-live="polite">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <div>
            <div className="small muted">Чистая прибыль с продажи</div>
            <div className="hero" style={{ fontSize: "var(--fs-lg)" }}>{money(ue.netProfit)}</div>
          </div>
          <StatusBadge status={st.status}>{st.label} · {pct(ue.margin)}</StatusBadge>
        </div>
      </section>
    </>
  );
}
