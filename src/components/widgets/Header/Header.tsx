import { getLocale, getTranslations } from "next-intl/server";

import { CartIndicator } from "@/components/widgets/Cart/CartIndicator";
import { Wordmark } from "@/components/widgets/Wordmark/Wordmark";
import { LanguageSwitcher } from "@/components/widgets/LanguageSwitcher/LanguageSwitcher";
import { EnquiryLink } from "@/components/widgets/EnquiryLink/EnquiryLink";
import { MobileNavigation } from "./MobileNavigation";
import { DesktopNavigation } from "./DesktopNavigation";
import { Container } from "@/components/shared/Container/Container";
import styles from "./Header.module.css";
import { HeaderCtaLabel } from "./HeaderCtaLabel";

export async function Header() {
  const locale = await getLocale();
  const t = await getTranslations("Navigation");
  const cart = await getTranslations("Cart");
  const items = [
    { href: "/catalog", label: t("catalog") },
    { href: "/bouquets", label: t("bouquets") },
    { href: "/balloons", label: t("balloons") },
    { href: "/weddings-events", label: t("events"), contextLabel: t("eventsShort") },
    { href: "/about", label: t("about") },
    { href: "/contact", label: t("contact") },
  ];

  return (
    <header className={styles.header}>
      <Container variant="wide" className={styles.inner}>
        <div className={styles.brandAndNav}>
          <Wordmark caption />
          <DesktopNavigation items={items} label={t("navigation")} />
        </div>
        <div className={styles.utilities}>
          <span className={styles.location}>{t("location")}</span>
          <div className={styles.desktopLocale}>
            <LanguageSwitcher locale={locale} label={t("language")} />
          </div>
          <CartIndicator countLabel={cart.raw("countLabel")} locale={locale} labels={{
            title: cart("title"), close: cart("close"), empty: cart("empty"), quantity: cart("quantity"), increase: cart.raw("increase"), decrease: cart.raw("decrease"),
            quote: cart("quote"), order: cart("order"), unavailable: cart("unavailable"),
          }} />
          <div className={styles.headerEnquiry}>
            <EnquiryLink>
              <HeaderCtaLabel defaultLabel={t("order")} previewLabel={t("previewEnquire")} />
            </EnquiryLink>
          </div>
          <MobileNavigation
            items={items}
            labels={{
              open: t("open"),
              close: t("close"),
              navigation: t("navigation"),
              location: t("location"),
            }}
            enquiry={
              <EnquiryLink>
                <HeaderCtaLabel defaultLabel={t("order")} previewLabel={t("previewEnquire")} />
              </EnquiryLink>
            }
            language={<LanguageSwitcher locale={locale} label={t("language")} align="start" />}
          />
        </div>
      </Container>
    </header>
  );
}
