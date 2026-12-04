import { structureTool } from "sanity/structure";

/** @param {string | null} previewUrl */
export function createStructurePlugin(previewUrl) {
  return structureTool({
    title: previewUrl ? "Section forms / Поля" : "Home forms — preview URL not configured",
    structure: (S) =>
      S.list()
        .title("Home · EN / RU / SR")
        .items([
          S.listItem()
            .title("Bouquets · listing and hero")
            .child(S.document().schemaType("bouquetsPage").documentId("bouquetsPage")),
          S.listItem()
            .title("Home page · six sections + buttons")
            .child(S.document().schemaType("homePage").documentId("homePage")),
          S.listItem()
            .title("About OLA · six sections + buttons")
            .child(S.document().schemaType("aboutPage").documentId("aboutPage")),
          S.listItem()
            .title("Weddings & events · six sections + buttons")
            .child(S.document().schemaType("weddingsPage").documentId("weddingsPage")),
          S.listItem()
            .title("Balloons & gifts · five sections + buttons")
            .child(S.document().schemaType("balloonsPage").documentId("balloonsPage")),
          S.listItem()
            .title("Contact · enquiry + FAQ")
            .child(S.document().schemaType("contactPage").documentId("contactPage")),
          S.documentTypeListItem("product").title("Products"),
        ]),
  });
}
