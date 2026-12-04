# OLA — текущее состояние проекта

## Content maintenance retirement — на независимой проверке

По решению владельца после перехода на Sanity-first команды `content:migrate`, `content:diff` и `content:sync` выведены из поддерживаемого npm-интерфейса; их эксклюзивные реализации и тесты удалены из активного дерева, исходные bytes сохранены в локальном QA-архиве. Общая mapping-фикстура, используемая действующими parser/schema тестами, сохранена; исторические отчёты и планы не изменялись. Это снятие поддержки, а не исправление прежнего missing-core или разрешение на CMS/content writes. Итоговые проверки и обязательный independent Supervisor review: `docs/qa/quality/current-project-audit-001/r4-retirement/FINAL.md`. AUDIT-R3 корзина и PDP-404-R1 остаются открыты; GUI/live Studio не подтверждены.

## 2026-12-02 — Product gallery media: technical PASS, owner gates pending

Actual [Sol review-1 FAIL](docs/qa/quality/product-gallery-media-001/supervisor-review-1.md) сохранён: native-valid пустой poster отвергал продукт. После узкой коррекции actual [review-2](docs/qa/quality/product-gallery-media-001/supervisor-review-2.md) — bounded technical **PASS**, MEDIA-R1 P2 RESOLVED; 24 synthetic GROQ/parser combinations и 21 compiled SDK cases PASS. Retained root lint/typecheck/build и 73 файла/1694 unit tests PASS; Studio lint/typecheck/native PASS, Studio build reused по 21 идентичному source-файлу. Build `ZE4VvdKK4AUkEMXa9vcVl`. Это не приёмка функции/release: browser geometry/focus/codecs/audio/playback BLOCKED private-address denial, live Studio и Designer unverified, Node24 не тестировался; HIGH no-JS PDP-404-R1 FAIL OPEN/out of scope. CMS publish/deploy не выполнялись. [Executor result](docs/qa/quality/product-gallery-media-001/RESULT.md).

## 2026-12-02 — Product gallery media: continuation, не принято

Пять ограниченных synthetic regression-групп выполнены; состояние итоговых source-bound проверок — в HANDOFF, независимый actual Sol review ожидается, приёмка не заявлена. Native SDK synthetic RED выявил warning вместо ошибки для неверного MIME; добавлена hard validation asset identity/type/MIME/extension. Synthetic DOM RED выявил непоставленное на паузу удалённое видео при смене продукта; cleanup исправлен. Browser/playback/Designer и Node24 не проверены. Свидетельства и границы: [HANDOFF](docs/qa/quality/product-gallery-media-001/HANDOFF.md). Глобальный native no-JS 404 FAIL открыт; CMS/deploy не выполнялись.

## 2026-12-02 — Product Popup Fix01: код на проверке

Fullscreen ivory композиция включена только для product popup; общие Radix-механики сохранены. Последовательные root lint, typecheck, unit (70 файлов / 1672 теста) и build прошли. Реальные viewport 360/390/768/1440/1920 и скриншоты **не проверены**: прежний запрет browser private-address остаётся; независимые Sol technical review и Designer visual review ожидаются. Это не design PASS и не release approval. Детали и owner-матрица: [RESULT](docs/qa/quality/popup-design-fix-01/RESULT.md). Предыдущий HIGH no-JS 404 FAIL остаётся открытым.

## 2026-12-02 — PDP-404-R1: actual Supervisor FAIL, bounded correction NOT FIXED

**Это актуальный checkpoint; ниже сохранена история. Push/release НЕ готовы.** [Correction RESULT](docs/qa/quality/product-page-visual-editing-001/continuation-1/correction-1/RESULT.md) · [final2 identity](docs/qa/quality/product-page-visual-editing-001/continuation-1/correction-1/final2-integrity.json) · [actual independent review FAIL](docs/qa/quality/product-page-visual-editing-001/continuation-1/supervisor-review-1.md).

