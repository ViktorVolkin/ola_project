import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/i18n/navigation", () => ({Link: ({children, href, ...props}: {children: ReactNode; href: {pathname: string; query: Record<string, string>}}) => createElement("a", {href: `${href.pathname}?${new URLSearchParams(href.query)}`, ...props}, children)}));
vi.mock("next/image", async (importOriginal) => ({
  ...await importOriginal<typeof import("next/image")>(),
  default: ({ alt, fill, ...props }: { alt: string; fill?: boolean }) => {
    void fill;
    return createElement("img", { alt, ...props });
  },
}));
vi.mock("@/components/widgets/EnquiryLink/EnquiryLink", () => ({
  EnquiryLink: ({ children, subject }: { children: ReactNode; subject: string }) =>
    createElement("button", { disabled: true, "data-subject": subject }, children),
}));
vi.mock("@/components/widgets/BalloonsBlocks/BalloonsPhoto/BalloonsPhoto", () => ({
  BalloonsPhoto: ({ alt, annotation }: { alt: string; annotation: string }) =>
    createElement("img", { alt, "data-sanity": annotation }),
}));
import { BalloonsCategoriesBlock } from "@/components/widgets/BalloonsBlocks/BalloonsCategoriesBlock/BalloonsCategoriesBlock";
import { WeddingsCategoriesBlock } from "@/components/widgets/WeddingsBlocks/WeddingsCategoriesBlock/WeddingsCategoriesBlock";
import { CategoryCard } from "@/components/shared/CategoryCard/CategoryCard";

describe("category list cards", () => {
  it("renders list-item structure without extra wrappers and retains a native disabled action", () => {
    const html = renderToStaticMarkup(
      <ul>
        <CategoryCard
          image={{
            src: "/photo.jpg",
            alt: "photo",
            annotation: "photo annotation",
          }}
          title={<h3>Title</h3>}
          description={<p>Body</p>}
          action={<button disabled>Ask</button>}
        />
      </ul>,
    );

    expect(html).toMatch(
      /^(?:<link[^>]*\/>)*<ul><li[^>]*><div[^>]*><img[^>]*alt="photo"[^>]*\/><\/div><div[^>]*><div[^>]*><h3>Title<\/h3><p>Body<\/p><\/div><div[^>]*><button disabled="">Ask<\/button><\/div><\/div><\/li><\/ul>$/,
    );

    expect(html).toContain('src="/photo.jpg"');
    expect(html).toContain('data-sanity="photo annotation"');
  });
  it.each(["balloons", "weddings"] as const)(
    "%s preserves CMS targets and uses the displayed CMS enquiry subject",
    (kind) => {
      const item = {
        id: kind === "balloons" ? "sets" : "weddings",
        title: "CMS title",
        description: "CMS body",
        imageAlt: "Photo",
      };

      const editing = (field: string, image = false) => `${image ? "image" : "text"}:${field}`;
      const props = {
        items: [item],
        label: "Categories",
        images: {
          [item.id]: {
            src: "https://cdn.sanity.io/images/zhn2ddaj/staging/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa-1200x800.jpg",
            position: "50% 50%",
          },
        },
        editing,
        browseLabel: "Browse",
      };
      const element =
        kind === "balloons" ? (
          <BalloonsCategoriesBlock
            {...(props as unknown as React.ComponentProps<typeof BalloonsCategoriesBlock>)}
          />
        ) : (
          <WeddingsCategoriesBlock
            {...(props as unknown as React.ComponentProps<typeof WeddingsCategoriesBlock>)}
          />
        );
      const html = renderToStaticMarkup(element);
      expect(html).toContain(`image:categories.${item.id}.photo`);
      expect(html).toContain(`text:categories.${item.id}.title`);
      expect(html).toContain(`text:categories.${item.id}.description`);
      if (kind === "weddings") { expect(html).toContain('data-subject="CMS title"'); expect(html).toContain('disabled=""'); }
      else expect(html).toContain('collection=helium-and-personalised-balloons');
      expect(html).toContain("CMS title");
      expect(html).toContain("<li ");
    },
  );
});
