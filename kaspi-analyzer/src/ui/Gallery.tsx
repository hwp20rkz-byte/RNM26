import { useEffect, useState } from "react";
import type { Review } from "../core/reviews";
import { IconBack, IconClose } from "./icons";

export interface Photo {
  small: string;
  large: string;
  review: Review;
}

export function photosOf(reviews: Review[]): Photo[] {
  return reviews.flatMap((r) =>
    r.images.filter((i) => i.small || i.large).map((i) => ({ small: (i.small ?? i.large)!, large: (i.large ?? i.small)!, review: r })),
  );
}

/** Сетка фото покупателей + полноэкранный просмотр: листание, зум, поворот, слайд-шоу. */
export function PhotoGrid({ photos, limit = 24 }: { photos: Photo[]; limit?: number }) {
  const [open, setOpen] = useState<number | null>(null);
  const [all, setAll] = useState(false);
  const shown = all ? photos : photos.slice(0, limit);
  return (
    <>
      <div className="photo-grid">
        {shown.map((p, i) => (
          <button key={`${p.small}-${i}`} onClick={() => setOpen(i)} aria-label={`Фото ${i + 1} из ${photos.length}`}>
            <img src={p.small} alt="" loading="lazy" width={80} height={80} referrerPolicy="no-referrer" />
          </button>
        ))}
      </div>
      {photos.length > limit && !all && (
        <button className="btn ghost block" style={{ marginTop: 8 }} onClick={() => setAll(true)}>Все фото · {photos.length}</button>
      )}
      {open != null && <Lightbox photos={photos} start={open} onClose={() => setOpen(null)} />}
    </>
  );
}

const SLIDE_MS = 3500;

function Lightbox({ photos, start, onClose }: { photos: Photo[]; start: number; onClose: () => void }) {
  const [i, setI] = useState(start);
  const [zoom, setZoom] = useState(false);
  const [rot, setRot] = useState(0);
  const [play, setPlay] = useState(false);
  const [touchX, setTouchX] = useState<number | null>(null);
  const p = photos[i];
  const go = (d: number) => {
    setZoom(false);
    setRot(0);
    setI((x) => (x + d + photos.length) % photos.length);
  };
  useEffect(() => {
    if (!play) return;
    const t = setTimeout(() => go(1), SLIDE_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play, i]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === " ") setPlay((v) => !v);
      else if (e.key.toLowerCase() === "r") setRot((r) => (r + 90) % 360);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClose]);
  const r = p.review;
  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label="Фото покупателей">
      <div className="lightbox-top">
        <button className="icon-btn" onClick={onClose} aria-label="Закрыть"><IconClose /></button>
        <div className="grow num">{i + 1} / {photos.length}</div>
        <button className="btn secondary" onClick={() => setPlay((v) => !v)} aria-pressed={play}>{play ? "Пауза" : "▶ Слайд-шоу"}</button>
        <button className="icon-btn" onClick={() => setRot((x) => (x + 90) % 360)} aria-label="Повернуть">⟳</button>
      </div>
      <div key={i} className="lightbox-progress" style={{ width: play ? "100%" : "0%", transitionDuration: play ? `${SLIDE_MS}ms` : "0ms" }} />
      <div
        className={`lightbox-stage${zoom ? " zoomed" : ""}`}
        onDoubleClick={() => setZoom((z) => !z)}
        onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX == null || zoom) return;
          const dx = e.changedTouches[0].clientX - touchX;
          if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
          setTouchX(null);
        }}
      >
        <img src={p.large} alt={`Фото к отзыву: ${r.author}`} style={{ transform: `rotate(${rot}deg)` }} referrerPolicy="no-referrer" />
      </div>
      <div className="lightbox-caption">
        <div className="btn-row" style={{ justifyContent: "space-between", alignItems: "center" }}>
          <button className="icon-btn" onClick={() => go(-1)} aria-label="Предыдущее"><IconBack /></button>
          <span className="small">Двойной тап — зум · свайп — листать</span>
          <button className="icon-btn" onClick={() => go(1)} aria-label="Следующее" style={{ transform: "rotate(180deg)" }}><IconBack /></button>
        </div>
        <div><b>{"★".repeat(Math.round(r.rating))}</b> {r.author}{r.date ? ` · ${r.date.split("-").reverse().join(".")}` : ""}{r.merchantName ? ` · магазин ${r.merchantName}` : ""}</div>
        {(r.text || r.plus || r.minus) && <p style={{ margin: "4px 0 0", opacity: 0.85 }}>{[r.plus && `+ ${r.plus}`, r.minus && `− ${r.minus}`, r.text].filter(Boolean).join(" · ")}</p>}
      </div>
    </div>
  );
}
