// Local pilot schema inspection/build only. Do not open a connected Studio until
// the owner separately approves staging creation/import and write credentials.
// This config imports no Presentation/secret helper and has no production fallback.
import {defineConfig} from "sanity";
import {bouquetsPage} from "./schemaTypes/pages/bouquetsPage.js";
import {balloonsPage} from "./schemaTypes/pages/balloonsPage.js";
export default defineConfig({
  name: "attribute-pilot", title: "OLA · LOCAL pilot (not imported)",
  projectId: "zhn2ddaj", dataset: "staging", plugins: [],
  schema: {types: [bouquetsPage, balloonsPage]},
});
