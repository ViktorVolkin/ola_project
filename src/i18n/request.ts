import {locale as getRootLocale} from "next/root-params";
import {notFound} from "next/navigation";
import {hasLocale} from "next-intl";
import {getRequestConfig} from "next-intl/server";
import {routing} from "./routing";
import {homeUi} from "./system";

const messages = {
  en: () => import("./messages/en.json").then((module) => module.default),
  ru: () => import("./messages/ru.json").then((module) => module.default),
  sr: () => import("./messages/sr.json").then((module) => module.default)
};

const catalogMessages = {
  en: () => import("./messages/catalog/en.json").then(module => module.default),
  ru: () => import("./messages/catalog/ru.json").then(module => module.default),
  sr: () => import("./messages/catalog/sr.json").then(module => module.default)
};

export default getRequestConfig(async ({locale}) => {
  const requestedLocale = locale ?? await getRootLocale();
  if (!hasLocale(routing.locales, requestedLocale)) notFound();
  const [common, catalog] = await Promise.all([
    messages[requestedLocale](), catalogMessages[requestedLocale]()
  ]);

  return {
    locale: requestedLocale,
    messages: {...common, Home: homeUi[requestedLocale], Catalog: catalog}
  };
});
