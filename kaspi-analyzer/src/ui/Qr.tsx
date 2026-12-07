import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { officialAppLink } from "../kaspi/client";
import { Busy, Callout } from "./common";

/**
 * QR по контракту скилла: сначала официальная короткая ссылка приложения Kaspi (l.kaspi.kz),
 * при ошибке — обычный QR на публичную страницу товара, с явной пометкой.
 */
export function KaspiQr({ productUrl, cityCode }: { productUrl: string; cityCode: string }) {
  const [state, setState] = useState<{ img?: string; target?: string; official?: boolean; error?: string; busy: boolean }>({ busy: true });
  useEffect(() => {
    let alive = true;
    (async () => {
      let target = productUrl;
      let official = false;
      let error: string | undefined;
      try {
        target = await officialAppLink(productUrl, cityCode);
        official = true;
      } catch (e) {
        error = (e as Error).message;
      }
      const img = await QRCode.toDataURL(target, { margin: 1, width: 400, errorCorrectionLevel: "M" });
      if (alive) setState({ img, target, official, error, busy: false });
    })();
    return () => {
      alive = false;
    };
  }, [productUrl, cityCode]);
  if (state.busy) return <Busy text="Получаю ссылку приложения Kaspi…" />;
  return (
    <div className="stack">
      {state.img && <img className="qr" src={state.img} alt="QR-код товара Kaspi" />}
      <p className="small muted" style={{ textAlign: "center", wordBreak: "break-all" }}>{state.target}</p>
      {state.official ? (
        <Callout status="good">Официальная ссылка приложения Kaspi (l.kaspi.kz). Отсканируйте камерой — откроется карточка в приложении Kaspi.kz.</Callout>
      ) : (
        <Callout status="warning">Обычный QR на страницу товара: официальную ссылку получить не удалось ({state.error}).</Callout>
      )}
    </div>
  );
}
