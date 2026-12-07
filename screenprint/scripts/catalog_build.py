# -*- coding: utf-8 -*-
"""Каталог оборудования для шелкографии (RU и ZH): DOCX, затем PDF через LibreOffice.

Запуск из папки screenprint:  python3 scripts/catalog_build.py
Фото товаров лежат в docs/catalog/img (вырезаны из скриншотов Pinduoduo от 07.12.2026).
"""
import os
import subprocess
import sys

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "docs", "catalog")
IMG = os.path.join(OUT, "img")

RATE = 12224 / 184.14  # ₸ за 1 ¥, из карточки набора (12 224 ₸ = ¥184.14)

# Палитра проекта (tokens.css): primary-700, accent-500, neutral-100/300/700, статусные
NAVY = RGBColor(0x24, 0x38, 0x4C)
OCHRE = RGBColor(0xC7, 0x87, 0x3D)
INK = RGBColor(0x22, 0x20, 0x1C)
GREY = RGBColor(0x55, 0x51, 0x4B)
OK = RGBColor(0x32, 0x85, 0x5C)
WARN = RGBColor(0xB7, 0x75, 0x0E)
BAD = RGBColor(0xB3, 0x26, 0x1E)
FILL_SOFT = "F7F4EE"
FILL_HEAD = "24384C"
FILL_ACCENT = "FBF1E4"
FILL_BAD = "FBECEA"

# ---------------------------------------------------------------- данные

STORES = {
    "S1": {"ru": "Магазин 1 — наборы-станки (840K+ продаж)", "zh": "店铺1 — 丝印套装（店铺销量84万+）"},
    "S2": {"ru": "Магазин 2 — расходники (сетка, эмульсия, краски)", "zh": "店铺2 — 耗材（网纱、感光胶、油墨）"},
    "S3": {"ru": "Магазин 3 — ракели, шпатели, столы", "zh": "店铺3 — 刮刀、调墨刀、印花台"},
}

