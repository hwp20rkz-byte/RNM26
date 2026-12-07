import { Capacitor, CapacitorHttp } from "@capacitor/core";

export const USER_AGENT =
  "Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36";

export class KaspiError extends Error {}

export interface HttpOptions {
  method?: "GET" | "POST";
  headers?: Record<string, string>;
  body?: unknown;
  timeoutMs?: number;
  responseType?: "text" | "json";
}

/**
 * Запросы к kaspi.kz идут через нативный HTTP Android (CapacitorHttp): без CORS-ограничений браузера.
 * В обычном браузере (npm run dev) Kaspi отклонит запрос по CORS — это ожидаемо.
 */
export async function http(url: string, opts: HttpOptions = {}): Promise<unknown> {
  const headers: Record<string, string> = {
    "User-Agent": USER_AGENT,
    Accept: "text/html,application/xhtml+xml,application/json,text/plain,*/*",
    "Accept-Language": "ru-RU,ru;q=0.9",
    ...opts.headers,
  };
  if (!Capacitor.isNativePlatform()) {
    throw new KaspiError(
      "Живые данные Kaspi доступны только в Android-приложении (браузер блокирует запросы к kaspi.kz).",
    );
  }
  try {
    const res = await CapacitorHttp.request({
      url,
      method: opts.method ?? "GET",
      headers,
      data: opts.body,
      connectTimeout: opts.timeoutMs ?? 25000,
      readTimeout: opts.timeoutMs ?? 25000,
      responseType: opts.responseType === "json" ? "json" : "text",
    });
    if (res.status === 401 || res.status === 403) {
      throw new KaspiError(`Kaspi отклонил запрос (HTTP ${res.status}). Проверьте токен или повторите позже.`);
    }
    if (res.status === 429) throw new KaspiError("Слишком много запросов к Kaspi. Подождите минуту.");
    if (res.status < 200 || res.status >= 300) throw new KaspiError(`Kaspi вернул HTTP ${res.status}`);
    if (opts.responseType === "json" && typeof res.data === "string") {
      try {
        return JSON.parse(res.data);
      } catch {
        throw new KaspiError("Kaspi вернул не JSON — возможно, изменился формат ответа.");
      }
    }
    return res.data;
  } catch (e) {
    if (e instanceof KaspiError) throw e;
    throw new KaspiError(`Нет связи с Kaspi: ${(e as Error).message ?? e}`);
  }
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