- Actual @supervisor/gpt-6.1-sol HIGH review: **PDP-404-R1 P2 FAIL**, прежние **CCPC-R1/R2 независимо RESOLVED**. Старый receipt не переписан; correction не является независимым PASS.
- Native missing-product404 воспроизведён EN/RU/SR: настоящий404, но HTML `__next_error__`, без main/H1/navigation. Scoped diagnostic доказал: переводы NotFound во всех3locale успешно разрешаются; это **не locale-lookup failure**. Native `NEXT_HTTP_ERROR_FALLBACK;404` попадает в installed Next16.4.5 error-recovery path с hardcoded empty shell.
- Owner clarification учтено: продукту нужна **product-segment «Товар не найден»**, а не только site404. Реально собран и проверен stock HTTP native nested `catalog/[slug]/not-found.tsx` с literal synchronous main/H1/ссылками без i18n/client dependencies: **те же3/3 пустые404**. Probe сохранён как evidence и удалён. Изменение переводов/markup не устраняет показанный native SSR path; framework/platform решение за рамками разрешённой минимальной правки. Не добавлены soft404/redirect/proxy/framework patch/experimental flags/version upgrade. **Не исправлено**, не infrastructure-outage и не скрытый PASS.
- После удаления последнего probe — свежие последовательные **lint → native typecheck → unit → build PASS**, **70файлов/1661тест**, build **jhL5m6XI7J3sBhggWiJoC**. [final2 checks](docs/qa/quality/product-page-visual-editing-001/continuation-1/correction-1/final2/root-checks.json). Все **492source/config/test файла** побайтно равны intake, manifest **de4453947f4f1db4c1ecd77807ad2fa3e29675b650a28a4dda643aa95d78d15b**; no remaining source changes этой correction, включая guards/next-env.
- Final production HTTP/no-JS **FAIL:17cases/8PASS/9FAIL**, missing-products3locale404/recovery0PASS; known exact `bouqet`3PDP +3catalogue200 и public forged-flags200 PASS. PDP visible main text/gallery/backlinks/headers сохранены. Native null/CMS-failure separation и security suite зелёные; скрытые inactive данные не искались. [HTTP](docs/qa/quality/product-page-visual-editing-001/continuation-1/correction-1/final2-http.json).
- Final task-owned PID8881 остановлен, port3000 свободен. Studio source/ownership1000:1000 неизменны; прежний Studio build — retained, не fresh. Node26.11.1, Node24 не qualified. No Git/CMS/schema/deploy writes, credentials не читались.
- **Остаётся:** разрешённое framework/platform решение для native no-JS404; затем product-specific recovery + actual same-source Sol re-review. Пока finding открыт, исправленного source на приёмку нет. GUI/full suite NOT RUN из-за прежней private-address denial; owner responsive/interactions и authenticated live Studio/DraftMode/VE NOT VERIFIED. Никаких bypass/commit/push.

---

## 2026-12-02 — разрешённое продолжение PDP / Visual Editing

**Функция реализована в коде; итоговые root и Studio проверки PASS. Actual combined Supervisor review PENDING; GUI/live-auth acceptance и release/push-ready НЕ заявляются.** Этот раздел имеет приоритет над всем историческим snapshot ниже. [Актуальный RESULT](docs/qa/quality/product-page-visual-editing-001/continuation-1/RESULT.md) · [checks](docs/qa/quality/product-page-visual-editing-001/continuation-1/checks.json) · [Supervisor handoff](docs/qa/quality/product-page-visual-editing-001/continuation-1/SUPERVISOR-HANDOFF.md).