# status: ok — бесплатная доставка в Казахстан; no — «Cannot deliver to this area»; ask — не видно
# verdict: buy / opt / skip / no
ITEMS = [
    # ---------- станки
    dict(id="kit_textile_large", grp="press", store="S1", cn="水性胶浆丝印套装 4件套（大号）", price=184.14, status="ok", verdict="buy",
         ru_name="Набор для печати водным胶浆, 4 предмета, большой",
         zh_name="水性胶浆丝印套装 4件套 大号",
         ru="Стол 60×40 см, ракель 30 см, шпатель 7\", белый нейлоновый胶浆 820. Поле печати до 40×40 см [Точно — по карточке]. "
            "Рама с сеткой в комплект НЕ входит: «丝印网版本店不定做» [Точно]. При заказе выбрать «Clothing/Fabric/Canvas bags/Paper» + «Large».",
         zh="台面60×40cm，30cm刮刀，7寸调油刀，820尼龙白胶浆。印刷图文≤40×40cm [确定—商品页]。"
            "不含网版：「丝印网版本店不定做」[确定]。下单选「衣服/布料/帆布袋/纸张」+「大号」。"),
    dict(id="kit_oil_full", grp="press", store="S1", cn="油性油墨丝印套装 6件套（大号）", price=544.5, status="ok", verdict="skip",
         ru_name="Тот же набор, вариант для ПВХ/дерева, масляная краска, 6 предметов",
         zh_name="同款套装 PVC/木材款，油性油墨 6件套",
         ru="Именно этот вариант выбран на скриншоте за ¥544.5 (36 146 ₸). Масляная краска для ПВХ, дерева, кожзама; на хлопке даёт жёсткую плёнку и запах, "
            "смывка — растворителем. Для футболок и шоперов не нужен [Точно].",
         zh="截图中已选的就是这一款 ¥544.5（36 146 ₸）。油性油墨用于PVC、木材、人造革；印在棉布上手感硬、有气味，需溶剂洗网。T恤和帆布袋不需要 [确定]。"),
    dict(id="tshirt_platform", grp="press", store="S3", cn="服装套色印花跑台", price=158.9, status="ok", verdict="buy",
         ru_name="Стол для печати на футболках с приводкой цветов",
         zh_name="服装套色印花跑台",
         ru="Футболка надевается на платен — спинка не пропечатывается, есть повторяемая приводка для 2–3 цветов (белая подложка + цвет). "
            "7 дней возврат. Всего 3 продажи — качество не подтверждено отзывами [Вероятно]. Уточнить: входит ли зажим рамы и размер платена.",
         zh="T恤套在台板上，背面不会印透；可重复套色2–3色（白底+彩色）。7天退货。仅售3件，质量缺少评价 [可能]。需确认：是否含网框夹具，台板尺寸。"),
    dict(id="kit_green_thumb", grp="press", store="S2", cn="丝网印刷套装（绿色）", price=169.0, status="ok", verdict="opt",
         ru_name="Малый настольный набор (зелёный) — уже в корзине",
         zh_name="小型桌面丝印套装（绿色）— 已在购物车",
         ru="Лежит в корзине: «Pay Now ¥169». По миниатюре — малый станок с одной рамой [Предположение]. "
            "Если берёшь большой набор и футболочный стол — это дубль, ¥169 лучше отдать на краски и засветку.",
         zh="购物车已有「Pay Now ¥169」。从缩略图看是带一个网框的小型印台 [推测]。若已买大号套装和T恤跑台，此件重复，¥169建议用于油墨和晒版。"),
    dict(id="table_simple", grp="press", store="S3", cn="简易印花跑台", price=144, status="no", verdict="no",
         ru_name="Простой стол для печати на одежде", zh_name="简易印花跑台",
         ru="В Казахстан не доставляется. Замена — футболочный стол за ¥158.9.", zh="无法配送到哈萨克斯坦。替代：¥158.9 服装套色跑台。"),
    dict(id="press_head", grp="press", store="S3", cn="丝印机头 简易丝印", price=34, status="no", verdict="no",
         ru_name="Головка (зажим рамы) для самодельного станка", zh_name="丝印机头（网框夹具）",
         ru="Не доставляется. В нашем проекте головка своя (пресс M, шарнир на 608ZZ).", zh="无法配送。我们的项目自制机头（M型，608ZZ轴承铰链）。"),
    dict(id="clamp", grp="press", store="S3", cn="丝网印刷连体夹具", price=34.9, status="no", verdict="no",
         ru_name="Цельный зажим рамы (вместо чугунных «бабочек»)", zh_name="丝印连体夹具（代替铸铁蝴蝶夹）",
         ru="Не доставляется.", zh="无法配送。"),
    dict(id="rail", grp="press", store="S3", cn="丝印印花跑台导轨", price=7.5, status="ask", verdict="opt",
         ru_name="Направляющая для самодельного стола", zh_name="印花跑台导轨（配件）",
         ru="Доставка на скриншоте не видна. Нужна только для самоделки.", zh="截图看不到配送状态。仅自制跑台需要。"),
    # ---------- рамы и сетка
    dict(id="mesh_rolls", grp="screen", store="S2", cn="印刷专用网纱 1.65米宽", price=6.6, status="ok", verdict="buy", qty=2,
         ru_name="Сетка полиэстер, ширина 1,65 м, за 1 м", zh_name="印刷专用网纱，幅宽1.65米，按米",
         ru="2 506 продаж. Брать 2 номера: 120目 (≈48T) — белый и укрывистые胶浆 на тёмном; 200目 (≈77T) — водная краска и мелкие детали на светлом. "
            "¥6.6 — цена минимального варианта [Предположение].",
         zh="已售2506。买两种目数：120目——深色布印白色和遮盖胶浆；200目——浅色布水浆和细节。¥6.6为最低规格价格 [推测]。"),
    dict(id="mesh_delilou", grp="screen", store="S2", cn="德力欧 丝印网纱布 1米包邮", price=2.5, status="ok", verdict="opt",
         ru_name="Сетка Deliou, отрез", zh_name="德力欧丝印网纱布",
         ru="108K+ продаж, но ¥2.5 — явно минимальный отрез. Альтернатива предыдущей позиции.", zh="已售10.8万+，¥2.5应为最小规格。可替代上一款。"),
    dict(id="wood_frames", grp="screen", store="S2", cn="木质网框 源头工厂", price=16, status="ok", verdict="buy", qty=4,
         ru_name="Деревянные рамы", zh_name="木质网框",
         ru="Отгрузка в день заказа. Брать по внутреннему размеру (内径) 50×60 см — печать до 30×40; для поля 40×40 нужна рама 内径 60×70. "
            "¥16 — цена самого малого размера [Предположение]. Деревянную раму натягивать степлером и клеем — лучше просить уже натянутую (вопрос 4).",
         zh="当天发货。买内径50×60cm——可印30×40；40×40图案需内径60×70网框。¥16为最小尺寸价格 [推测]。木框需钉枪+绷网胶，建议直接要绷好网的（问题4）。"),
    dict(id="self_tension_kit", grp="screen", store="S2", cn="自绷网套装 20×30cm", price=84, status="ok", verdict="opt",
         ru_name="Набор самонатяжной рамы 20×30 см", zh_name="自绷网套装 20×30cm",
         ru="Рама 20×30 с пазом, шнур 3 мм ×4, сетка 50×127, ролик, скотч. Поле печати ≈14×20 см — только нагрудный логотип. Для шоперов мала.",
         zh="20×30开槽网框、3mm胶条×4、50×127网纱、压条滚轮、胶带。可印约14×20cm——只适合胸标，帆布袋太小。"),
    dict(id="alu_frame_custom", grp="screen", store="S3", cn="定制水性丝印铝框 250×350", price=64.1, status="no", verdict="no",
         ru_name="Алюминиевая рама 250×350", zh_name="定制铝框 250×350",
         ru="Не доставляется и мала для 60×40.", zh="无法配送，且对60×40太小。"),
    # ---------- засветка
    dict(id="emulsion_100g", grp="stencil", store="S2", cn="感光胶 100g", price=7.9, status="ok", verdict="buy", qty=3,
         ru_name="Фотоэмульсия 100 г", zh_name="感光胶 100g",
         ru="357 продаж. 100 г ≈ 2–3 рамы 50×60 [Предположение]. Уточнить «耐水» — водостойкая под водный胶浆 (вопрос 5).",
         zh="已售357。100g约可涂2–3个50×60网版 [推测]。需确认是否「耐水」，适合水性胶浆（问题5）。"),
    dict(id="emulsion_delo", grp="stencil", store="S2", cn="德力欧 丝印感光胶 水性油性两用", price=None, status="ok", verdict="opt",
         ru_name="Эмульсия DELO для водных и масляных красок", zh_name="德力欧感光胶 水油两用",
         ru="«水性·油性两用» — подходит и под водный胶浆. Цена на скриншоте не видна.", zh="「水性·油性两用」，适合水性胶浆。截图未显示价格。"),
    dict(id="scoop_alu", grp="stencil", store="S3", cn="铝合金上浆器", price=10.69, status="ok", verdict="buy",
         ru_name="Кювета для нанесения эмульсии, алюминий", zh_name="铝合金上浆器",
         ru="Длина на заказ: брать на 5–8 см уже внутренней ширины рамы (35 см для рамы 50×60).", zh="长度可定制：比网框内宽短5–8cm（50×60网框选35cm）。"),
    dict(id="scoop_steel", grp="stencil", store="S3", cn="不锈钢上浆器（手工）", price=10.5, status="ok", verdict="opt",
         ru_name="Кювета для эмульсии, нержавейка", zh_name="不锈钢上浆器",
         ru="Ручная сварка, «каждая разная» — кромка может быть неровной. Алюминиевая надёжнее.", zh="手工焊接「非一模一样」，刀口可能不平。铝合金款更稳定。"),
    dict(id="tracing_paper", grp="stencil", store="S2", cn="硫酸纸 描图纸 250张/包 A4/A3", price=34.99, status="ok", verdict="buy",
         ru_name="Калька для струйной печати фотоформ, 250 листов", zh_name="硫酸纸（描图纸）250张/包",
         ru="454 продажи, в комплекте усилитель черноты. Брать A3 (29,7×42): для поля 40×40 склеивать 2 листа или заказывать плёнку A2.",
         zh="已售454，送增黑剂。选A3（29.7×42）：40×40图案需拼接两张或另购A2菲林。"),
    # ---------- ракели и шпатели
    dict(id="squeegee_wood", grp="tools", store="S3", cn="丝印木柄刮刀 1米/根", price=28.5, status="ok", verdict="buy",
         ru_name="Ракель с деревянной ручкой, 1 м", zh_name="丝印木柄刮刀 1米/根",
         ru="Бесплатная резка: метр делится ровно на 20 + 35 + 45 см — под рамы 30×40, 50×60 и 60×70. Твёрдость резины 65–70 Shore для текстиля (вопрос 6).",
         zh="免费裁切：1米正好裁成20+35+45cm，对应30×40、50×60、60×70网框。纺织印刷胶条硬度65–70度（问题6）。"),
    dict(id="squeegee_rubber_roll", grp="tools", store="S3", cn="丝印好刮胶 55–90度", price=69, status="no", verdict="no",
         ru_name="Резина ракельная в рулоне", zh_name="刮胶（卷）", ru="Не доставляется.", zh="无法配送。"),
    dict(id="squeegee_universal", grp="tools", store="S3", cn="通用丝印刮板 免费裁切", price=39.9, status="no", verdict="no",
         ru_name="Универсальный ракель", zh_name="通用丝印刮板", ru="Не доставляется.", zh="无法配送。"),
    dict(id="squeegee_green", grp="tools", store="S3", cn="耐磨丝印刮胶（绿）", price=90, status="no", verdict="no",
         ru_name="Износостойкая резина", zh_name="耐磨刮胶", ru="Не доставляется.", zh="无法配送。"),
    dict(id="squeegee_cast_alu", grp="tools", store="S3", cn="铸铝刮刀 胶条可更换", price=22.4, status="no", verdict="no",
         ru_name="Литой алюминиевый ракель со сменной резиной", zh_name="铸铝刮刀（胶条可更换）", ru="Не доставляется.", zh="无法配送。"),
    dict(id="palette_knife_diamond", grp="tools", store="S3", cn="22cm菱形调色刀", price=7, status="ok", verdict="buy",
         ru_name="Мастихин-ромб 22 см", zh_name="22cm菱形调色刀",
         ru="129 продаж. Жёсткий — удобно смешивать胶浆.", zh="已售129。偏硬，适合调胶浆。"),
    dict(id="spatula_steel_set", grp="tools", store="S3", cn="420不锈钢调墨刀", price=2.5, status="ok", verdict="buy", qty=2,
         ru_name="Шпатель для краски, нержавейка 420", zh_name="420不锈钢调墨刀",
         ru="Выбирать 8–10\" для банок 1 кг.", zh="选8–10寸，适合1kg罐。"),
    dict(id="palette_knife_set", grp="tools", store="S3", cn="菱形调色刀汇总", price=6.9, status="ok", verdict="opt",
         ru_name="Набор мастихинов", zh_name="菱形调色刀（多款）", ru="Опция, если одного мало.", zh="可选。"),
    dict(id="spatula_plastic", grp="tools", store="S3", cn="黄色塑料铲刀 265mm", price=17.16, status="no", verdict="no",
         ru_name="Пластиковый шпатель", zh_name="黄色塑料铲刀", ru="Не доставляется.", zh="无法配送。"),
    dict(id="spatula_steel_long", grp="tools", store="S3", cn="18/20寸不锈钢调墨刀", price=21.8, status="no", verdict="no",
         ru_name="Длинный шпатель 18–20\"", zh_name="18/20寸不锈钢调墨刀", ru="Не доставляется.", zh="无法配送。"),
    dict(id="ink_knife_steel", grp="tools", store="S3", cn="不锈钢油灰刀 4规格", price=15.3, status="no", verdict="no",
         ru_name="Набор стальных шпателей, 4 размера", zh_name="不锈钢油灰刀（4规格）", ru="Не доставляется.", zh="无法配送。"),
    dict(id="alu_bracket", grp="tools", store="S3", cn="丝印铝制配件", price=17.5, status="no", verdict="no",
         ru_name="Алюминиевый кронштейн (назначение не видно)", zh_name="丝印铝配件（用途未显示）", ru="Не доставляется.", zh="无法配送。"),
    # ---------- краски и химия
    dict(id="ink_water_34", grp="ink", store="S2", cn="环保水性油墨 34色 100g", price=None, status="ok", verdict="buy",
         ru_name="Водная текстильная краска, 34 цвета, 100 г", zh_name="环保水性油墨 34色 100g",
         ru="7K+ в избранном. Прозрачная — работает только на белых и светлых (жёлтая) футболках, на чёрном не видна [Точно — свойство водной краски]. "
            "Цена на скриншоте не видна; брать 4–6 цветов.",
         zh="收藏7千+。透明型——只适合白色和浅色（黄色）T恤，黑色上看不见 [确定—水浆特性]。截图无价格，买4–6色。"),
    dict(id="pallet_adhesive", grp="ink", store="S2", cn="港琦丝印台板胶 水性", price=23.8, status="ok", verdict="buy",
         ru_name="Клей для платена, водный", zh_name="港琦丝印台板胶（水性）",
         ru="2 514 продаж. Держит футболку на платене — без него плывёт приводка.", zh="已售2514。固定T恤于台板，否则套色走位。"),
    dict(id="anticlog", grp="ink", store="S3", cn="HF水性防塞网剂", price=44, status="no", verdict="no",
         ru_name="Добавка против засыхания в сетке", zh_name="HF水性防塞网剂",
         ru="Не доставляется. Замена — замедлитель 慢干剂 (раздел «Докупить»).", zh="无法配送。替代：慢干剂（见「另购」）。"),
    # ---------- очистка
    dict(id="cloth_delo", grp="clean", store="S2", cn="德力欧 防静电无尘布", price=4.8, status="ok", verdict="buy",
         ru_name="Безворсовые салфетки DELO", zh_name="德力欧防静电无尘布", ru="460 продаж. Для протирки сетки и снятия краски.", zh="已售460。擦网、清墨。"),
    dict(id="wipers", grp="clean", store="S2", cn="防静电无尘纸", price=9.48, status="ok", verdict="opt",
         ru_name="Безворсовая бумага", zh_name="防静电无尘纸", ru="Альтернатива салфеткам.", zh="可替代无尘布。"),
]

