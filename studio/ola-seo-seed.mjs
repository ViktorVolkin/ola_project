import { getCliClient } from 'sanity/cli';
import { writeFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { homedir } from 'node:os';

const copy = {
  homePage: {
    en: [
      'Flowers & balloons in Budva, Montenegro',
      'Order bespoke bouquets, balloons and event decorations from OLA Floral Studio in Budva. Flower delivery along the coast of Montenegro.'
    ],
    ru: [
      'Цветы и шары с доставкой в Будве',
      'Авторские букеты, воздушные шары и праздничный декор от OLA Floral Studio. Доставка цветов в Будве и по побережью Черногории.'
    ],
    sr: [
      'Cvijeće i baloni u Budvi, Crna Gora',
      'Naručite autorske bukete, balone i dekoraciju proslava u studiju OLA u Budvi. Dostava cvijeća duž crnogorskog primorja.'
    ]
  },

  bouquetsPage: {
    en: [
      'Flower bouquets & delivery in Budva',
      'Discover bespoke bouquets, single-variety bouquets and floral arrangements in boxes and baskets. Order flowers from OLA Floral Studio in Budva.'
    ],
    ru: [
      'Букеты цветов с доставкой в Будве',
      'Авторские букеты, монобукеты и цветочные композиции в коробках и корзинах. Закажите цветы в OLA Floral Studio в Будве.'
    ],
    sr: [
      'Buketi cvijeća i dostava u Budvi',
      'Autorski buketi, buketi od jedne vrste cvijeća i aranžmani u kutijama i korpama. Naručite cvijeće u studiju OLA u Budvi.'
    ]
  },

  balloonsPage: {
    en: [
      'Helium balloons & balloon sets in Budva',
      'Order helium balloons, BOBO balloons and balloon arrangements for birthdays, surprises and celebrations in Budva, Montenegro.'
    ],
    ru: [
      'Гелиевые и воздушные шары в Будве',
      'Гелиевые шары, BOBO и композиции из шаров для дней рождения, сюрпризов и праздников. Закажите оформление в Будве, Черногория.'
    ],
    sr: [
      'Helijumski baloni i setovi u Budvi',
      'Naručite helijumske balone, BOBO balone i aranžmane za rođendane, iznenađenja i proslave u Budvi, Crna Gora.'
    ]
  },

  weddingsPage: {
    en: [
      'Wedding flowers & event decor in Montenegro',
      'Wedding bouquets, floral arrangements and event decorations in Montenegro. Discuss the style and details of your celebration with OLA Floral Studio.'
    ],
    ru: [
      'Свадебная флористика и декор в Черногории',
      'Свадебные букеты, цветочные композиции и оформление мероприятий в Черногории. Обсудите стиль и детали вашего праздника с OLA Floral Studio.'
    ],
    sr: [
      'Cvijeće za vjenčanja i dekoracija u Crnoj Gori',
      'Vjenčani buketi, cvjetni aranžmani i dekoracija događaja u Crnoj Gori. Dogovorite stil i detalje proslave sa studijem OLA.'
    ]
  },

  aboutPage: {
    en: [
      'About our floral studio in Budva',
      'Meet OLA Floral Studio in Budva, Montenegro. We create individual bouquets, balloon arrangements and decor with attention to colour and detail.'
    ],
    ru: [
      'О нашей цветочной студии в Будве',
      'Познакомьтесь с OLA Floral Studio в Будве. Создаём индивидуальные букеты, воздушные шары и праздничное оформление с вниманием к деталям.'
    ],
    sr: [
      'O našem cvjetnom studiju u Budvi',
      'Upoznajte OLA Floral Studio u Budvi. Kreiramo individualne bukete, aranžmane od balona i dekoraciju proslava sa pažnjom prema detaljima.'
    ]
  },

  contactPage: {
    en: [
      'Contact & flower orders in Budva',
      'Contact OLA Floral Studio to order flowers, balloons or event decor in Budva, Montenegro. Discuss delivery, your preferences and budget.'
    ],
    ru: [
      'Контакты и заказ цветов в Будве',
      'Свяжитесь с OLA Floral Studio, чтобы заказать букет, воздушные шары или оформление мероприятия. Обсудим доставку, пожелания и бюджет.'
    ],
    sr: [
      'Kontakt i naručivanje cvijeća u Budvi',
      'Kontaktirajte studio OLA za bukete, balone ili dekoraciju događaja u Budvi. Dogovorite dostavu, želje i budžet.'
    ]
  },

  catalogSeo: {
    en: [
      'Flower & balloon catalogue in Budva',
      'Browse bouquets, floral arrangements and balloons from OLA Floral Studio. Explore products, prices and options for your occasion in Budva.'
    ],
    ru: [
      'Каталог цветов, букетов и шаров в Будве',
      'Выберите букеты, цветочные композиции и воздушные шары в каталоге OLA Floral Studio. Смотрите цены и варианты для вашего повода.'
    ],
    sr: [
      'Katalog cvijeća, buketa i balona u Budvi',
      'Pogledajte bukete, cvjetne aranžmane i balone studija OLA. Istražite ponudu, cijene i opcije za svoju priliku u Budvi.'
    ]
  }
};

const ids = Object.keys(copy).filter(
  key => key !== 'catalogSeo'
);

const planPath = resolve(
  homedir(),
  'Backups/ola-sanity/seo-seed-plan.json'
);

const client = getCliClient({
  apiVersion: '2025-02-19'
}).withConfig({
  useCdn: false,
  perspective: 'raw',
  stega: false
});

const { projectId, dataset } = client.config();

// Prevent accidental writes to another project or dataset.
if (projectId !== 'zhn2ddaj' || dataset !== 'staging') {
  throw Error('Wrong project/dataset');
}

const query = `
  *[_id in $ids] {
    _id,
    _type,
    _rev,
    seo,
    catalogSeo
  }
`;

const docs = await client.fetch(query, {
  ids: [
    ...ids,
    ...ids.map(id => 'drafts.' + id)
  ]
});

// Verify that all published pages exist.
for (const id of ids) {
  if (!docs.some(d => d._id === id && d._type === id)) {
    throw Error('Missing published page ' + id);
  }
}

const plan = [];

for (const d of docs) {
  const id = d._id.replace(/^drafts\./, '');

  if (d._type !== id) {
    throw Error('Unexpected type ' + d._id);
  }

  const set = {};

  const keys = id === 'homePage'
    ? ['seo', 'catalogSeo']
    : ['seo'];

  for (const key of keys) {
    const src = copy[key === 'seo' ? id : key];
    const existing = d[key];

    if (
      existing != null &&
      (
        typeof existing !== 'object' ||
        Array.isArray(existing)
      )
    ) {
      throw Error('Malformed ' + key);
    }

    const next = structuredClone(
      existing ?? { _type: 'seoSettings' }
    );

    for (const [field, i] of [
      ['title', 0],
      ['description', 1]
    ]) {
      if (
        next[field] != null &&
        (
          typeof next[field] !== 'object' ||
          Array.isArray(next[field])
        )
      ) {
        throw Error('Malformed ' + field);
      }

      next[field] ??= {};

      for (const lang of ['en', 'ru', 'sr']) {
        if (
          next[field][lang] != null &&
          typeof next[field][lang] !== 'string'
        ) {
          throw Error('Malformed translation');
        }

        // Preserve existing manual SEO values.
        if (!next[field][lang]?.trim()) {
          next[field][lang] = src[lang][i];
        }
      }
    }

    if (JSON.stringify(existing) !== JSON.stringify(next)) {
      set[key] = next;
    }
  }

  if (Object.keys(set).length) {
    plan.push({
      id: d._id,
      rev: d._rev,
      set,
      before: Object.fromEntries(
        Object.keys(set).map(key => [
          key,
          d[key] ?? null
        ])
      )
    });
  }
}

const normalized = plan.sort(
  (a, b) => a.id.localeCompare(b.id)
);

// DRY RUN
if (process.env.OLA_SEO_APPLY !== '1') {
  writeFileSync(
    planPath,
    JSON.stringify({
      projectId,
      dataset,
      plan: normalized
    }, null, 2) + '\n',
    {
      mode: 0o600,
      flag: 'wx'
    }
  );

  console.log(JSON.stringify(normalized, null, 2));

  console.log(
    `DRY RUN: ${normalized.length} documents; ` +
    `saved ${planPath}; no writes`
  );

} else {
  // APPLY
  const saved = JSON.parse(
    readFileSync(planPath, 'utf8')
  );

  if (
    saved.projectId !== projectId ||
    saved.dataset !== dataset ||
    JSON.stringify(saved.plan) !==
      JSON.stringify(normalized)
  ) {
    throw Error(
      'Plan differs; do not apply; regenerate reviewed plan'
    );
  }

  if (!normalized.length) {
    console.log('Nothing to change');

  } else {
    let tx = client.transaction();

    for (const p of normalized) {
      tx = tx.patch(
        p.id,
        patch => patch
          .ifRevisionId(p.rev)
          .set(p.set)
      );
    }

    await tx.commit({
      visibility: 'sync'
    });

    // Verify saved values directly from Sanity.
    const after = await client.fetch(query, {
      ids: normalized.map(p => p.id)
    });

    for (const p of normalized) {
      for (const key of Object.keys(p.set)) {
        const actual = after.find(
          d => d._id === p.id
        )?.[key];

        for (const field of ['title', 'description']) {
          for (const lang of ['en', 'ru', 'sr']) {
            if (
              actual?.[field]?.[lang] !==
              p.set[key][field][lang]
            ) {
              throw Error(
                'Read-back mismatch ' + p.id + ' ' + key
              );
            }
          }
        }
      }
    }

    console.log(
      `APPLIED AND VERIFIED: ${normalized.length} documents; ` +
      `no product writes`
    );
  }
}
