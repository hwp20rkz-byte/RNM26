import { useState } from "react";
import { dateTime, int, pct } from "../core/format";
import { Review, ReviewStats, buildReviewStats } from "../core/reviews";
import { Location, fetchReviews } from "../kaspi/client";
import { Busy, Callout, Kpi, Segmented } from "./common";
import { PhotoGrid, photosOf } from "./Gallery";
import { IconExternal } from "./icons";

export const merchantUrl = (code: string) => `https://kaspi.kz/shop/info/merchant/${encodeURIComponent(code)}/address-tab/`;

type View = "summary" | "photos" | "negative";

/**
 * Отзывы из API Kaspi: спрос по датам, кто реально продаёт (магазин в отзыве), жалобы, фото покупателей.
 * Сводка (stats) сохраняется в товаре, сами отзывы и фото — только в памяти экрана.
 */
export function ReviewsPanel({
  sku,
  productUrl,
  location,
  stats,
  onStats,
  myShopName,
}: {
  sku: string;
  productUrl?: string;
  location: Location;
  stats: ReviewStats | null | undefined;
  onStats?: (s: ReviewStats) => void;
  myShopName?: string;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [photoReviews, setPhotoReviews] = useState<Review[] | null>(null);
  const [local, setLocal] = useState<ReviewStats | null>(null);
  const [view, setView] = useState<View>("summary");
  const s = local ?? stats ?? null;

  const load = async () => {
    setError(null);
    try {
      const res = await fetchReviews(sku, location, { maxPages: 8, productUrl }, setBusy);
      setReviews(res.reviews);
      const st = buildReviewStats(res.reviews, { now: new Date(), complete: res.complete, summaryStars: res.summaryStars, totalPhotos: res.totalPhotos });
      setLocal(st);
      onStats?.(st);
      if (!res.reviews.length) setError("У карточки нет отзывов или Kaspi не отдал их.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const loadPhotos = async () => {
    setView("photos");
    if (photoReviews) return;
    setError(null);
    try {
      const res = await fetchReviews(sku, location, { filter: "PICTURE", maxPages: 3, productUrl }, setBusy);
      setPhotoReviews(res.reviews);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const stars = s ? ([5, 4, 3, 2, 1] as const).map((k) => ({ k, n: s.stars[k] })) : [];
  const starTotal = stars.reduce((a, b) => a + b.n, 0);
  const maxMonth = s ? Math.max(1, ...s.monthly.map((m) => m.count)) : 1;
  const negatives = (reviews ?? []).filter((r) => r.rating > 0 && r.rating <= 3);
  const own = (myShopName ?? "").trim().toLowerCase();

  return (
    <div className="stack">
      <div className="btn-row">
        <button className="btn" onClick={load} disabled={!!busy}>{s ? "Обновить отзывы" : "Анализ отзывов"}</button>
        <button className="btn ghost" onClick={loadPhotos} disabled={!!busy}>Фото покупателей</button>
      </div>
      {busy && <Busy text={busy} />}
      {error && <Callout status="critical">{error}</Callout>}

      {s && (
        <>
          <p className="small muted" style={{ margin: 0 }}>
            Загружено {int(s.loaded)} свежих отзывов{s.complete ? " (все)" : ""} · {dateTime(s.fetchedAt)}
            {s.velocity.oldest && ` · с ${s.velocity.oldest.split("-").reverse().join(".")}`}
          </p>
          <Segmented<View>
            label="Раздел отзывов"
            value={view}
            onChange={(v) => (v === "photos" ? void loadPhotos() : setView(v))}
            options={[
              { value: "summary", label: "Сводка" },
              { value: "negative", label: "Жалобы" },
              { value: "photos", label: "Фото" },
            ]}
          />
        </>
      )}

      {s && view === "summary" && (
        <>
          <div className="kpis">
            <Kpi label="Отзывов в месяц" value={(Math.round(s.velocity.perMonth * 10) / 10).toLocaleString("ru-RU")} sub={`по датам за ${s.velocity.windowDays} дн.${s.velocity.lowerBound ? ", не меньше" : ""}`} />
            <Kpi label="За 30 дней" value={int(s.velocity.last30)} sub={`за 90 дней: ${int(s.velocity.last90)}`} />
            <Kpi label="Негатив (1–3★)" value={pct(s.negativeShare * 100)} sub="среди загруженных" />
            <Kpi label="Фото покупателей" value={s.totalPhotos != null ? int(s.totalPhotos) : "—"} />
          </div>

          <div>
            <h3>Отзывы по месяцам</h3>
            <div className="vbars" role="img" aria-label="Количество отзывов по месяцам за год">
              {s.monthly.map((m) => (
                <div key={m.month} className={`bar${m.count ? "" : " zero"}`} style={{ height: `${(m.count / maxMonth) * 100}%` }} title={`${m.month}: ${m.count}`} />
              ))}
            </div>
            <div className="vlabels">{s.monthly.map((m) => <span key={m.month}>{m.label}</span>)}</div>
            <p className="hint">
              Рост столбцов — спрос растёт, падение — карточка выдыхается.
              {!s.complete && " Ранние месяцы могут быть неполными: загружены только свежие отзывы."}
            </p>
          </div>

          <div>
            <h3>Оценки{s.starsFromSummary ? "" : " (по загруженным)"}</h3>
            {stars.map(({ k, n }) => (
              <div className="hbar" key={k}>
                <span>{k}★</span>
                <div className="track"><div className="fill" style={{ width: `${starTotal ? (n / starTotal) * 100 : 0}%` }} /></div>
                <span className="num small">{int(n)}</span>
              </div>
            ))}
          </div>

          {s.merchants.length > 0 && (
            <div>
              <h3>Кто реально продаёт — по отзывам за 90 дней</h3>
              <div className="scroll-x">
                <table className="t">
                  <thead><tr><th>Магазин</th><th className="n">Отзывов</th><th className="n">Доля</th><th className="n">Ср. ★</th></tr></thead>
                  <tbody>
                    {s.merchants.map((m) => (
                      <tr key={m.code ?? m.name} style={own && m.name.toLowerCase() === own ? { fontWeight: 700 } : undefined}>
                        <td>
                          {m.code ? <a href={merchantUrl(m.code)} target="_blank" rel="noreferrer">{m.name}</a> : m.name}
                        </td>
                        <td className="n">{m.reviews}</td>
                        <td className="n">{pct(m.share * 100)}</td>
                        <td className="n">{m.avgRating.toFixed(1).replace(".", ",")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="hint">Отзыв на Kaspi оставляют после покупки у конкретного магазина, поэтому доля отзывов ≈ доля продаж. Сравнивайте с ценами в таблице продавцов: лидер по отзывам не всегда самый дешёвый.</p>
            </div>
          )}
        </>
      )}

      {s && view === "negative" && (
        <>
          {s.themes.length === 0 ? (
            <Callout status="good">Повторяющихся жалоб в загруженных отзывах нет.</Callout>
          ) : (
            s.themes.map((t) => (
              <div key={t.key}>
                <div className="hbar">
                  <span>{t.label}</span>
                  <div className="track"><div className="fill" style={{ width: `${t.share * 100}%` }} /></div>
                  <span className="num small">{t.count}</span>
                </div>
                {t.quotes.map((q, i) => <p className="quote" key={i}>«{q}»</p>)}
              </div>
            ))
          )}
          {negatives.length > 0 && (
            <details>
              <summary className="small">Все негативные отзывы · {negatives.length}</summary>
              <ul className="list">
                {negatives.slice(0, 60).map((r) => (
                  <li key={r.id} className="row" style={{ display: "block" }}>
                    <div className="small"><b>{"★".repeat(Math.round(r.rating))}</b> {r.author}{r.date ? ` · ${r.date.split("-").reverse().join(".")}` : ""}{r.merchantName ? ` · ${r.merchantName}` : ""}</div>
                    <div className="small">{[r.minus && `− ${r.minus}`, r.text, r.plus && `+ ${r.plus}`].filter(Boolean).join(" · ")}</div>
                  </li>
                ))}
              </ul>
            </details>
          )}
          <p className="hint">Жалобы — подсказка для закупки: что проверить у поставщика, что написать в карточке, какой процент возвратов заложить.</p>
        </>
      )}

      {view === "photos" && photoReviews && (
        photoReviews.length ? (
          <PhotoGrid photos={photosOf(photoReviews)} />
        ) : (
          <Callout status="info">Фото покупателей нет.</Callout>
        )
      )}
      {!s && view === "photos" && !photoReviews && !busy && null}
      {productUrl && (
        <a className="small" href={`${productUrl}#reviews`} target="_blank" rel="noreferrer"><IconExternal width={14} height={14} /> Отзывы на kaspi.kz</a>
      )}
    </div>
  );
}