GROUPS = [
    ("press", "Станки и столы", "印刷台与套装"),
    ("screen", "Рамы и сетка", "网框与网纱"),
    ("stencil", "Изготовление трафарета", "制版"),
    ("tools", "Ракели и шпатели", "刮刀与调墨刀"),
    ("ink", "Краски и химия", "油墨与辅料"),
    ("clean", "Очистка", "清洁"),
]

BASKET = ["kit_textile_large", "tshirt_platform", "mesh_rolls", "wood_frames", "emulsion_100g", "scoop_alu",
          "tracing_paper", "squeegee_wood", "palette_knife_diamond", "spatula_steel_set", "pallet_adhesive", "cloth_delo"]

MISSING = [
    # (ru, zh-поисковая строка, ru-зачем, zh-why, ¥ от, до)
    ("Термофен 2000 Вт", "热风枪 2000W", "Подсушка подложки между проходами (20–40 с)", "两次印刷之间烘干白底（20–40秒）", 40, 80),
    ("Порошок для снятия эмульсии", "脱膜粉", "Повторное использование рам", "网版回收再用", 8, 20),
    ("Обезжириватель сетки", "网版除油剂", "Перед нанесением эмульсии, иначе «рыбьи глаза»", "涂感光胶前除油，防止针孔", 10, 20),
    ("Замедлитель высыхания", "水性胶浆 慢干剂", "Замена недоступному防塞网剂", "替代无法配送的防塞网剂", 10, 20),
    ("Степлер + клей для натяжки сетки", "码钉枪 绷网胶", "Только если рамы приходят без сетки", "仅在网框未绷网时需要", 30, 60),
    ("Скотч для заклейки краёв рамы", "封网胶带", "Чтобы краска не текла по краям", "防止边缘漏墨", 5, 10),
]

MISSING_ZH = ["热风枪 2000W",
              "脱膜粉", "网版除油剂", "慢干剂", "码钉枪 + 绷网胶", "封网胶带"]


