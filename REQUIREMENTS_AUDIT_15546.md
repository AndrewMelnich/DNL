# Перепроверка обязательных требований (#15546)

**Дата:** 2026-11-25  
**Контекст:** пункт 1 задачи [#15545](https://chipsa2.planfix.ru/task/15545) — перепроверить выполнение вложенных требований [#15546](https://chipsa2.planfix.ru/task/15546).  
**Стенд:** https://dnl.chipsa.ru/ (Basic Auth)  
**Метод:** live HTML/XML + браузерная консоль (Playwright) + чтение темы `frame` в репозитории. Код и контент **не менялись**.

**Итог:** обязательный блок закрыт частично. Критичные расхождения — `changefreq` в sitemap, порядок хлебных крошек, EN «Home» в крошках, неполный favicon-набор, EN-ссылка Cookies ведёт на Privacy, скрипта `test:general` нет. Остальное в основном сделано или неприменимо к типу сайта.

| ID | Требование | Вердикт |
|---:|---|---|
| 15560 | Open Graph и favicon | Частично |
| 15562 | Автотесты | Частично / не подтверждено локально |
| 15572 | UTM Chipsa | OK |
| 15575 | Формы обратной связи | Частично |
| 15593 | Микроразметка | Частично (каталог N/A) |
| 15608 | sitemap.xml / sitemap.html | Частично |
| 15619 | WebView | Не проверено в реальных WebView |
| 15627 | Чистая консоль | OK с оговоркой |
| 15631 | Хлебные крошки | Не ок |
| 15633 | JS-бандл / code splitting | Частично |
| 15645 | Персданные / Cookie | Частично |
| 15649 | Без JS | OK |

---

## 15560 — Open Graph и favicon

**Вердикт: частично**

### Open Graph — OK
- На главной и внутренних есть `og:locale`, `og:title`, `og:url`, `og:site_name`, `og:image` (+ width/height/type), Twitter card.
- OG-картинка: `https://dnl.chipsa.ru/wp-content/uploads/2026/10/dnl-og.png`, размер в мета **1200×628** (ожидание ТЗ ~1200×630 — допустимо).

Замечания по наполнению (не блокеры OG как такового):

- EN home: `og:site_name` / title завязаны на «Главная страница» вместо бренда DNL Capital.  
  **Как исправить:** в WP Admin → Polylang/настройки сайта для EN задать Site Title = `DNL Capital` (сейчас, судя по разметке, EN blogname = «Главная страница»). Затем в Yoast → Search Appearance / Social проверить title template для homepage EN и при необходимости задать фиксированный SEO title / OG title. Пересобрать кэш, если есть.

- Отдельные OG под публикации через Yoast возможны, но дефолтный image часто общий.  
  **Как исправить:** для ключевых статей в Yoast → Social загрузить уникальный OG 1200×630; дефолтный OG в Yoast → Social оставить брендовый с логотипом по ТЗ клиента.

### Favicon — частично
- Есть WP Site Icon: один PNG `dnl_favicon_5.png` (**64×64**), подключен как `icon` 32/192 и `apple-touch-icon`.
- Нет полного набора realfavicongenerator (версии default / Android / iOS): нет `favicon.ico`, `site.webmanifest`, отдельных android-chrome 192/512, safari pinned tab и т.п.
- Для Organization.logo используется другой ассет (`dnl-web-clip.png` 256×256) — это плюс, но не заменяет favicon-пакет.

**Как исправить:**
1. Подготовить мастер-иконку (упрощённый знак DNL) и прогнать через [realfavicongenerator.net](https://realfavicongenerator.net/).
2. Выгрузить пакет (`favicon.ico`, `favicon-16/32`, `apple-touch-icon`, `android-chrome-192/512`, `site.webmanifest`, опционально safari pinned tab) в uploads или `dist/img/favicon/`.
3. Подключить в `wp_head` (через Yoast/Site Icon недостаточно для полного набора — либо кастомный кусок в `header.php` / `inc/wp/…`, либо плагин, который вставляет весь пакет).
4. В WordPress → Настройки → Основные обновить Site Icon на качественный исходник ≥512×512.
5. Проверить вкладку браузера, iOS «Add to Home Screen», Android Chrome.

---

## 15562 — Прогнать автотесты

**Вердикт: частично / локально не зелёные**

Требование:
- `npm run test` (в CI)
- `npm run test:general`

Факты:
- В `package.json` есть `test`, `test:dev`, `test:browser`, `check`. Скрипта **`test:general` нет**.
- CI (`.github/workflows/staging.yml`) гоняет `npm run check`, `build`, `test:browser`, `test:dev` на Node 24 — это ближе к актуальному процессу, чем устаревшая формулировка Planfix.
- Локально в этой среде `node_modules` отсутствует; после запуска `node --test build/tests/*.test.js` на Node 20: **37 pass / 5 fail** из‑за окружения (`vite`/`sharp`/`gsap`/`postcss` не установлены; `sha256sum` нет на macOS в staging-deploy тесте). Это **не доказательство**, что CI красный.

**Как исправить:**
1. В Planfix #15562 заменить устаревший `npm run test:general` на актуальные команды: `npm run check`, `npm run test:browser`, `npm run test:dev` (как в CI).
2. Локально: Node ≥24 → `npm ci` → `npm run check` → `npm run build` → `npm run test:browser` → `npm run test:dev`.
3. Для macOS в staging-deploy тесте либо гонять в Linux/CI, либо в моке/окружении теста обеспечить `sha256sum` (symlink на `shasum -a 256` в PATH фикстуры) — чинить только если тест реально нужен локально на Darwin.
4. К закрытию задачи приложить ссылку на зелёный CI run или лог команд выше.

---

## 15572 — UTM-метка Chipsa

**Вердикт: OK**

- В футере есть «Made in Chipsa».
- RU: `http://chipsa.ru/?utm_source=dnl&utm_medium=works&utm_campaign=all`
- EN: `https://chipsa.ru/?utm_source=dnl&utm_medium=works&utm_campaign=all`
- Логика в `get_chipsa_project_url()` (`inc/#helpers.php`): `utm_source` = поддомен (`dnl`), medium/campaign как в требовании.

Замечаний нет. Правки не требуются.

---

## 15575 — Формы обратной связи

**Вердикт: частично** (вложенный чек-лист Planfix пуст; сверка по фактической разметке + ТЗ SEO/GEO)

На сайте три CF7: newsletter (email), контакты (имя/email/phone), предложение проекта (поля + file upload + budget).

Сделано:
- Чекбокс согласия `acceptance-999` + ссылка на политику.
- Honeypot (плагин CF7 Honeypot).
- Клиентская валидация темы (`contact-forms.js` / `form-validation.js`), кастомные сообщения через `_frame_cf7_messages`.
- Drag&drop upload для формы проекта.
- Отдельные UI успех/ошибка в JS-слое темы.

Риски / пробелы:

- Успешную доставку на `den@adsbase.com` в аудите не подтверждал.  
  **Как исправить:** совместно с бэком проверить SMTP (`inc/forms/smtp.php` / WP Mail SMTP), сделать тестовые отправки всех трёх форм на стенде и в проде; зафиксировать скрин/письмо в задаче. Получатель — из комментария Planfix (`den@adsbase.com`).

- События аналитики форм (start / error / success) в теме не найдены.  
  **Как исправить:** после появления ТЗ SEO по событиям повесить dataLayer/ym-цели на `wpcf7mailsent` / `wpcf7invalid` / первый focus поля в `contact-forms.js` (или через GTM listeners). Пока ТЗ нет — зафиксировать в Planfix как отложенное, не блокер вёрстки.

- CleanTalk планировали купить — на фронте следов нет (только honeypot).  
  **Как исправить:** купить/активировать CleanTalk Anti-Spam для WP на почту админа сайта; проверить, что CF7 не ломается и легитимные заявки проходят. Honeypot оставить как доп. слой.

- Все aria-label форм = «Контактная форма».  
  **Как исправить:** в CF7 → каждая форма → задать уникальный title (например «Newsletter», «Leave contacts», «Propose a project» / RU-аналоги) — CF7 прокидывает его в `aria-label`.

---

## 15593 — Микроразметка

**Вердикт: частично** (товарный каталог неприменим)

| Схема | Статус |
|---|---|
| Product / IndividualProduct | N/A — каталога товаров нет |
| BreadcrumbList | Есть (Yoast JSON-LD + HTML microdata в `Pretty_Breadcrumb`) |
| Organization | Есть в JSON-LD; контакты/описание/sameAs заполнены |

Замечания по качеству Organization (контент):

- `telephone`: `+78000000000` выглядит как заглушка.  
  **Как исправить:** в ACF-поле organization (то, что читает `frame_yoast_organization_data` в `inc/seo/yoast.php`) проставить реальный телефон или очистить поле, чтобы заглушка не уходила в JSON-LD.

- В шапке/футере соцссылки `https://instagram.com` / `https://linkedin.com` без профиля, в schema `sameAs` — полные URL `.../dnl_capital`.  
  **Как исправить:** в ACF/опциях соцссылок (`template-parts/social-links`) проставить те же канонические профили, что в Yoast Organization sameAs (instagram/linkedin/facebook/x/telegram). После этого сверить видимый HTML и JSON-LD.

- Проверку Rich Results UI не прогонял.  
  **Как исправить:** прогнать главную, статью и внутреннюю через [Google Rich Results Test](https://search.google.com/test/rich-results) и [Яндекс.Микроразметка](https://webmaster.yandex.ru/tools/microtest/); при ошибках — править Yoast schema / ACF данные, не выдумывать Product-разметку.

Product/IndividualProduct не внедрять: каталога нет, разметка была бы спамом для SEO.

---

## 15608 — sitemap.xml и sitemap.html

**Вердикт: частично**

Сделано:
- Yoast `sitemap_index.xml` + `post` / `page` / `category` sitemaps отдают 200.
- Есть `lastmod`, `priority`, `changefreq`.
- Priority: главные `1.0`, категории `0.9`, служебные/посты `0.7` — соответствует правилам для текущей структуры.
- HTML sitemap: https://dnl.chipsa.ru/sitemap.html/ — работает.

Несоответствие требованию:

- В коде (`inc/seo/sitemap.php`) и на стенде **`changefreq` = `weekly`**, в Planfix требуется **`monthly`**.  
  **Как исправить:** в фильтре `wpseo_sitemap_url` заменить строку  
  `$fields = "\t<changefreq>weekly</changefreq>\n";`  
  на  
  `$fields = "\t<changefreq>monthly</changefreq>\n";`  
  Задеплоить тему, открыть любой `*-sitemap.xml` и убедиться, что везде `monthly`. При необходимости сбросить sitemap-кэш Yoast (SEO → General → Features → XML sitemaps off/on или очистка кэша).

Прочее:

- Staging `noindex` — ок до прода.  
  **Как исправить при релизе:** снять Basic Auth/ Dilallow, в Yoast выключить «Discourage search engines», проверить `robots.txt` и meta robots.

- EN `/en/cookies/` → 301 на RU `/cookies/` — см. 15645.  
  **Как исправить:** см. блок 15645 (завести EN-перевод страницы cookies и связать в Polylang).

---

## 15619 — WebView (VK / Instagram / FB / Telegram)

**Вердикт: не проверено в целевых WebView**

- Десктопный Chromium: страницы открываются, базовая навигация живая.
- Реальные in-app браузеры соцсетей не эмулировались.
- В теме есть copy-link под Instagram/TikTok — не замена проверке.

**Как исправить / закрыть пункт:**
1. Прогнать стенд в BrowserStack (Live) или на устройствах: VK, Instagram, Facebook, Telegram in-app browser (iOS + Android).
2. Чек-лист: первый экран, меню, якорные ссылки, попапы форм, cookie-баннер, скролл/Lenis, отправка формы, копирование ссылки статьи.
3. Типовые фиксы при поломках: `100vh`/`dvh`, `-webkit-fill-available`, отключение smooth-scroll в WebView UA, `position: fixed` для header/banner, `overflow` на `html/body`.
4. Зафиксировать скрины/короткое видео в подзадаче #15619; баги — комментариями в конкретных тикетах.

---

## 15627 — Чистая консоль

**Вердикт: OK с оговоркой**

Проверены: `/`, `/publikaczii/`, статья, `/cookies/`.

- Ошибок и warning нет.
- Единственный шум: `JQMIGRATE: Migrate is installed, version 3.4.1` (лог jQuery Migrate из WP core).

**Как исправить (опционально):**
- Полный обход: пройти основные шаблоны (home RU/EN, archive, single, privacy, cookies, 404, sitemap.html) с открытой консолью.
- JQMIGRATE: не ошибка темы. Убрать можно только отключив jQuery Migrate на проде осторожным сниппетом/`wp_default_scripts`, если jQuery-зависимости плагинов это переживают. Для закрытия требования обычно достаточно отсутствия error/warning от темы — текущий log можно оставить или явно согласовать как допустимый.

---

## 15631 — Хлебные крошки

**Вердикт: не ок**

| Правило | Факт |
|---|---|
| На всех кроме главной | OK (на home нет) |
| Последний не ссылка | OK (`li.active` + `span`, без `<a>`) |
| Первый ≠ «Главная», а бренд/деятельность | RU: **«DNL Capital»** — OK; EN: **«Home»** — **нарушение** |
| Сразу после хедера | **Нарушение:** в `header.php` крошки рендерятся **до** `<header>` |
| Скрыты для роботов, если нет в дизайне | Desktop видимы; `<1024px` скрыты CSS, HTML остаётся — для SEO ок |

**Как исправить:**

1. **Порядок в DOM (после хедера):** в `header.php` перенести блок  
   `if (!is_front_page() && !is_404()) { get_template_part('template-parts/breadcrumbs'); }`  
   **ниже** разметки `<header class="header …">…</header>`. Проверить, что визуально крошки не уехали (header fixed/absolute — возможно, понадобится лишь лёгкая правка отступов в `.breadcrumbs` в `_global.scss`).

2. **EN «Home» → бренд:** в `inc/seo/breadcrumbs.php` функция `frame_localize_breadcrumb_home` сейчас принудительно ставит `$links[0]['text'] = 'Home'`. Заменить на бренд, например `DNL Capital` (или `get_bloginfo('name')` / локализованное имя из ACF), либо удалить этот override, если Yoast уже отдаёт нужный текст. Сверить и видимые крошки, и Yoast BreadcrumbList schema (фильтр `wpseo_breadcrumb_links` влияет на оба).

3. После правок проверить RU/EN: archive, single, privacy, cookies — последний элемент не ссылка, первый = бренд.

---

## 15633 — Оптимизирован JS-бандл / code splitting

**Вердикт: частично**

- Основной бандл: `dist/js/app.min.js` ≈ **290 KB** (uncompressed).
- Отдельно вынесен только `page-transition.js` (~1.8 KB).
- Динамический `import()` по сути для `intl-tel-input/utils`; GSAP / Swiper / Lenis в общем app-бандле.
- Один entry `app` — code splitting минимальный.

**Как исправить (по приоритету пользы):**
1. Вынести тяжёлые фичи в dynamic import по наличию DOM: Swiper — только если есть слайдер; GSAP/ScrollTrigger/анимации — если есть секции с анимацией; intl-tel-input уже частично так сделан.
2. В `vite.config.js` настроить `manualChunks` / сохранить `chunkFileNames` для vendor (gsap, swiper, lenis) отдельными файлами, подгружаемыми по необходимости.
3. Не дробить критичный above-the-fold ради дробления: меню/header/cookies/page-transition лучше оставить в primary path.
4. После `npm run build` сверить Network: главный `app.min.js` должен похудеть, чанки — грузиться только на страницах с фичей; прогнать `test:browser` и Lighthouse.

Если продукт/менеджмент принимают текущий монобандл как достаточный — зафиксировать решение в Planfix, чтобы пункт не висел открытым.

---

## 15645 — Персональные данные. Cookie

**Вердикт: частично**

Сделано:
- Баннер cookie + кнопка принятия (`cookie=1`, 30 дней).
- Страницы политик в HTML: `/politika-konfidenczialnosti/`, `/cookies/` (+ EN privacy).
- На `/cookies/` есть чекбоксы обязательных и статистических cookie; выбор пишется в document.cookie.
- Ссылки в RU-футере на privacy и cookies разведены.

Проблемы:

- EN футер: и Privacy, и Cookies ведут на `/en/privacy-policy/`; `/en/cookies/` → 301 на RU.  
  **Как исправить:**
  1. Создать EN-страницу Cookie Policy (перевод RU `/cookies/`) и связать переводы в Polylang.
  2. В ACF/опциях футера EN поле `footer_kuki` указать URL EN cookie-страницы (сейчас, судя по HTML, туда попал privacy).
  3. Убедиться, что `/en/cookies/` (или выбранный slug) отдаёт 200, а не редирект на RU.
  4. Проверить футер EN: две разные ссылки — Privacy и Cookies.

- Нет gate аналитики по `cookies-acceptance-stats`.  
  **Как исправить:** при подключении Metrika/GTM грузить скрипт только если cookie статистики = `1` (читать то же имя, что пишет `cookies.js` / страница cookies). На отказе — не вставлять тег / вызывать `ym(..., 'destroy')` / аналог GTM. Баннер «Принять» при необходимости дополнительно выставлять stats=`1`. Пока счётчиков нет — можно оставить как есть, но заложить API до установки аналитики.

- Баннер только «принять», гранулярный выбор на странице cookies.  
  **Как исправить:** если дизайн/ТЗ требуют выбор в баннере — добавить ссылку «Настройки» на `/cookies/` (или мини-UI). Если согласовано «принять + настройки на отдельной странице» (как в ОС по макетам) — достаточно починить EN-ссылку; менять баннер не обязательно.

---

## 15649 — Доступность с выключенным JS

**Вердикт: OK**

- Контент главной в исходном HTML; серверные ссылки; `no-js` → `js`.
- Интерактивы без JS деградируют ожидаемо.

Замечаний, блокирующих пункт, нет.  
**Опционально усилить:** для archive публикаций убедиться, что «Загрузить ещё» дублируется обычной пагинацией/ссылками в HTML (требование SEO/GEO из клиентского ТЗ) — это уже вне узкого чек-листа #15649, но полезно проверить отдельно.

---

## Что чинить в первую очередь

1. **sitemap `changefreq`:** `weekly` → `monthly` в `inc/seo/sitemap.php`.
2. **Хлебные крошки:** вывод после `<header>`; EN первый пункт = бренд, не `Home`.
3. **Favicon-пакет** realfavicongenerator.
4. **EN Cookies:** перевод страницы + корректная ссылка в футере.
5. **Автотесты:** актуализировать формулировку Planfix; приложить зелёный CI.
6. **Формы:** SMTP/доставка + CleanTalk; уникальные aria-label; аналитика — по ТЗ.
7. **Контент schema/UI:** реальный телефон; живые URL соцсетей в шапке/футере.

---

## Ограничения аудита

- Не отправлял заявки с форм и не менял cookie до проверки сторонних счётчиков (их на стенде нет).
- Не гонял Yandex/Google microdata UI и реальные WebView соцсетей.
- Не ставил зависимости и не чинил локальные тесты — вердикт по тестам опирается на наличие скриптов/CI и пробный прогон без `npm ci`.
- Вложенные чек-листы Planfix у задач «Формы» и «Cookie» пусты; критерии восстановлены из описаний задач, ТЗ SEO/GEO и фактической реализации.
