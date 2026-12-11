"use client";

import { useState } from "react";
import styles from "./QuantityStepper.module.css";

type Props = {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  labels: {
    quantity: string;
    decrease: string;
    increase: string;
  };
};

function isValidDraft(text: string): boolean {
  return /^[0-9]*$/.test(text) && (text === "" || Number.isSafeInteger(Number(text)));
}

export function QuantityStepper({ value, min, max, onChange, labels }: Props) {
  const [draft, setDraft] = useState(String(value));
  const [previousValue, setPreviousValue] = useState(value);

  if (previousValue !== value) {
    setPreviousValue(value);
    setDraft(String(value));
  }

  const clamp = (number: number) => Math.max(min, Math.min(max, number));

  const update = (number: number) => {
    const next = clamp(number);

    setDraft(String(next));

    if (next !== value) {
      onChange(next);
    }
  };

  const commit = () => {
    if (draft === "" || !isValidDraft(draft)) {
      setDraft(String(value));
      return;
    }

    update(Number(draft));
  };

  return (
    <div className={styles.stepper}>
      <button
        type="button"
        aria-label={labels.decrease}
        disabled={value <= min}
        onClick={() => update(value - 1)}
      >
        −
      </button>

      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        spellCheck={false}
        role="spinbutton"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-label={labels.quantity}
        value={draft}
        onChange={(event) => {
          const text = event.currentTarget.value;

          if (!isValidDraft(text)) {
            return;
          }

          setDraft(text);

          if (text === "") {
            return;
          }

          const next = Number(text);

          if (next >= min && next <= max && next !== value) {
            onChange(next);
          }
        }}
        onBlur={commit}
        onKeyDown={(event) => {
          switch (event.key) {
            case "Enter":
              event.preventDefault();
              event.currentTarget.blur();
              break;

            case "ArrowUp":
              event.preventDefault();
              update(value + 1);
              break;

            case "ArrowDown":
              event.preventDefault();
              update(value - 1);
              break;
          }
        }}
      />

      <button
        type="button"
        aria-label={labels.increase}
        disabled={value >= max}
        onClick={() => update(value + 1)}
      >
        +
      </button>
    </div>
  );
}