# Раздел 3: краски胶浆 и УФ-засветка. Цены — поиск 1688 / Taobao / eBay 07.12.2026, не со скриншотов.
# (grp, ru, zh, поиск, qty (0 = альтернатива), ¥ от, ¥ до, conf, ru-примечание, zh-примечание)
INK_UV = [
    ("ink", "Белый нейлоновый胶浆 港琦 820, 1 кг", "港琦820尼龙白胶浆 1kg", "港琦820尼龙白胶浆", 2, 25.65, 27.0, "p",
     "Подложка и белый принт на чёрном, красном, синем; держится на хлопке, полиэстере, нейлоне, канвасе. Одна банка уже есть в большом наборе — объём уточнить (вопрос 1). Тот же бренд, что клей для платена в магазине 2 — спросить там.",
     "深色T恤打底及白色印花；适用棉、涤纶、尼龙、帆布。大号套装已含一罐，需确认克数（问题1）。与店铺2的台板胶同品牌，可在该店询问。"),
    ("ink", "Белый 820 других марок (威尔 HF820, 澳彩 820), 1 кг", "威尔HF820 / 澳彩820 尼龙白胶浆 1kg", "820尼龙白胶浆 1kg", 0, 30.4, 33.25, "p",
     "Альтернатива, если 港琦 нет в наличии.", "港琦缺货时的替代。"),
    ("ink", "Противомиграционная подложка, 1 кг", "防升华打底浆 1kg", "防升华打底浆", 1, 14.25, 14.25, "p",
     "Под белый на красных и синих футболках с полиэстером: без неё краситель ткани окрашивает белый в розовый или голубой. На 100 % хлопке не нужна.",
     "含涤纶的红、蓝T恤在白色下打底，防止染料升华使白色发粉、发蓝。纯棉不需要。"),
    ("ink", "Эластичный белый 彩达 405, 1 кг", "彩达405弹性白胶浆 1kg", "405弹性白胶浆", 0, 11.5, 11.5, "p",
     "Дешевле и мягче, для стрейч-трикотажа. Укрывистость ниже, чем у 820 [Предположение] — сначала проверить на чёрной футболке.",
     "更便宜、手感软，适合弹力针织。遮盖力可能低于820 [推测]——先在黑色T恤上试印。"),
    ("ink", "Пигментные пасты 色浆: красная, синяя, жёлтая, чёрная", "水性色浆 红/蓝/黄/黑", "胶浆 水性色浆", 4, 10, 20, "g",
     "Цвета делаются из белого 820 + 3–10 % пасты [Вероятно]: дешевле отдельных цветных胶浆, и можно получить любой цвет. Тонированный белый на тёмной ткани всё равно печатать по белой подложке.",
     "彩色用820白胶浆加3–10%色浆调配 [可能]：比单买彩色胶浆便宜，可调任意颜色。深色布上仍需先印白底。"),
    ("uv", "LED УФ-лампа 50 Вт для засветки, 395–405 нм, со штативом", "丝印LED曝光灯 50W 405nm 带支架", "丝印曝光灯 50W LED", 1, 150, 300, "g",
     "Основной вариант. С 30–40 см освещает раму 50×60; время засветки подобрать тест-шкалой. На eBay такие стоят $41–59 [Вероятно], в Китае обычно дешевле [Предположение].",
     "首选。距离30–40cm可覆盖50×60网框；曝光时间用测试条确定。eBay同类$41–59 [可能]，国内通常更便宜 [推测]。"),
    ("uv", "Малая LED УФ-лампа", "小型LED紫外晒版灯", "UV晒版灯 LED", 0, 38.9, 68, "p",
     "На Taobao ¥14.6–68 [Вероятно]. Хватает на рамы до A4; на 50×60 засвечивает неравномерно [Вероятно]. Только если бюджет совсем тесный.",
     "淘宝¥14.6–68 [可能]。适合A4以内网版；50×60曝光不均 [可能]。仅在预算很紧时选用。"),
    ("uv", "Вакуумная экспокамера 400×500", "小型真空晒版机 400×500", "小型真空晒版机", 0, 1700, 1700, "p",
     "Не сейчас: своя экспокамера стоит в плане проекта на этапе 2. Купить, только если её отложат.",
     "暂不购买：项目第2阶段将自制曝光箱。仅在自制推迟时考虑。"),
    ("uv", "Стекло 4–5 мм 50×60 и чёрный поролон", "玻璃 4–5mm 50×60 + 黑色海绵", "本地购买", 1, 40, 90, "g",
     "Прижимает кальку к сетке при засветке. Покупать на месте: стекло из Китая бьётся в дороге.",
     "曝光时压紧硫酸纸。建议本地购买，玻璃运输易碎。"),
]
INK_UV_SOURCES = [
    ("1688 — белый胶浆 / 820", "1688 — 白胶浆 / 820", "https://www.1688.com/market/-B0D7BDBABDAC.html"),
    ("1688 — печатные胶浆", "1688 — 印花白色胶浆", "https://s.1688.com/kq/-D3A1BBA8B0D7C9ABBDBABDAC.html"),
    ("1688 — материалы для печати", "1688 — 印花材料胶浆", "https://s.1688.com/kq/-D3A1BBA8B2C4C1CFBDBABDAC.html"),
    ("Taobao — УФ-лампы для засветки", "淘宝 — UV晒版灯", "https://www.hui36.com/note/642465485250"),
    ("eBay — LED-лампа 50 Вт", "eBay — 50W LED曝光灯", "https://www.ebay.com/itm/298408198497"),
    ("Вакуумная экспокамера 400×500", "真空晒版机 400×500", "https://m.gys.cn/shaibanji/4169140894.html"),
]

COLOR_TABLE = [
    # цвет ru, цвет zh, краска ru, краска zh, сетка, подложка ru, подложка zh
    ("Белая", "白色", "Водная прозрачная (34 цвета) или 820 + 色浆", "水性透明油墨（34色）或820加色浆", "200目", "Не нужна", "不需要"),
    ("Жёлтая", "黄色", "Тёмные цвета — напрямую; белый и светлые — по подложке", "深色直接印；白色和浅色需打底", "120–200目", "Только под светлые цвета", "仅浅色需要"),
    ("Красная", "红色", "Подложка — белый 820; цвет — 820, тонированный色浆", "820白胶浆打底；彩色用820加色浆调色", "120目 / 200目", "Да; при полиэстере — 防升华", "需要；含涤纶用防升华白"),
    ("Синяя", "蓝色", "Подложка — белый 820; цвет — 820, тонированный色浆", "820白胶浆打底；彩色用820加色浆调色", "120目 / 200目", "Да; при полиэстере — 防升华", "需要；含涤纶用防升华白"),
    ("Чёрная", "黑色", "Белый 820; цвет — 820 + 色浆, только по подложке", "820白胶浆；彩色用820加色浆，必须打白底", "120目 / 200目", "Да, обязательно", "必须"),
]

QUESTIONS = [
    ("大号「衣服/布料/帆布袋/纸张」套装能在黑色T恤上印白色吗？820尼龙白胶浆有多少克？",
     "Подходит ли большой текстильный набор для белого на чёрных футболках? Сколько граммов胶浆 820?"),
    ("60×40台面的夹具最大能夹多大外尺寸的网框？",
     "Какой максимальный внешний размер рамы держит зажим стола 60×40?"),
    ("服装套色跑台（¥158.9）是否包含网框夹具（机头）？台板尺寸多少？能加购卫衣和帆布袋台板吗？",
     "Входит ли в футболочный стол (¥158.9) зажим рамы? Размер платена? Можно ли докупить платены для худи и шоперов?"),
    ("内径50×60cm和60×70cm木框多少钱？能绷好120目和200目网纱并涂好感光胶吗？",
     "Сколько стоят рамы с внутренним размером 50×60 и 60×70? Можете натянуть сетку 120目 и 200目 и нанести эмульсию?"),
    ("这款感光胶耐水吗？适合水性胶浆吗？曝光时间多少？",
     "Эмульсия водостойкая? Подходит под водный胶浆? Какое время засветки?"),
    ("木柄刮刀胶条硬度多少度？能裁成20cm、35cm、45cm三段吗？",
     "Какая твёрдость резины ракеля? Можно разрезать на 20, 35 и 45 см?"),
    ("可以通过集运发到哈萨克斯坦吗？",
     "Можно отправить в Казахстан через консолидацию?"),
]

# ---------------------------------------------------------------- тексты интерфейса

