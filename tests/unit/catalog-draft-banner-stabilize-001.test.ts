import {Children, isValidElement, type ReactNode} from "react";
import {describe, expect, it, vi} from "vitest";

import {CmsPreviewStatus} from "@/components/shared/CmsPreviewStatus";
import {CatalogCollection} from "@/components/widgets/CatalogCollection/CatalogCollection";
import {ProductDetailSection} from "@/components/widgets/ProductPresentation/ProductDetailSection";
import CatalogPage from "@/components/pages/CatalogPage/CatalogPage";
import {previewPath} from "@/content/sanity/preview-policy";

import en from "@/i18n/messages/catalog/en.json";
import ru from "@/i18n/messages/catalog/ru.json";
import sr from "@/i18n/messages/catalog/sr.json";
import {bouquetLabels, balloonLabels} from "../fixtures/catalog-editorial";

vi.mock("server-only", () => ({}));
vi.mock("@/content/sanity/fetch", async () => {
  const {BOUQUETS_QUERY, BALLOONS_QUERY} = await import("@/content/sanity/queries");
  return {CmsContentError: class extends Error {}, fetchPublished: async (query: string) => query === BOUQUETS_QUERY ? bouquetLabels : query === BALLOONS_QUERY ? balloonLabels : {min:100,max:200}};
});

import enCommon from "@/i18n/messages/en.json";
import ruCommon from "@/i18n/messages/ru.json";
import srCommon from "@/i18n/messages/sr.json";

const state = vi.hoisted(() => ({
  locale: "en" as "en" | "ru" | "sr",
  preview: false,
}));

const catalogLabels = {en, ru, sr};
const commonLabels = {en: enCommon, ru: ruCommon, sr: srCommon};

vi.mock("next-intl/server", async (importOriginal) => ({
  ...await importOriginal<typeof import("next-intl/server")>(),
  getLocale: async () => state.locale,
  getMessages: async () => ({
    Catalog: catalogLabels[state.locale],
  }),
  getTranslations: async () => () => "0",
}));

vi.mock("@/content/sanity/products", () => ({
  resolveCatalogContent: async () => ({
    preview: state.preview,
    items: [],
    total: 0,
    pagination: {
      page: 1,
      totalPages: 1,
      showPagination: false,
    },
  }),
}));

type Props = {
  href?: unknown;
  children?: ReactNode;
  route?: string;
  locale?: string;
  prefetch?: boolean;
};

function elements(node: ReactNode) {
  return Children.toArray(node).flatMap(function visit(child): ReturnType<typeof collect> {
    return collect(child);
  });
}

function collect(node: ReactNode): import("react").ReactElement<Props>[] {
  if (!isValidElement<Props>(node)) return [];

  return [
    node,
    ...Children.toArray(node.props.children).flatMap(collect),
  ];
}

function exitLinks(node: ReactNode) {
  return elements(node).filter(element =>
    typeof element.props.href === "string" &&
    element.props.href.startsWith("/api/draft-mode/disable")
  );
}

const image = {src: "/rose.jpg", position: "50% 50%"};

const product = {
  id: "rose",
  title: "Rose",
  slug: "rose",
  category: "bouquets" as const,
  priceCents: 100,
  image,
  imageAlt: "Rose",
  description: "Description",
  images: [{type: "image" as const, image, alt: "Rose"}],
};

const pagination = {
  page: 1,
  totalPages: 1,
  showPagination: false,
};

const query = {
  filters: {},
  sort: "price-asc" as const,
  page: undefined,
};

describe("shared catalog preview indicator", () => {
  it.each(["en", "ru", "sr"] as const)(
    "uses native exit links and valid localized return paths: %s",
    locale => {
      for (const route of ["/catalog", "/catalog/rose"] as const) {
        const node = CmsPreviewStatus({
          locale,
          route,
          preview: null,
          testId: "data-test-preview",
        });

        const exits = exitLinks(node);
        expect(exits).toHaveLength(1);

        const exit = exits[0];

        // Native anchor: no Next.js automatic prefetch.
        expect(exit.type).toBe("a");

        const destination = `/${locale}${route}`;

        expect(exit.props.href).toBe(
          `/api/draft-mode/disable?returnTo=${encodeURIComponent(destination)}`
        );

        expect(exit.props.children).toBe(
          commonLabels[locale].CmsPreview.exit
        );

        expect(previewPath(destination)).toBe(true);
      }
    }
  );

  it.each(["en", "ru", "sr"] as const)(
    "renders the shared catalog indicator only in preview: %s",
    async locale => {
      state.locale = locale;

      state.preview = false;
      const publicPage = await CatalogPage({query});

      expect(elements(publicPage).filter(
        element => element.type === CmsPreviewStatus
      )).toHaveLength(0);

      state.preview = true;
      const previewPage = await CatalogPage({query});

      const statuses = elements(previewPage).filter(
        element => element.type === CmsPreviewStatus
      );

      expect(statuses).toHaveLength(1);
      expect(statuses[0].props).toMatchObject({
        locale,
        route: "/catalog",
      });
    }
  );

  it.each(["en", "ru", "sr"] as const)(
    "does not duplicate preview indicators inside widgets: %s",
    locale => {
      const labels = catalogLabels[locale];

      const props = {
        labels: {...labels, count: "0"},
        cards: [],
        pagination,
        query,
        options: [],
        priceDomain: null,
      };

      for (const preview of [false, true]) {
        expect(exitLinks(
          CatalogCollection({...props, preview})
        )).toHaveLength(0);

        expect(exitLinks(ProductDetailSection({
          product,
          value: "€1",
          preview,
          labels: {...labels, backToCatalog: labels.all},
        }))).toHaveLength(0);
      }
    }
  );
});