- Реальные серверные страницы `/{en|ru|sr}/catalog/{slug}`: валидированные locale/slug до точного CMS SDK lookup, общее ProductPresentation с CMS title/description/gallery/EURprice, H1, crop/hotspot, quantity1..99 и существующей корзиной. Public missing/inactive → native404, CMS failure → native localized error без JSON-fallback.
- Фото/заголовок сохраняют Popup quick-view. «View details / Смотреть детально / Pogledaj detalje» карточки и Popup — настоящие locale-aware Links; отдельные quick-view aria-labels. Прежние4sorts/12page/16collections/cart сохранены.
- Cookie-only Draft Mode, published/active/cache60 public и drafts/no-store/CDNfalse private, fail-closed без config. Native SDK product-owned annotations и Studio dynamic locations EN/RU/SR; строгий guarded SDK bridge отслеживает filter-only navigation, origin/secret/cookie policy не ослаблена. No client tokens.
- После последней правки source/tests: последовательные `npm run lint` → `npm run typecheck` → `npm run test:unit` → `npm run build`: **PASS,70файлов /1661тест**, build **oxCwjlK2ZC2ZmzQ3Ovk02**. **492source/config/test файла** неизменны во время и после final sequence; домен шире прежних457. [Source identity/preservation](docs/qa/quality/product-page-visual-editing-001/continuation-1/final-integrity.json).
- Studio lint/typecheck/scoped schema lint и обычный `npm --prefix studio run build`: **PASS**. Владелец штатно исправил ownership только `studio/dist`; parent exactreadback и executor stat до/после1000:1000,755/644 подтверждены. Executor не менял permissions/identity/output. Native Presentation locations10fixtures PASS; прежние77native schema validations — unchanged-schema evidence, не fresh run.
- Реальный read-only anonymous SDK: active published count1, slug **bouqet** (написание сохранено), gallery2,3locale. Production HTTP + inert HTML parse **13/13assertions PASS**: product/catalogue3locale200, native404, forged flags и filters; positive PDP SSR содержит CMS H1/description/price/images/back, catalogue — Details link и отдельный quick-view. Generated editorialHTML18/18 PASS. Это не browser/hydration/visual proof.
- **Открыто:** actual @supervisor/runtime-confirmed Sol combined HIGH review и независимое закрытие прежнихCCPC-R1/R2; `npm run check`/`test:full` BLOCKED/NOT RUN из-за прежней browser private-address denial; authenticated live Studio/DraftMode/VisualEditing и owner responsive/interaction QA NOT VERIFIED. [Ручная матрица/команды](docs/qa/quality/product-page-visual-editing-001/continuation-1/OWNER-QA.md).
- **Inherited404 no-JS blocker сохранён:** missing products реальноHTTP404, но body имеет `__next_error__` без main; localized no-JS recovery UI не объявлена PASS. Framework/proxy workaround не добавлялся.
- Веткаdevelopment/HEAD15241eab68e10511777829cd1ba1d143a600130e неизменны, все прежние tracked/untracked сохранены. No commit/stage/push/merge/deploy/CMS/schema writes, secrets не читались агентом/не создавались. Task-owned server остановлен, listener3000 отсутствует. Node26.11.1/npm11.20.0; Node24 не qualified. Docs/QA/ledger ignored и требуют ручной передачи/включения.

---

## Архив состояния ДО возобновления полной функции

**Весь текст ниже — сохранённый исторический snapshot стабилизации. Его утверждения «только стабилизация разрешена», «PDP отсутствует/частичный», «Studio build EACCES» и прежние counts/build IDs больше НЕ описывают текущий source/scope. Актуальны только новый раздел и continuation-1 выше.** [Исходные bytes архива](docs/qa/quality/product-page-visual-editing-001/continuation-1/before/current_status.md.txt).


> **Владелец явно возобновил устранение ошибок и подготовку к push.** Прежняя пауза отменена только для стабилизации, не для завершения новых функций. Root-проверки зелёные; **готовность к push/release НЕ подтверждена**: Studio build BLOCKED, обязательный HIGH-risk Supervisor review PENDING, browser/full-check и live Visual Editing не подтверждены.

Снимок стабилизации: `2026-12-02T00:12:39+00:00` (часы среды). Docker `/workspace` соответствует переданному host workspace `/home/viktor/Projects/ola_project`; ветка `development`, HEAD `15241eab68e10511777829cd1ba1d143a600130e`. Предшествующие tracked/untracked изменения сохранены. Commit/push/merge/deploy/CMS writes не выполнялись.

## Текущий результат стабилизации — имеет приоритет над историей ниже

Пакет: [RESULT](docs/qa/quality/pre-push-stabilize-001/RESULT.md), [checks](docs/qa/quality/pre-push-stabilize-001/checks.json), [ручной список файлов](docs/qa/quality/pre-push-stabilize-001/STAGING-GUIDANCE.md).