T = {
    "ru": dict(
        font="Inter", title="Каталог оборудования и материалов для шелкографии",
        subtitle="Футболки (белые, чёрные, жёлтые, красные, синие) и шоперы до 60×40 см",
        meta=f"Источник: 14 скриншотов Pinduoduo от 07.12.2026, три магазина. Курс из карточки: 1 ¥ = {RATE:.2f} ₸. "
             "Метки: [Точно] — видно в карточке или проверено, [Вероятно] — сильный вывод, [Предположение] — оценка.",
        h_truth="1. Главное до оплаты",
        truth=[
            ("Выбран не тот вариант.", "На экране выбора стоит «Suitable for printing on: PVC/Wood/Nylon-like material/Artificial leather/Paper» за ¥544.5 (36 146 ₸) — "
             "масляная краска для пластика и кожзама. Для футболок и шоперов нужен вариант «Clothing/Fabric/Canvas bags/Paper», большой — ¥184.14 (12 224 ₸). "
             "Разница ¥360 ≈ 23 900 ₸ [Точно]. За ¥544.5 можно собрать почти всю рекомендуемую комплектацию ниже."),
            ("60×40 — это стол, а не поле печати.", "Продавец пишет: печать до 40×40 см [Точно]. Если 60×40 — размер шопера, набор подходит. "
             "Если 60×40 — размер рисунка, нужен другой станок и рама ≈80×100 см."),
            ("Рамы с сеткой в наборе нет.", "На главном фото: «丝印网版本店不定做，需客户朋友另行购买» — трафарет покупается отдельно [Точно]."),
            ("13 позиций не едут в Казахстан.", "В магазине ракелей помечены «Cannot deliver to this area»: резина ракельная, универсальный ракель, литой ракель, "
             "пластиковый и длинные шпатели, зажимы, головка станка, простой стол ¥144, алюминиевая рама, добавка против засыхания [Точно]. Ниже они собраны отдельно — не трать время."),
            ("Чёрные, красные и синие футболки не напечатать тем, что на скриншотах.", "Водная краска 34 цвета прозрачна. Нужны белый и цветной укрывистый胶浆, "
             "термофен для подсушки подложки и УФ-лампа для засветки — их нет ни в одном магазине [Точно]. Варианты с ценами — раздел 3."),
        ],
        h_basket="2. Рекомендуемая комплектация (всё с бесплатной доставкой)",
        cols_basket=["", "Позиция", "Кол-во", "¥ за шт.", "Сумма, ₸", "Магазин"],
        total="Итого по корзине", total_note="Цены рам и сетки — минимальные варианты; реальная сумма выше [Вероятно]. Краски для тёмного и засветка — раздел 3, сушка и химия — раздел 5.",
        grand="Ориентир полной стартовой закупки: корзина + разделы 3 и 5 + водные краски ≈ {lo:,} – {hi:,} ₸ [Предположение].",
        h_inkuv="3. Краски胶浆 и УФ-засветка — докупить",
        inkuv_intro=("Этих товаров нет на скриншотах. Цены взяты из поиска по 1688, Taobao и eBay 07.12.2026: 1688 — оптовая площадка, на Pinduoduo в розницу "
                     "цена обычно та же или на 10–30 % выше [Предположение]. Метки в колонке: [В] — цена из листинга [Вероятно], [П] — оценка [Предположение]."),
        cols_inkuv=["Позиция", "Поиск в Pinduoduo", "Кол-во", "¥ за шт.", "Сумма, ₸", ""],
        grp_ink="Краски胶浆", grp_uv="УФ-засветка", alt="альт.", conf={"p": "[В]", "g": "[П]"},
        inkuv_total="Итого по разделу 3", inkuv_src="Источники цен",
        h_catalog="4. Каталог позиций со скриншотов",
        lbl_cn="Название в магазине", lbl_price="Цена", lbl_store="Магазин", lbl_status="Доставка",
        st={"ok": "бесплатно в Казахстан", "no": "не доставляется", "ask": "не видно на скриншоте"},
        vd={"buy": "БРАТЬ", "opt": "ОПЦИЯ", "skip": "НЕ БРАТЬ", "no": "НЕ ДОСТАВЛЯЕТСЯ"},
        price_na="не видна",
        h_missing="5. Чего ещё нет на скриншотах — докупить",
        cols_missing=["Позиция", "Поиск в Pinduoduo", "Зачем", "¥ от–до"],
        missing_note="Цены — ориентир [Предположение]. Термофен, степлер, скотч и стекло для засветки быстрее взять на Kaspi.",
        h_colors="6. Краска и сетка по цвету футболки",
        cols_colors=["Футболка", "Краска", "Сетка", "Белая подложка"],
        colors_note=("Фиксация胶浆 и водной краски: 150–160 °C, 60–90 с термопрессом или утюгом через бумагу; проверка — стирка тестовой футболки при 40 °C [Вероятно]. "
                     "Шоперы: канвас печатать на 120目 в 2 прохода ракелем 65 Shore; спанбонд плавится около 160 °C — сушить на воздухе или при 120–130 °C [Вероятно]."),
        h_process="7. Техкарта: цветной принт на чёрной футболке",
        process=[
            "Макет: цветоделение, белая подложка на 0,3–0,5 мм уже цветов.",
            "Вывод на кальку A3 струйным принтером, усилитель черноты из пачки кальки.",
            "Сетку обезжирить, высушить.",
            "Эмульсия кюветой: 2 слоя со стороны печати, 1 со стороны ракеля; сушка горизонтально в темноте, не выше 35 °C.",
            "Засветка под стеклом; время подобрать тест-шкалой (LED 50 Вт — порядка 1–3 мин [Предположение]).",
            "Проявка водой, сушка, края заклеить скотчем, проколы закрыть эмульсией.",
            "Клей на платен, надеть футболку, выставить приводку и зазор 2–3 мм.",
            "Белый: 2 прохода → фен 20–40 с до сухой поверхности → цвет вторым трафаретом.",
            "Фиксация 150–160 °C, 60–90 с.",
            "Сразу промыть сетку водой; эмульсию снять порошком 脱膜粉, если рама нужна под новый макет.",
        ],
        h_questions="8. Вопросы продавцу — копировать в чат",
        q_note="Китайский текст отправлять как есть, перевод — для тебя.",
        h_project="9. Связь с проектом ScreenPrint",
        project=("Свой пресс M (стол 300×400) ещё на этапе прототипа. Набор за ¥184 — дешёвый способ начать печатать и получить эталон для сравнения приводки. "
                 "Открытый вопрос проекта о стандарте рам: основной — внутренний 50×60 для футболок и шоперов (поле до 30×40), 60×70 — крупные шоперы, 30×40 — логотипы. Рама 40×50 даёт поле всего около 26×30 см — меньше полной груди A3 [Вероятно]."),
        footer="Каталог ScreenPrint · составлен по скриншотам заказчика · цены на 07.12.2026",
        gallery_bad="Не доставляются в Казахстан — не заказывать",
    ),
    "zh": dict(
        font="WenQuanYi Zen Hei", title="丝网印刷设备与耗材采购目录",
        subtitle="T恤（白、黑、黄、红、蓝）及60×40cm以内帆布袋",
        meta=f"来源：2026-12-07 拼多多截图14张，三家店铺。汇率取自商品页：1 ¥ = {RATE:.2f} ₸。"
             "标记：[确定]——商品页可见或已核实；[可能]——有力推断；[推测]——估计。",
        h_truth="1. 付款前必读",
        truth=[
            ("规格选错了。", "选择页已选「适用于PVC/木材/仿尼龙/人造革/纸张」¥544.5（36 146 ₸）——油性油墨，用于塑料和皮革。"
             "T恤和帆布袋应选「衣服/布料/帆布袋/纸张」大号，¥184.14（12 224 ₸）。差价¥360≈23 900 ₸ [确定]。¥544.5几乎够买下面整套推荐清单。"),
            ("60×40是台面，不是印刷面积。", "卖家标注：印刷图文≤40×40cm [确定]。若60×40是帆布袋尺寸，可以用；若是图案尺寸，需要更大的印台和约80×100网框。"),
            ("套装不含网版。", "主图写明「丝印网版本店不定做，需客户朋友另行购买」[确定]。"),
            ("13个商品无法配送到哈萨克斯坦。", "刮刀店铺中标有「Cannot deliver to this area」：刮胶、通用刮板、铸铝刮刀、塑料及长调墨刀、夹具、机头、¥144简易跑台、铝框、防塞网剂 [确定]。下文单独列出，不必再看。"),
            ("截图中的材料印不了黑、红、蓝T恤。", "34色水性油墨是透明的。需要白色及彩色遮盖型胶浆、热风枪烘干白底、UV晒版灯——三家店都没有 [确定]。价格与选项见第3节。"),
        ],
        h_basket="2. 推荐采购清单（全部包邮到哈萨克斯坦）",
        cols_basket=["", "商品", "数量", "单价 ¥", "小计 ₸", "店铺"],
        total="清单合计", total_note="网框和网纱为最低规格价，实际金额更高 [可能]。深色油墨和晒版见第3节，烘干及辅料见第5节。",
        grand="完整起步采购参考：清单 + 第3、5节 + 水性油墨 ≈ {lo:,} – {hi:,} ₸ [推测]。",
        h_inkuv="3. 胶浆油墨与UV晒版——另购",
        inkuv_intro=("以下商品不在截图中。价格取自2026-12-07在1688、淘宝、eBay的搜索：1688为批发价，拼多多零售价通常相同或高10–30% [推测]。"
                     "标记：[可] 列表价 [可能]，[推] 估计 [推测]。"),
        cols_inkuv=["商品", "拼多多搜索词", "数量", "单价 ¥", "小计 ₸", ""],
        grp_ink="胶浆油墨", grp_uv="UV晒版", alt="备选", conf={"p": "[可]", "g": "[推]"},
        inkuv_total="第3节合计", inkuv_src="价格来源",
        h_catalog="4. 截图商品目录",
        lbl_cn="店铺商品名", lbl_price="价格", lbl_store="店铺", lbl_status="配送",
        st={"ok": "包邮到哈萨克斯坦", "no": "无法配送", "ask": "截图未显示"},
        vd={"buy": "购买", "opt": "可选", "skip": "不买", "no": "无法配送"},
        price_na="未显示",
        h_missing="5. 截图中仍缺少——需另购",
        cols_missing=["商品", "拼多多搜索词", "用途", "¥ 参考"],
        missing_note="价格为参考 [推测]。热风枪、钉枪、胶带、曝光玻璃可在哈萨克斯坦本地（Kaspi）更快买到。",
        h_colors="6. 按T恤颜色选择油墨和网纱",
        cols_colors=["T恤颜色", "油墨", "网纱", "白色打底"],
        colors_note=("胶浆和水浆固化：150–160 °C，60–90秒，用烫画机或隔纸熨烫；用40 °C水洗测试样衣 [可能]。"
                     "帆布袋：帆布用120目、65度刮刀印两遍；无纺布约160 °C熔化——自然晾干或120–130 °C [可能]。"),
        h_process="7. 工艺卡：黑色T恤彩色印花",
        process=[
            "设计稿分色，白底比彩色内缩0.3–0.5mm。",
            "喷墨打印到A3硫酸纸，使用随纸附送的增黑剂。",
            "网纱除油、晾干。",
            "上浆器涂感光胶：印刷面2遍，刮刀面1遍；避光平放干燥，不超过35 °C。",
            "压玻璃曝光；用测试条确定时间（50W LED约1–3分钟 [推测]）。",
            "清水显影、晾干，四周贴封网胶带，砂眼用感光胶补。",
            "台板涂台板胶，套上T恤，调好套位和2–3mm网距。",
            "白色印两遍 → 热风枪20–40秒表干 → 第二块网版印彩色。",
            "固化150–160 °C，60–90秒。",
            "立即用水洗网；换图时用脱膜粉脱膜。",
        ],
        h_questions="8. 咨询卖家的问题（可直接复制）",
        q_note="中文原文直接发送给卖家。",
        h_project="9. 与ScreenPrint项目的关系",
        project=("自制M型印台（台面300×400）仍在样机阶段。¥184套装是低成本开始印刷的方式，也可作为套位精度的对照。"
                 "项目网框标准建议：主力内径50×60（T恤和帆布袋，印花≤30×40），60×70用于大帆布袋，30×40用于胸标。40×50网框仅能印约26×30cm，小于A3满胸 [可能]。"),
        footer="ScreenPrint 采购目录 · 依据客户截图编制 · 价格截至2026-12-07",
        gallery_bad="无法配送到哈萨克斯坦——请勿下单",
    ),
}

