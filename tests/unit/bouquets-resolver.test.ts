// Six source-boundary tests now live in unified-home-resolver.test.ts.
import {createElement, isValidElement} from "react";
import type {ReactNode} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {expect, it, vi} from "vitest";
const state = vi.hoisted(() => ({locale: "en" as "en" | "ru" | "sr"}));
vi.mock("next-intl", () => ({useLocale: () => state.locale}));
vi.mock("@/i18n/navigation", () => ({Link: ({children}: {children: ReactNode}) => createElement("a", {href: `/${state.locale}`}, children)}));
import ErrorPage from "@/app/[locale]/error";
import {recoveryUi} from "@/i18n/system";

it.each(["en", "ru", "sr"] as const)("native CMS error recovery is localized and accessible in %s without business fallback", locale => {
  state.locale = locale;
  const retry = vi.fn();
  const tree = ErrorPage({error: Error("private-token https://private.example/request"), retry});
  const html = renderToStaticMarkup(tree);
  expect(html).toContain('id="main-content"'); expect(html).toContain('role="alert"');
  for (const value of Object.values(recoveryUi[locale])) expect(html).toContain(value);
  expect(html).not.toContain("private-token"); expect(html).not.toContain("private.example");
  expect(html).toContain(`href="/${locale}"`);
  const button: unknown = tree.props.children[1];
  expect(isValidElement(button)).toBe(true);
  if (!isValidElement<{onClick: () => void}>(button)) throw Error("Missing retry button");
  expect(button.props.onClick).toBe(retry); button.props.onClick(); expect(retry).toHaveBeenCalledOnce();
});