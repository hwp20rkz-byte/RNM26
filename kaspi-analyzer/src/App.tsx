import { useEffect } from "react";
import { App as CapApp } from "@capacitor/app";
import { useStore } from "./store";
import { IconBack, IconBox, IconChart, IconEdit, IconSearch, IconSettings, IconTrash } from "./ui/icons";
import { ProductsScreen } from "./ui/ProductsScreen";
import { ProductEditor } from "./ui/ProductEditor";
import { ProductView } from "./ui/ProductView";
import { MarketScreen } from "./ui/MarketScreen";
import { ReportScreen } from "./ui/ReportScreen";
import { SettingsScreen } from "./ui/SettingsScreen";

const TABS = [
  { id: "products", label: "Товары", Icon: IconBox, title: "Мои товары" },
  { id: "market", label: "Рынок", Icon: IconSearch, title: "Рынок Kaspi" },
  { id: "report", label: "Отчёт", Icon: IconChart, title: "Доходы и расходы" },
  { id: "settings", label: "Настройки", Icon: IconSettings, title: "Настройки" },
] as const;

export default function App() {
  const { tab, setTab, overlay, open, products, removeProduct } = useStore();
  const product = overlay ? products.find((p) => p.id === overlay.id) : undefined;

  // Аппаратная кнопка «Назад» Android: закрыть экран товара, а не приложение
  useEffect(() => {
    const sub = CapApp.addListener("backButton", () => {
      const { overlay: o, open: op, tab: t, setTab: st } = useStore.getState();
      if (o?.kind === "edit") op({ kind: "product", id: o.id });
      else if (o) op(null);
      else if (t !== "products") st("products");
      else void CapApp.exitApp();
    });
    return () => {
      void sub.then((s) => s.remove());
    };
  }, []);

  const current = TABS.find((t) => t.id === tab)!;
  let title: string = current.title;
  let body = null;
  if (overlay && product) {
    title = overlay.kind === "edit" ? "Параметры товара" : product.name || "Товар";
    body = overlay.kind === "edit" ? <ProductEditor product={product} /> : <ProductView product={product} />;
  } else if (tab === "products") body = <ProductsScreen />;
  else if (tab === "market") body = <MarketScreen />;
  else if (tab === "report") body = <ReportScreen />;
  else body = <SettingsScreen />;

  return (
    <div className="app">
      <header className="topbar">
        {overlay && product && (
          <button className="icon-btn" aria-label="Назад" onClick={() => (overlay.kind === "edit" ? open({ kind: "product", id: product.id }) : open(null))}>
            <IconBack />
          </button>
        )}
        <h1>{title}</h1>
        {overlay?.kind === "product" && product && (
          <>
            <button className="icon-btn" aria-label="Изменить" onClick={() => open({ kind: "edit", id: product.id })}><IconEdit /></button>
            <button className="icon-btn" aria-label="Удалить товар" onClick={() => confirm(`Удалить «${product.name || "товар"}»?`) && removeProduct(product.id)}><IconTrash /></button>
          </>
        )}
      </header>
      <main className="content" key={overlay ? `${overlay.kind}-${overlay.id}` : tab}>{body}</main>
      <nav className="tabbar" aria-label="Разделы">
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} aria-current={tab === id && !overlay ? "page" : undefined} onClick={() => setTab(id)}>
            <Icon />
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}
