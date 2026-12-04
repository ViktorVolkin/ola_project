import type {ReactNode} from "react";
import {NextIntlClientProvider, type Locale} from "next-intl";

export function ProductLocaleFixture({locale, children}: {locale: Locale; children?: ReactNode}) {
  return <NextIntlClientProvider locale={locale} messages={null}>{children}</NextIntlClientProvider>;
}
