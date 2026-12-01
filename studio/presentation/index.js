import { presentationTool, defineLocations } from "sanity/presentation";

/** @param {string | null} previewUrl */
export function presentationPlugins(previewUrl) {
  return [
    ...(previewUrl
      ? [
          presentationTool({
            title: "Home preview / Редактировать на странице",
            allowOrigins: [previewUrl],
            previewUrl: {
              initial: `${previewUrl}/en`,
              previewMode: { enable: "/api/draft-mode/enable" },
            },
            resolve: {
              // SDK 6.24.0 dereferences a null main-document query result on selection.
              // Keep optional auto-selection disabled; overlay intents still target homePage.
              locations: {
                bouquetsPage: defineLocations({
                  locations: [
                    { title: "English · Bouquets", href: "/en/bouquets" },
                    { title: "Русский · Букеты", href: "/ru/bouquets" },
                    { title: "Srpski · Buketi", href: "/sr/bouquets" },
                  ],
                }),
                homePage: defineLocations({
                  locations: [
                    { title: "English · Home", href: "/en" },
                    { title: "Русский · Главная", href: "/ru" },
                    { title: "Srpski · Početna", href: "/sr" },
                  ],
                }),
                aboutPage: defineLocations({
                  locations: [
                    { title: "English · About", href: "/en/about" },
                    { title: "Русский · О студии", href: "/ru/about" },
                    { title: "Srpski · O studiju", href: "/sr/about" },
                  ],
                }),
                weddingsPage: defineLocations({
                  locations: [
                    { title: "English · Weddings & events", href: "/en/weddings-events" },
                    { title: "Русский · Свадьбы и события", href: "/ru/weddings-events" },
                    { title: "Srpski · Venčanja i događaji", href: "/sr/weddings-events" },
                  ],
                }),
                balloonsPage: defineLocations({
                  locations: [
                    { title: "English · Balloons & gifts", href: "/en/balloons" },
                    { title: "Русский · Шары и подарки", href: "/ru/balloons" },
                    { title: "Srpski · Baloni i pokloni", href: "/sr/balloons" },
                  ],
                }),
                contactPage: defineLocations({
                  locations: [
                    { title: "English · Contact", href: "/en/contact" },
                    { title: "Русский · Контакты", href: "/ru/contact" },
                    { title: "Srpski · Kontakt", href: "/sr/contact" },
                  ],
                }),
              },
            },
          }),
        ]
      : []),
  ];
}
