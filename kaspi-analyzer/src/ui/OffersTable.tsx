import { int, money } from "../core/format";
import { merchantUrl } from "./ReviewsPanel";

export interface OfferRow {
  merchantName: string | null;
  merchantId: string | null;
  price: number | null;
  deliveryLabel: string;
  merchantRating: number | null;
  merchantReviews?: number | null;
}

/** Продавцы: бейдж «Лучшая цена» и переплата к минимуму (+3 000 ₸, +12%), ссылка на магазин. */
export function OffersTable({ offers, myShopName, limit = 30 }: { offers: OfferRow[]; myShopName?: string; limit?: number }) {
  const prices = offers.map((o) => o.price).filter((p): p is number => typeof p === "number" && p > 0);
  const min = prices.length ? Math.min(...prices) : null;
  const own = (myShopName ?? "").trim().toLowerCase();
  return (
    <div className="scroll-x">
      <table className="t">
        <thead><tr><th>Продавец</th><th className="n">Цена</th><th>Доставка</th></tr></thead>
        <tbody>
          {offers.slice(0, limit).map((o, i) => {
            const diff = min != null && o.price != null ? o.price - min : null;
            const mine = own && (o.merchantName ?? "").toLowerCase() === own;
            return (
              <tr key={i} style={mine ? { fontWeight: 700 } : undefined}>
                <td>
                  {o.merchantId ? <a href={merchantUrl(o.merchantId)} target="_blank" rel="noreferrer">{o.merchantName ?? o.merchantId}</a> : (o.merchantName ?? "—")}
                  {mine && <span className="small"> (вы)</span>}
                  {o.merchantRating ? <span className="muted small"> · {o.merchantRating}{o.merchantReviews ? ` (${int(o.merchantReviews)})` : ""}</span> : null}
                </td>
                <td className="n">
                  {money(o.price)}
                  <div className="small" style={{ color: diff === 0 ? "var(--good)" : "var(--text-muted)" }}>
                    {diff === 0 ? "✓ лучшая цена" : diff != null && min ? `+${money(diff)} (+${Math.round((diff / min) * 100)}%)` : ""}
                  </div>
                </td>
                <td className="small">{o.deliveryLabel}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}