- Исправлены отсутствующие draft/exit EN/RU/SR labels, обращение к отсутствующему quickView, lint-ошибки draft-exit links; Next Link использует `prefetch={false}`. Добавлен отсутствовавший CSS Module уже начатого ProductDetailSection, без создания новой страницы.
- Убрана генерация ссылок на отсутствующий PDP route; сохранён Details → quick-view, фото/заголовок также открывают popup. Начатые ProductPresentation, query/transport, annotations и policy не удалены. Устаревшие synthetic fixtures приведены к request-cookie/full DTO contracts, assertions сохранены/усилены.
- Свежие последовательные `npm run lint`, `npm run typecheck`, `npm run test:unit`, `npm run build`: **PASS; 66 файлов / 1640 тестов**. Build ID `dEIGqLLFCfa7D70AhXJ_H`. 457 source/config/test-файлов не менялись во время итоговых проверок. Build HTML: 18/18 editorial routes × locales с правильным lang, реальным main/h1, изображениями/текстом вне scripts, без error-shell. Это не browser proof.
- Studio configured lint/typecheck и scoped schemas/presentation/structure ESLint: PASS; исторические TS7006 сейчас не воспроизводятся. Native Sanity validation: **77 offline-сценариев PASS**, synthetic asset-existence/MIME lookup, не live CMS proof. Inventory/full dry-run классифицировал 29 browser specs, но не исполнил их. `git diff --check`: PASS.
- Public/private tests проверяют полный GROQ params contract, published/active isolation, private no-store, отсутствие draft-переключателя через URL, fail-closed без config и без published fallback, SDK result types и EN/RU/SR DTO. CCPC-R1/R2 regression tests сохранены и зелёные. Controlled mocks не подтверждают live authenticated preview.
- Среда: Node `v26.11.1`, npm `11.20.0`; заявленный Node 24 здесь не проверен. Нефатальные Node localStorage warnings сохранены в build log, настройки не ослаблялись.

**Реально осталось / блокирует:**

1. **Studio build BLOCKED:** `EACCES: permission denied, unlink '/workspace/studio/dist/index.html'` на очистке output до компиляции. Повтор/другой output/chmod/chown/очистка чужих файлов не выполнялись. После исправления доступа уполномоченным владельцем нужен обычный `npm --prefix studio run build`.
2. Actual independent **@supervisor / runtime-confirmed gpt-6.1-sol review PENDING** для combined HIGH-risk diff и CCPC-R1/R2. Исторический FAIL не переписан.
3. `npm run check` / `test:full`: **BLOCKED, не запускались**, поскольку запускают Playwright на ранее запрещённом private/local target. Запрет не обходился инструментом/портом/CLI/tunnel/deploy. Owner GUI QA в разрешённой среде: EN/RU/SR desktop/mobile, keyboard/focus, gallery/swipe, modal scroll lock, cart, responsive/long-description layout.
4. Live authenticated Draft Mode / Studio Visual Editing: **NOT VERIFIED**. Credentials/CORS/CMS/Studio configuration не менялись, secrets не читались/не создавались.
5. PDP/VE остаётся частичной функцией: в `src/app/[locale]/catalog` только `page.tsx`, `[slug]/page.tsx` отсутствует; product Studio locations/new detail-page navigation не завершены. Это не объявляется готовой функцией и требует отдельного продолжения scope, не скрытой достройки по запросу «убрать ошибки».

QA packet и ledger находятся в игнорируемом `/docs/`: требуется явная ручная передача/включение, ignore rules не менялись. Исторические CMS snapshots ниже не являются свежим аудитом CMS.

## Историческая сводка по направлениям (до текущей стабилизации)

