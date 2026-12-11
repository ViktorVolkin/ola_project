// Complete SYNTHETIC OLD editorial documents for page composition. Caption-only
// fixtures no longer represent the strict array boundary's required media data.
import {syntheticPilotDocument, legacyPilotDocument} from "../unit/sanity-attribute-pilot.fixture";
const title = {en:"Synthetic", ru:"Синтетический", sr:"Sintetički"};
export const bouquetLabels = legacyPilotDocument(syntheticPilotDocument("bouquetsPage"));
for (const key of ["cardSoft","cardNatural","cardPeachy","cardWild","cardSunset","cardLavender","cardGarden","cardBeauty"]) bouquetLabels[key] = title;
export const balloonLabels = legacyPilotDocument(syntheticPilotDocument("balloonsPage"));
for (const [group,keys] of [["categories",["sets","balloons","gifts","personalised"]],["favourites",["blush","birthday","colourful","neutral"]]] as const) {
  const section=balloonLabels[group] as Record<string, Record<string, unknown>>;
  for (const key of keys) section[key].title = title;
}