# ---------------------------------------------------------------- helpers


def shade(cell, hex_fill):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), hex_fill)
    tcPr.append(shd)


def cell_margins(table, top=80, bottom=80, left=100, right=100):
    tblPr = table._tbl.tblPr
    mar = OxmlElement("w:tblCellMar")
    for k, v in (("top", top), ("left", left), ("bottom", bottom), ("right", right)):
        e = OxmlElement(f"w:{k}")
        e.set(qn("w:w"), str(v))
        e.set(qn("w:type"), "dxa")
        mar.append(e)
    tblPr.append(mar)


def borders(table, color="D8D2C6", size=4, inside=True):
    tblPr = table._tbl.tblPr
    b = OxmlElement("w:tblBorders")
    edges = ["top", "left", "bottom", "right"] + (["insideH", "insideV"] if inside else [])
    for e in edges:
        el = OxmlElement(f"w:{e}")
        el.set(qn("w:val"), "single")
        el.set(qn("w:sz"), str(size))
        el.set(qn("w:color"), color)
        b.append(el)
    tblPr.append(b)


def no_split(row):
    trPr = row._tr.get_or_add_trPr()
    e = OxmlElement("w:cantSplit")
    trPr.append(e)


def header_repeat(row):
    trPr = row._tr.get_or_add_trPr()
    e = OxmlElement("w:tblHeader")
    trPr.append(e)


def run(p, text, size=10, bold=False, color=INK, italic=False):
    r = p.add_run(text)
    r.font.size = Pt(size)
    r.bold = bold
    r.italic = italic
    r.font.color.rgb = color
    return r


def para(container, text="", size=10, bold=False, color=INK, align=None, after=4, before=0):
    p = container.add_paragraph()
    if text:
        run(p, text, size, bold, color)
    pf = p.paragraph_format
    pf.space_after = Pt(after)
    pf.space_before = Pt(before)
    pf.line_spacing = 1.2
    if align:
        p.alignment = align
    return p


def heading(doc, text, lang):
    p = para(doc, before=14, after=6)
    run(p, text, 15, True, NAVY)
    p.paragraph_format.keep_with_next = True
    return p


def set_fonts(doc, font):
    st = doc.styles["Normal"]
    st.font.name = font
    st.font.size = Pt(10)
    rpr = st.element.get_or_add_rPr()
    rf = rpr.find(qn("w:rFonts"))
    if rf is None:
        rf = OxmlElement("w:rFonts")
        rpr.append(rf)
    for k in ("w:ascii", "w:hAnsi", "w:eastAsia", "w:cs"):
        rf.set(qn(k), font)


def set_widths(table, widths):
    table.autofit = False
    tblPr = table._tbl.tblPr
    lay = OxmlElement("w:tblLayout")
    lay.set(qn("w:type"), "fixed")
    tblPr.append(lay)
    grid = table._tbl.tblGrid
    for gc, w in zip(grid.findall(qn("w:gridCol")), widths):
        gc.set(qn("w:w"), str(int(w.twips if hasattr(w, "twips") else w / 635)))
    for row in table.rows:
        for j, w in enumerate(widths):
            row.cells[j].width = w


def money_kzt(cny):
    return round(cny * RATE / 10) * 10


def fmt_kzt(v, lang):
    s = f"{v:,}".replace(",", " ")
    return s + " ₸"


def fmt_cny(v):
    return "—" if v is None else (f"¥{v:g}")


def img_path(i):
    return os.path.join(IMG, i + ".jpg")


# ---------------------------------------------------------------- построение


