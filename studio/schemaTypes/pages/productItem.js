import { defineType, defineField, defineArrayMember } from "sanity";
import { localized } from "../shared/fields.js";
import { PriceInput } from "../../components/PriceInput.js";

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
      validation: (Rule) => Rule.required(),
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
            Rule.required().custom((value) =>
              value &&
              typeof value === "object" &&
              value.asset &&
              typeof value.asset._ref === "string" &&
              value.asset._ref.length > 0
                ? true
                : "Add an image asset to this gallery item.",
            ),
        }),
      ],

      validation: (Rule) => Rule.required().min(1).max(10),
    }),

    defineField({
      name: "active",
      title: "Visible in catalog",
      description: "Enable to display this product in the public catalog after publication.",
      type: "boolean",
      initialValue: false,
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
