import { defineType, defineField, defineArrayMember } from "sanity";
import { resolutionWarning } from "../../lib/image-quality.mjs";
import { localized } from "../shared/fields.js";
import { PriceInput } from "../../components/PriceInput.js";

const collectionOptions = [
  { title: "All Arrangements (legacy — not needed for all bouquets)", value: "bouquet-soft-romance" },
  { title: "Single-Variety Bouquets", value: "bouquet-natural-airy" },
  { title: "Signature Bouquets", value: "bouquet-peachy-mood" },
  { title: "Flowers in a Box", value: "bouquet-wild-beauty" },
  { title: "Flowers in a Basket", value: "bouquet-sunset" },
  { title: "Flowers in a Handbag", value: "bouquet-lavender-haze" },
  { title: "Flowers & Gifts", value: "bouquet-garden-style" },
  { title: "Bridal Bouquets", value: "bouquet-natural-beauty" },
  { title: "Helium & Personalised Balloons", value: "balloons-category-sets" },
  { title: "Surprise Boxes with Balloons", value: "balloons-category-balloons" },
  { title: "Gender Reveal Party", value: "balloons-category-gifts" },
  { title: "Photo Zones & Event Décor", value: "balloons-category-personalised" },
  { title: "Balloon Bouquet with a Personalised Balloon", value: "balloons-favourite-blush" },
  { title: "Birthday Balloon Arrangement with a Number", value: "balloons-favourite-birthday" },
  { title: "Personalised BOBO Balloon", value: "balloons-favourite-colourful" },
  { title: "Romantic Hearts", value: "balloons-favourite-neutral" },
];

export const product = defineType({
  name: "product",
  title: "Product",
  type: "document",

  fields: [
    localized("title", "Product name", false, true),

    defineField({
      name: "slug",
      title: "Slug",
      description: "Generate from the English title. Keep stable after publication.",
      type: "slug",
      options: {
        source: "title.en",
        maxLength: 96,
      },
      validation: (Rule) =>
        Rule.required().custom((value) => {
          if (!value) return true;

          return typeof value.current === "string" &&
            /^[a-z0-9][a-z0-9-]{0,95}$/.test(value.current)
            ? true
            : "Use 1-96 lowercase Latin letters, digits and hyphens. No spaces or tabs.";
        }),
    }),

    defineField({
      name: "category",
      title: "Category",
      type: "string",
      options: {
        list: [
          { title: "Bouquets", value: "bouquets" },
          { title: "Balloons", value: "balloons" },
          { title: "Gifts", value: "gifts" },
        ],
      },
      validation: (Rule) => Rule.required(),
    }),

    defineField({
      name: "collections",
      title: "Collections",
      description: "A product may appear in multiple editorial collections.",
      type: "array",
      of: [defineArrayMember({ type: "string", options: { list: collectionOptions } })],
      validation: (Rule) => Rule.unique().custom((value) =>
        value === undefined || (Array.isArray(value) && value.every((item) => collectionOptions.some((option) => option.value === item)))
          ? true : "Choose only known collections.",
      ),
    }),

    defineField({
      name: "priceCents",
      title: "Price in euro cents",
      description: "100 cents = 1 euro. Enter 8500 for €85.00.",
      components: {
        input: PriceInput,
      },
      type: "number",
      validation: (Rule) =>
        Rule.required()
          .integer()
          .min(0)
          .custom((value) =>
            typeof value === "number" && Number.isSafeInteger(value)
              ? true
              : "Enter a finite whole number of euro cents.",
          ),
    }),

    defineField({
      name: "images",
      title: "Product gallery",
      description:
        "The first image is used as the product cover. Add alternative text in English, Russian, and Serbian for every image.",
      type: "array",

      of: [
        defineArrayMember({
          type: "image",
          options: {
            hotspot: true,
            accept: "image/jpeg,image/png,image/webp",
          },
          fields: [
            localized("alt", "Alternative text", false, true),
          ],
          validation: (Rule) =>
            [Rule.required().custom((value) =>
              value &&
              typeof value === "object" &&
              value.asset &&
              typeof value.asset._ref === "string" &&
              value.asset._ref.length > 0
                ? true
                : "Add an image asset to this gallery item.",
            ), Rule.custom(resolutionWarning).warning()],
        }),
        defineArrayMember({
          name: "video",
          title: "Video",
          type: "file",
          options: { accept: "video/mp4,video/webm" },
          fields: [
            localized("description", "Accessible video description", false, true),
            defineField({ name: "poster", title: "Poster", type: "image", validation: Rule => Rule.custom(resolutionWarning).warning(), options: { hotspot: true, accept: "image/jpeg,image/png,image/webp" } }),
          ],
          validation: (Rule) => Rule.required().custom(async (value, context) => {
            const ref = value && typeof value === "object" ? value.asset?._ref : undefined;
            const match = typeof ref === "string" && /^file-[a-f0-9]{40}-(mp4|webm)$/.exec(ref);
            if (!match) return "Add an MP4 or WebM file asset.";
            const asset = await context.getClient({ apiVersion: "2025-02-19" }).fetch(
              '*[_id == $id][0]{_id, _type, mimeType, extension}', { id: ref },
            );
            return asset?._id === ref && asset._type === "sanity.fileAsset" &&
              asset.extension === match[1] && asset.mimeType === `video/${match[1]}`
              ? true : "The video asset must match its MP4 or WebM file type.";
          }),
        }),
      ],

      validation: (Rule) => Rule.required().min(1).max(10).custom((value) =>
        !value || (Array.isArray(value) && value[0] && typeof value[0] === "object" && "_type" in value[0] && value[0]._type === "image")
          ? true : "The first gallery item must be an image for the product cover.",
      ),
    }),

    defineField({
      name: "active",
      title: "Visible in catalog",
      description: "Enable to display this product in the public catalog after publication.",
      type: "boolean",
      initialValue: true,
      validation: (Rule) => Rule.required(),
    }),
    localized("description", "Product description", true, true),
  ],

  preview: {
    select: {
      title: "title.en",
      subtitle: "category",
      media: "images.0",
    },
  },
});
