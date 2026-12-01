import { createElement } from "react";

const formatter = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
});

/** @param {import("sanity").NumberInputProps} props */
export function PriceInput(props) {
  const cents = props.value;

  const price =
    typeof cents === "number" &&
    Number.isSafeInteger(cents) &&
    cents >= 0
      ? formatter.format(cents / 100)
      : "—";

  return createElement(
    "div",
    null,
    props.renderDefault(props),
    createElement(
      "p",
      {
        style: {
          margin: "8px 0 0",
          fontWeight: 500,
        },
        "aria-live": "polite",
      },
      `Product price: ${price}`,
    ),
  );
}