| Направление | Что подтверждено | Состояние / границы |
|---|---|---|
| Перенос editorial-контента в Sanity | Исторический отчёт публикации шести страниц: 846 локализованных значений, 70 сохранённых image-объектов, 6 валидных и полных документов, 0 целевых draft-документов после публикации. [Отчёт](docs/qa/quality/sanity-mcp-editorial-migration-001/publication-1/RESULT.md) | Подтверждён исторический этап публикации, а не свежий аудит CMS на дату этого файла. Позже для Home была отдельно добавлена mobile-фотография: число image-объектов в той проверке стало 71; см. [CMS-сверку](docs/qa/quality/sanity-first-frontend-001/continuation-2-cms-verification.json). |
| Sanity-first frontend, шесть страниц | В архитектурном отчёте описан Sanity как источник редакционного содержимого шести страниц; `Footer.description` отмечен как согласованное исключение, системная UI/i18n-копия остаётся локальной. | Ранее отмеченные замечания проверки — исторические наблюдения, они не переаудированы здесь и не объявляются текущими дефектами. См. [первый обзор](docs/qa/quality/sanity-first-frontend-001/supervisor-current-review-1.md). |
| Схема продукта и авторинг Studio | Независимый обзор **PASS в ограниченном scope**: локальный product-authoring contract / регистрация Products, 13 focused-тестов, 55 native validation-сценариев и Studio build. Полный Studio typecheck не был зелёным: зафиксированы два TS7006 в previewUrl. | PASS не означает обновлённую hosted Studio, развертывание схемы, заполнение каталога товарами или release acceptance. См. [обзор схемы](docs/qa/quality/catalog-product-schema-001/supervisor-review-1.md). |
| Catalogue: фильтры и сортировки | Подтверждены правила URL/цен в EUR, категории, диапазон цены в URL, четыре порядка сортировки, tie-break, подсчёты и постраничная выдача по 12. | Независимый обзор **BLOCKED, не FAIL реализации**: native Next typegen/build остановились на `ERR_SWC_NATIVE_CACHE`; GUI-проверка не подтверждена. Панель фильтра цены намеренно не реализована; диапазон доступен через URL. См. [результат](docs/qa/quality/catalog-query-controls-001/RESULT.md) и [обзор](docs/qa/quality/catalog-query-controls-001/supervisor-review-1.md). |
| Collections, preview и cart | Реализованы коллекции продуктов, ссылки редакционных карточек, product preview/gallery и подключение к существующей корзине. Correction-1 исправил два замечания первого обзора; её собственная полная проверка сообщила lint/typecheck/build PASS и 1602 теста. | Первый независимый Supervisor review остаётся **FAIL** (CCPC-R1/R2); combined независимый re-review и owner GUI QA ожидают выполнения. Correction-1 — последний зафиксированный полный зелёный checkpoint для этого более раннего scope, **не** доказательство состояния текущего дерева после последующих изменений. CMS assignment/publish, deployment и GUI acceptance не подтверждены. См. [handoff](docs/qa/quality/catalog-collections-preview-cart-001/RESULT.md), [review FAIL](docs/qa/quality/catalog-collections-preview-cart-001/supervisor-review-1.md), [correction checkpoint](docs/qa/quality/catalog-collections-preview-cart-001/correction-1/RESULT.md). |
| Product page и Visual Editing | Владелец разрешил standalone-маршрут `/{locale}/catalog/{slug}`, ссылки «Смотреть детально», сохранение quick-view по фото/заголовку, а также Visual Editing и Draft Mode для каталога и карточки товара. Реализация начата, затем остановлена владельцем. | **Частично реализовано, незавершено, текущий код не проверен полностью и не принят.** Детали ниже и в [задаче](docs/qa/quality/product-page-visual-editing-001/TASK.md). |

## Исторические checkpoints до текущей стабилизации

1. **Предыдущая полная проверка до задачи product page:** correction-1 для collections/preview/cart сообщила 63 файла / 1602 unit-теста и успешные lint, typecheck, build. SHA-256 манифеста 448 файлов: `808e6c4b4d2c87aba3706737d07251fdb0be2e36c5587a6e4d59c906a7089397`; build ID в том checkpoint: `yMFbaNfMykTe266L6r5tj`. Эти результаты относятся к тому зафиксированному состоянию, а не к текущему дереву после новых правок.
2. **Новый узкий checkpoint остановленной задачи:** `policy-green.log` сообщает 75 успешных тестов в четырёх файлах — только preview-policy и связанные guards. Это не полный прогон проекта и не проверка готовности страницы.
3. **После этого:** исполнитель начал изменения transport/query для продукта, preview policy/editing helper и новые компоненты представления. До остановки не было итогового полного root lint, typecheck, unit suite, build или итогового независимого HIGH-risk review для совокупного diff.
4. По записанному checkpoint на момент остановки в `app/[locale]/catalog` отсутствовала готовая `[slug]/page.tsx` route. Это утверждение относится к моменту проверки перед остановкой, а не является новой инспекцией файлов на текущий момент.
5. В `before-manifest.json` сохранён снимок исходного грязного дерева; он важен для восстановления контекста. Уже существовавшие изменения нельзя без проверки приписывать остановленной задаче, откатывать или затирать.

## Product page / Visual Editing: сделано частично и осталось

