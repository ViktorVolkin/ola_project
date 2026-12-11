import {createElement as h, useState} from "react";
import {useClient, useFormValue} from "sanity";
import {resolveSeoCopy, seoFullTitle} from "../lib/seo-copy.js";

const languages = ["en", "ru", "sr"];
const panelStyle = {border: "1px solid var(--card-border-color, #a0a0a0)", borderRadius: 6, padding: 12, display: "grid", gap: 8, overflowWrap: "anywhere"};
const textStyle = {margin: 0, lineHeight: 1.45};
const smallStyle = {...textStyle, fontSize: 12};

// Preview the source asset, not the server's final 1200 x 630 crop.
/**
 * @param {unknown} value
 * @returns {Record<string, unknown> | undefined}
 */
function asRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? /** @type {Record<string, unknown>} */ (value)
    : undefined;
}

/**
 * @param {unknown} image
 * @param {{projectId?: string, dataset?: string}} config
 */
function sourceImageUrl(image, config) {
  const ref = asRecord(asRecord(image)?.asset)?._ref;
  const match = typeof ref === "string" && /^image-([a-f0-9]{40})-([1-9]\d{0,4}x[1-9]\d{0,4})-(jpg|png|webp)$/.exec(ref);
  if (!match || !/^[a-z0-9]+$/.test(config.projectId ?? "") || !/^[a-z0-9_-]+$/.test(config.dataset ?? "")) return undefined;
  return `https://cdn.sanity.io/images/${config.projectId}/${config.dataset}/${match[1]}-${match[2]}.${match[3]}?w=480&fit=max`;
}

/**
 * @param {string} label
 * @param {string | undefined} value
 * @param {string | undefined} automaticValue
 * @param {boolean} manual
 * @param {boolean} invalid
 * @param {boolean} [title]
 */
function copyLine(label, value, automaticValue, manual, invalid, title = false) {
  return h("div", {style: {display: "grid", gap: 4}},
    h("strong", {style: smallStyle}, `${label} · ${manual ? "Manual / вручную" : "Automatic / автоматически"}`),
    h(title ? "strong" : "p", {style: {...textStyle, fontSize: title ? 17 : 14}}, value ?? "—"),
    h("p", {style: smallStyle}, `${value?.length ?? 0} characters / символов`),
    manual ? h("p", {style: smallStyle}, `Automatic / автоматически: ${automaticValue ?? "—"}`) : null,
    invalid ? h("p", {style: smallStyle, role: "status"}, "Invalid override ignored / некорректное значение игнорируется.") : null,
  );
}

/** @param {import("sanity").ObjectInputProps} props */
export function ProductSeoInput(props) {
  const [locale, setLocale] = useState("en");
  const title = useFormValue(["title"]);
  const description = useFormValue(["description"]);
  const images = useFormValue(["images"]);
  const slug = useFormValue(["slug", "current"]);
  const active = useFormValue(["active"]);
  const config = useClient({apiVersion: "2025-02-19"}).config();
  const seo = asRecord(props.value) ?? {};
  const rawTitle = asRecord(seo.title)?.[locale];
  const rawDescription = asRecord(seo.description)?.[locale];
  const copy = resolveSeoCopy(rawTitle, rawDescription, asRecord(title)?.[locale], asRecord(description)?.[locale]);
  /** @param {unknown} value @param {boolean} manual */
  const invalid = (value, manual) => typeof value === "string" && value.trim().length > 0 && !manual;
  const manualImage = sourceImageUrl(seo.ogImage, config);
  const coverImage = sourceImageUrl(Array.isArray(images) ? images[0] : undefined, config);
  const image = manualImage ?? coverImage;

  return h("div", {style: {display: "grid", gap: 16}},
    h("section", {"aria-label": "SEO preview", style: panelStyle},
      h("strong", null, "SEO Preview / Предпросмотр SEO"),
      h("p", {style: smallStyle}, "Current form values, including unpublished edits. Clear any SEO field below to return to automatic generation. / Текущие значения формы, включая черновик. Очистите поле ниже, чтобы вернуть автоматическое значение."),
      h("label", {style: {display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap"}}, "Language / Язык",
        h("select", {value: locale, onChange: event => setLocale(/** @type {HTMLSelectElement} */ (event.currentTarget).value), style: {font: "inherit", padding: 4}},
          ...languages.map(lang => h("option", {key: lang, value: lang}, lang.toUpperCase())),
        ),
      ),
      h("p", {style: smallStyle}, typeof slug === "string" && /^[a-z0-9][a-z0-9-]{0,95}$/.test(slug) ? `/${locale}/catalog/${slug}` : "URL requires a valid slug / Укажите slug"),
      active !== true ? h("p", {style: smallStyle}, "Product is not active / Товар не активен.") : null,
      copyLine("Title", seoFullTitle(copy.title), seoFullTitle(copy.automaticTitle), copy.manualTitle, invalid(rawTitle, copy.manualTitle), true),
      copyLine("Description", copy.description, copy.automaticDescription, copy.manualDescription, invalid(rawDescription, copy.manualDescription)),
      h("div", {style: {display: "grid", gap: 4}},
        h("strong", {style: smallStyle}, `OG Image · ${manualImage ? "Manual / вручную" : "Automatic / обложка товара"}`),
        image ? h("img", {src: image, alt: "OG source image / Исходное фото", loading: "lazy", style: {display: "block", width: "100%", maxWidth: 360, maxHeight: 200, objectFit: "contain", objectPosition: "left center"}}) : h("p", {style: smallStyle}, "No image selected / Фото не выбрано"),
        h("p", {style: smallStyle}, "Source preview only. The website validates the image and applies the final crop. / Исходное фото; кадрирование и проверку выполняет сайт."),
      ),
      h("p", {style: smallStyle}, "Google may display a different search snippet. / Google может отображать другой сниппет."),
    ),
    // Preserve Sanity's native fields, permissions, validation, undo and publishing.
    props.renderDefault(props),
  );
}