def build(lang):
    L = T[lang]
    by_id = {i["id"]: i for i in ITEMS}
    doc = Document()
    set_fonts(doc, L["font"])
    sec = doc.sections[0]
    sec.page_width, sec.page_height = Cm(21), Cm(29.7)
    sec.left_margin = sec.right_margin = Cm(1.8)
    sec.top_margin, sec.bottom_margin = Cm(1.6), Cm(1.6)
    # колонтитул
    fp = sec.footer.paragraphs[0]
    run(fp, L["footer"], 8, color=GREY)
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER

    # ---- обложка
    para(doc, after=0, before=40)
    p = para(doc, after=6)
    run(p, "SCREENPRINT · 2026-12-07", 9, True, OCHRE)
    p = para(doc, after=8)
    run(p, L["title"], 26, True, NAVY)
    p = para(doc, after=18)
    run(p, L["subtitle"], 13, False, GREY)
    doc.add_picture(img_path("kit_textile_large"), width=Cm(11))
    doc.paragraphs[-1].alignment = WD_ALIGN_PARAGRAPH.LEFT
    para(doc, L["meta"], 9, color=GREY, before=12)
    doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)

    # ---- 1. главное
    heading(doc, L["h_truth"], lang)
    for i, (head, body) in enumerate(L["truth"], 1):
        t = doc.add_table(rows=1, cols=1)
        borders(t, "E8C9A0" if i > 1 else "D9A79F", 6)
        cell_margins(t, 120, 120, 160, 160)
        c = t.rows[0].cells[0]
        shade(c, FILL_BAD if i == 1 else FILL_ACCENT)
        p = c.paragraphs[0]
        run(p, f"{i}. {head} ", 10.5, True, BAD if i == 1 else NAVY)
        run(p, body, 10, False, INK)
        p.paragraph_format.line_spacing = 1.2
        para(doc, after=2)

    # ---- 2. корзина
    doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)
    heading(doc, L["h_basket"], lang)
    cols = L["cols_basket"]
    t = doc.add_table(rows=1, cols=len(cols))
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    borders(t)
    cell_margins(t, 60, 60, 80, 80)
    widths = [Cm(1.9), Cm(7.0), Cm(1.4), Cm(1.9), Cm(2.3), Cm(2.9)]
    hdr = t.rows[0]
    header_repeat(hdr)
    for j, h in enumerate(cols):
        c = hdr.cells[j]
        shade(c, FILL_HEAD)
        run(c.paragraphs[0], h, 8.5, True, RGBColor(0xFF, 0xFF, 0xFF))
    total = 0.0
    for n, iid in enumerate(BASKET):
        it = by_id[iid]
        qty = it.get("qty", 1)
        sub = it["price"] * qty
        total += sub
        r = t.add_row()
        no_split(r)
        cells = r.cells
        cells[0].paragraphs[0].add_run().add_picture(img_path(iid), width=Cm(1.6))
        p = cells[1].paragraphs[0]
        run(p, it[lang + "_name"], 9.5, True, NAVY)
        p2 = cells[1].add_paragraph()
        run(p2, it["cn"], 8, False, GREY)
        run(cells[2].paragraphs[0], str(qty), 9.5)
        run(cells[3].paragraphs[0], fmt_cny(it["price"]), 9.5)
        run(cells[4].paragraphs[0], fmt_kzt(money_kzt(sub), lang), 9.5, True)
        run(cells[5].paragraphs[0], it["store"], 9.5, color=GREY)
        for c in cells:
            c.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
        if n % 2:
            for c in cells:
                shade(c, FILL_SOFT)
    r = t.add_row()
    no_split(r)
    m = r.cells[0].merge(r.cells[3])
    run(m.paragraphs[0], L["total"], 10, True, NAVY)
    run(r.cells[4].paragraphs[0], fmt_kzt(money_kzt(total), lang), 10, True, NAVY)
    run(r.cells[5].paragraphs[0], f"¥{total:.2f}", 9.5, True, GREY)
    for c in r.cells:
        shade(c, FILL_ACCENT)
    set_widths(t, widths)
    para(doc, L["total_note"], 9, color=GREY, before=6)
    # полный ориентир
    miss_lo = sum(m[4] for m in MISSING)
    miss_hi = sum(m[5] for m in MISSING)
    ink_lo, ink_hi = 50, 100  # 4–6 банок водной краски [Предположение]
    iu_lo = sum(r[4] * r[5] for r in INK_UV)
    iu_hi = sum(r[4] * r[6] for r in INK_UV)
    lo = money_kzt(total + iu_lo + miss_lo + ink_lo)
    hi = money_kzt(total * 1.25 + iu_hi * 1.3 + miss_hi + ink_hi)
    p = para(doc, before=4)
    run(p, L["grand"].format(lo=lo, hi=hi).replace(",", " "), 10, True, OCHRE)
    p = para(doc, before=8, after=2)
    for k in ("S1", "S2", "S3"):
        q = para(doc, after=1)
        run(q, f"{k}: ", 9, True, NAVY)
        run(q, STORES[k][lang], 9, color=GREY)

    # ---- 3. краски胶浆 и засветка
    doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)
    heading(doc, L["h_inkuv"], lang)
    para(doc, L["inkuv_intro"], 9, color=GREY, after=8)
    t = doc.add_table(rows=1, cols=6)
    borders(t)
    cell_margins(t, 60, 60, 80, 80)
    header_repeat(t.rows[0])
    for j, h in enumerate(L["cols_inkuv"]):
        shade(t.rows[0].cells[j], FILL_HEAD)
        run(t.rows[0].cells[j].paragraphs[0], h, 8.5, True, RGBColor(0xFF, 0xFF, 0xFF))
    sum_lo = sum_hi = 0.0
    for g, gname in (("ink", L["grp_ink"]), ("uv", L["grp_uv"])):
        r = t.add_row()
        m = r.cells[0].merge(r.cells[5])
        shade(m, FILL_ACCENT)
        run(m.paragraphs[0], gname.upper(), 9, True, OCHRE)
        for grp, ru, zh, query, qty, plo, phi, conf, nru, nzh in INK_UV:
            if grp != g:
                continue
            r = t.add_row()
            no_split(r)
            c = r.cells
            run(c[0].paragraphs[0], ru if lang == "ru" else zh, 9, True, NAVY if qty else GREY)
            q = c[0].add_paragraph()
            run(q, nru if lang == "ru" else nzh, 8, False, GREY)
            run(c[1].paragraphs[0], query, 9)
            run(c[2].paragraphs[0], str(qty) if qty else L["alt"], 9, color=INK if qty else GREY)
            run(c[3].paragraphs[0], f"¥{plo:g}" if plo == phi else f"¥{plo:g}–{phi:g}", 9)
            if qty:
                sum_lo += qty * plo
                sum_hi += qty * phi
                a, b = money_kzt(qty * plo), money_kzt(qty * phi)
                txt = fmt_kzt(a, lang) if a == b else f"{a:,}–{b:,} ₸".replace(",", " ")
                run(c[4].paragraphs[0], txt, 9, True)
            else:
                run(c[4].paragraphs[0], "—", 9, color=GREY)
            run(c[5].paragraphs[0], L["conf"][conf], 8.5, True, OK if conf == "p" else WARN)
            for cc in c:
                cc.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
    r = t.add_row()
    no_split(r)
    m = r.cells[0].merge(r.cells[3])
    run(m.paragraphs[0], L["inkuv_total"], 10, True, NAVY)
    run(r.cells[4].paragraphs[0], f"{money_kzt(sum_lo):,}–{money_kzt(sum_hi):,} ₸".replace(",", " "), 9.5, True, NAVY)
    run(r.cells[5].paragraphs[0], f"¥{sum_lo:.0f}–{sum_hi:.0f}", 8, True, GREY)
    for c in r.cells:
        shade(c, FILL_ACCENT)
    set_widths(t, [Cm(6.3), Cm(3.5), Cm(1.3), Cm(2.0), Cm(3.0), Cm(1.3)])
    p = para(doc, before=8, after=2)
    run(p, L["inkuv_src"], 8.5, True, GREY)
    for sru, szh, url in INK_UV_SOURCES:
        para(doc, f"{sru if lang == 'ru' else szh}: {url}", 7.5, color=GREY, after=0)

    # ---- 4. каталог
    doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)
    heading(doc, L["h_catalog"], lang)
    vd_col = {"buy": OK, "opt": WARN, "skip": BAD, "no": BAD}
    for gid, gru, gzh in GROUPS:
        items = [i for i in ITEMS if i["grp"] == gid and i["status"] != "no"]
        if not items:
            continue
        p = para(doc, before=10, after=4)
        run(p, (gru if lang == "ru" else gzh).upper(), 10, True, OCHRE)
        p.paragraph_format.keep_with_next = True
        for it in items:
            t = doc.add_table(rows=1, cols=2)
            borders(t, "D8D2C6", 4, inside=False)
            cell_margins(t, 100, 100, 120, 120)
            r = t.rows[0]
            no_split(r)
            set_widths(t, [Cm(5.2), Cm(12.2)])
            a, b = r.cells
            a.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            a.paragraphs[0].add_run().add_picture(img_path(it["id"]), width=Cm(4.8))
            p = b.paragraphs[0]
            run(p, L["vd"][it["verdict"]], 8.5, True, vd_col[it["verdict"]])
            p = b.add_paragraph()
            run(p, it[lang + "_name"], 12, True, NAVY)
            p.paragraph_format.space_after = Pt(4)
            for lbl, val in ((L["lbl_cn"], it["cn"]),
                             (L["lbl_price"], (fmt_cny(it["price"]) + (f"  ≈ {fmt_kzt(money_kzt(it['price']), lang)}" if it["price"] else "")) if it["price"] else L["price_na"]),
                             (L["lbl_store"], STORES[it["store"]][lang]),
                             (L["lbl_status"], L["st"][it["status"]])):
                q = b.add_paragraph()
                q.paragraph_format.space_after = Pt(1)
                run(q, lbl + ": ", 8.5, True, GREY)
                run(q, val, 8.5, False, INK)
            q = b.add_paragraph()
            q.paragraph_format.space_before = Pt(4)
            q.paragraph_format.line_spacing = 1.2
            run(q, it[lang], 9.5)
            para(doc, after=4)

    # галерея недоставляемых
    bad = [i for i in ITEMS if i["status"] == "no"]
    p = para(doc, before=12, after=6)
    run(p, L["gallery_bad"].upper(), 10, True, BAD)
    p.paragraph_format.keep_with_next = True
    per = 4
    t = doc.add_table(rows=0, cols=per)
    borders(t, "E7C2BD", 4)
    cell_margins(t, 60, 60, 60, 60)
    for k in range(0, len(bad), per):
        r = t.add_row()
        no_split(r)
        for j in range(per):
            c = r.cells[j]
            c.width = Cm(4.35)
            if k + j >= len(bad):
                continue
            it = bad[k + j]
            c.paragraphs[0].add_run().add_picture(img_path(it["id"]), width=Cm(3.2))
            q = c.add_paragraph()
            run(q, it[lang + "_name"], 8, True, NAVY)
            q = c.add_paragraph()
            run(q, f"{fmt_cny(it['price'])} · {it[lang]}", 7.5, color=GREY)
    set_widths(t, [Cm(4.35)] * per)

    # ---- 4. докупить
    doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)
    heading(doc, L["h_missing"], lang)
    cols = L["cols_missing"]
    t = doc.add_table(rows=1, cols=4)
    borders(t)
    cell_margins(t, 60, 60, 80, 80)
    header_repeat(t.rows[0])
    for j, h in enumerate(cols):
        shade(t.rows[0].cells[j], FILL_HEAD)
        run(t.rows[0].cells[j].paragraphs[0], h, 8.5, True, RGBColor(0xFF, 0xFF, 0xFF))
    for n, (ru, zh_q, why_ru, why_zh, lo_, hi_) in enumerate(MISSING):
        r = t.add_row()
        no_split(r)
        run(r.cells[0].paragraphs[0], ru if lang == "ru" else MISSING_ZH[n], 9, True, NAVY)
        run(r.cells[1].paragraphs[0], zh_q, 9, False, INK)
        run(r.cells[2].paragraphs[0], why_ru if lang == "ru" else why_zh, 9)
        run(r.cells[3].paragraphs[0], f"¥{lo_}–{hi_}", 9)
        if n % 2:
            for c in r.cells:
                shade(c, FILL_SOFT)
    set_widths(t, [Cm(4.6), Cm(4.2), Cm(6.4), Cm(2.2)])
    para(doc, L["missing_note"], 9, color=GREY, before=6)

    # ---- 5. цвета
    heading(doc, L["h_colors"], lang)
    cols = L["cols_colors"]
    t = doc.add_table(rows=1, cols=4)
    borders(t)
    cell_margins(t, 60, 60, 80, 80)
    for j, h in enumerate(cols):
        shade(t.rows[0].cells[j], FILL_HEAD)
        run(t.rows[0].cells[j].paragraphs[0], h, 8.5, True, RGBColor(0xFF, 0xFF, 0xFF))
    swatch = {"Белая": "FFFFFF", "Жёлтая": "F3D34A", "Красная": "C8322B", "Синяя": "2F4F9A", "Чёрная": "1E1E1E"}
    for cru, czh, iru, izh, mesh, uru, uzh in COLOR_TABLE:
        r = t.add_row()
        no_split(r)
        c0 = r.cells[0]
        run(c0.paragraphs[0], "■ ", 12, True, RGBColor.from_string(swatch[cru]) if cru != "Белая" else RGBColor(0xD8, 0xD2, 0xC6))
        run(c0.paragraphs[0], cru if lang == "ru" else czh, 9.5, True, NAVY)
        run(r.cells[1].paragraphs[0], iru if lang == "ru" else izh, 9)
        run(r.cells[2].paragraphs[0], mesh, 9)
        run(r.cells[3].paragraphs[0], uru if lang == "ru" else uzh, 9)
    set_widths(t, [Cm(3.0), Cm(7.4), Cm(2.8), Cm(4.2)])
    para(doc, L["colors_note"], 9, color=GREY, before=6)

    # ---- 6. техкарта
    heading(doc, L["h_process"], lang)
    for k, s in enumerate(L["process"], 1):
        p = para(doc, after=3)
        p.paragraph_format.left_indent = Cm(0.7)
        p.paragraph_format.first_line_indent = Cm(-0.7)
        run(p, f"{k}.\t", 10, True, OCHRE)
        run(p, s, 10)

    # ---- 7. вопросы
    heading(doc, L["h_questions"], lang)
    para(doc, L["q_note"], 9, color=GREY)
    t = doc.add_table(rows=0, cols=1)
    borders(t, "D8D2C6", 4)
    cell_margins(t, 100, 100, 140, 140)
    for k, (zh_q, ru_q) in enumerate(QUESTIONS, 1):
        r = t.add_row()
        no_split(r)
        c = r.cells[0]
        if k % 2:
            shade(c, FILL_SOFT)
        p = c.paragraphs[0]
        run(p, f"{k}. ", 10, True, OCHRE)
        r1 = run(p, zh_q, 10, True, NAVY)
        r1.font.name = "WenQuanYi Zen Hei"
        r1._element.rPr.rFonts.set(qn("w:eastAsia"), "WenQuanYi Zen Hei")
        if lang == "ru":
            q = c.add_paragraph()
            run(q, ru_q, 9, False, GREY)

    # ---- 8. проект
    heading(doc, L["h_project"], lang)
    para(doc, L["project"], 10)

    name = f"catalog-{lang}"
    path = os.path.join(OUT, name + ".docx")
    doc.core_properties.title = L["title"]
    doc.core_properties.author = "ScreenPrint"
    doc.save(path)
    return path


def to_pdf(path):
    subprocess.run(["soffice", "--headless", "--convert-to", "pdf", "--outdir", OUT, path],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


if __name__ == "__main__":
    for lang in ("ru", "zh"):
        p = build(lang)
        to_pdf(p)
        print("ok", p)
