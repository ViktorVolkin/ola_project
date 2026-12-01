"use client";

import {useLocale} from "next-intl";
import {Link} from "@/i18n/navigation";
import {recoveryUi} from "@/i18n/system";

/** Native Next boundary: outage/invalid CMS data is not a successful local page. */
export default function ErrorPage({retry}: {error: unknown; retry: () => void}) {
  const locale = useLocale();
  const t = recoveryUi[locale];
  return (
    <main id="main-content" aria-labelledby="recovery-title">
      <div role="alert">
        <h1 id="recovery-title">{t.title}</h1>
        <p>{t.body}</p>
      </div>
      <button type="button" onClick={retry}>{t.retry}</button>{" "}
      <Link href="/">{t.home}</Link>
    </main>
  );
}
