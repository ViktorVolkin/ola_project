import { defineConfig } from "sanity";
import { schemaTypes } from "./schemaTypes/index.js";
import { presentationPlugins } from "./presentation/index.js";
import { createStructurePlugin } from "./structure/index.js";

// Public configuration only. No read/deploy token belongs in a Studio variable.
const previewOrigin = process.env.SANITY_STUDIO_PREVIEW_ORIGIN;
const previewUrl = (() => {
  if (!previewOrigin) return null;
  try {
    const url = new URL(previewOrigin);
    return url.origin === previewOrigin &&
      (url.protocol === "https:" || (url.protocol === "http:" && url.hostname === "localhost"))
      ? previewOrigin
      : null;
  } catch {
    return null;
  }
})();

export default defineConfig({
  name: "default",
  title: "OLA Home",
  projectId: "zhn2ddaj",
  dataset: "production",
  plugins: [
    ...presentationPlugins(previewUrl),
    createStructurePlugin(previewUrl),
  ],
  schema: { types: schemaTypes },
  document: {
    singletons: [
      "homePage",
      "aboutPage",
      "weddingsPage",
      "balloonsPage",
      "contactPage",
      "bouquetsPage",
    ],
  },
});
