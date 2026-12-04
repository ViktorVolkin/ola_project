// Synthetic editorial documents for page-composition tests; not CMS content.
const title = {en:"Synthetic", ru:"Синтетический", sr:"Sintetički"};
export const bouquetLabels = Object.fromEntries(["cardSoft","cardNatural","cardPeachy","cardWild","cardSunset","cardLavender","cardGarden","cardBeauty"].map(key => [key,title]));
export const balloonLabels = {categories:Object.fromEntries(["sets","balloons","gifts","personalised"].map(key => [key,{title}])),favourites:Object.fromEntries(["blush","birthday","colourful","neutral"].map(key => [key,{title}]))};