**Начато:** задача и before-snapshot; начальные RED/GREEN-проверки preview-policy (75 тестов); общие ProductPresentation/productPath и изменения typed Sanity query/transport. Эти пункты не означают, что вся функциональность завершена.

**Не подтверждено как завершённое:**

- тонкий standalone PDP route/page, подключение общего UI и финальные ссылки «Смотреть детально» из карточки и popup;
- полная интеграция public/private lookup и безопасной перспективы draft/live, проверка кеширования и корректного not-found;
- Studio Presentation `resolve.locations`, SDK overlay annotations и фактическое редактирование в Studio;
- полный набор security/regression checks, обычные проверки приложения и GUI в разрешённых языках/размерах;
- новый совмещённый независимый review: он должен закрыть и прежние CCPC-R1/R2, и новый HIGH-risk scope. Предыдущий **FAIL** остаётся историческим вердиктом до реального повторного review.

Private-address browser denial уже зафиксирован; не обходить её и не повторять запрещённые попытки. Нет подтверждения реального Visual Editing GUI, публикации, deploy или пользовательской визуальной приёмки.

## Исторический план завершения остановленной функции (не текущий scope)

1. Владелец теперь разрешил только стабилизацию выше. Следующие пункты — прежний план завершения PDP/VE; отдельного разрешения на его реализацию в этой задаче нет.
2. Исходному исполнителю сначала прочитать [TASK](docs/qa/quality/product-page-visual-editing-001/TASK.md), [before-manifest](docs/qa/quality/product-page-visual-editing-001/before-manifest.json), [последний checkpoint correction-1](docs/qa/quality/catalog-collections-preview-cart-001/correction-1/RESULT.md) и прежний [review](docs/qa/quality/catalog-collections-preview-cart-001/supervisor-review-1.md). Сверить действительные частичные изменения и сохранить всю предшествующую работу; не применять слепой откат или патч.
3. Завершить route/page, переиспользуемое представление продукта и финальную навигацию карточки/popup, не дублируя источник продуктовых данных и сохраняя согласованный quick-view.
4. Завершить безопасный режим public/draft lookup, URL/preview trust boundaries, cache/not-found поведение, Studio `resolve.locations` и корректные annotations; не создавать новые credentials и не изменять CMS-контент.
5. После реализации выполнить требуемые согласованные проверки проекта и Studio на итоговом соответствующем исходном дереве; отдельно зафиксировать любые блокировки окружения. Не выдавать узкий прогон 75 тестов или старый build за полную проверку новых изменений.
6. Получить **фактический независимый Supervisor review на runtime-confirmed `gpt-6.1-sol`** для полного совмещённого HIGH-risk diff и закрыть оба прежних finding. Без этого принятие запрещено.
7. Запросить отдельную owner GUI-приёмку в EN/RU/SR и целевых desktop/mobile размерах, включая keyboard/focus, gallery, layout, preview/редактирование и cart. Браузерная проверка, технический review, визуальная приёмка и release — отдельные статусы.
8. Назначение коллекций продуктам в Studio, публикация контента, schema/studio deploy, merge и production deploy требуют отдельных разрешений владельца; они не следуют автоматически из завершения кода.

## Не менять и не подразумевать

- Разрешено только устранение актуальных ошибок и необходимые проверки выше; не расширять scope на новые функции, CMS или настройку окружения.
- Не сбрасывать, не чистить и не нормализовать грязное рабочее дерево; не выполнять Git mutation.
- Не заявлять, что текущая версия «всё ещё проходит 1602 теста/build»: это исторический checkpoint до новой незавершённой работы.
- Не превращать исторические CMS snapshots в утверждение о текущем live-состоянии; не заявлять, что каталог уже заполнен или Studio опубликована.
- Отсутствие свежего подтверждения считать **непроверенным**, а не PASS.


## OLA-PRODUCT-GALLERY-MEDIA-001 — checkpoint 2026-12-02

Код галереи и opt-in стрелок реализован, но задача **не принята**: native SDK schema test matrix/часть regression и фактический независимый Supervisor review не завершены; visual/playback BLOCKED известным private-address denial. Root/Studio configured checks прошли на source manifest final2; unit 1678, build `hKYc2w8RAnArVfveo2DB1`. Подробности и оговорки: `docs/qa/quality/product-gallery-media-001/RESULT.md`. Старый HIGH no-JS 404 FAIL сохраняется.
