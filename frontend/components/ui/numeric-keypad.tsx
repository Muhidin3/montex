"use client";

import { ArrowLeftOutlined } from "@ant-design/icons";
import { Button } from "antd";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { applyKeypadKey, type KeypadKey, type KeypadRules } from "@/lib/input/keypad";
import { palette } from "@/theme/palette";

interface NumericKeypadProps extends KeypadRules {
  value: string;
  onChange: (value: string) => void;
  unitLabel?: string;
  disabled?: boolean;
}

const DIGIT_ROWS: KeypadKey[][] = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
];

export function NumericKeypad({
  value,
  onChange,
  unitLabel,
  disabled = false,
  maxFractionDigits,
  maxIntegerDigits,
}: NumericKeypadProps) {
  const t = useTranslations("Keypad");
  const rules = { maxFractionDigits, maxIntegerDigits };
  const press = (key: KeypadKey) => onChange(applyKeypadKey(value, key, rules));

  const keyButton = (key: KeypadKey, label: ReactNode, ariaLabel?: string) => (
    <Button
      key={key}
      size="large"
      disabled={disabled}
      aria-label={ariaLabel}
      onClick={() => press(key)}
      className="h-16 text-2xl font-semibold tabular-nums"
    >
      {label}
    </Button>
  );

  return (
    <div className="flex flex-col gap-3">
      <output
        aria-live="polite"
        className="flex h-20 items-baseline justify-end gap-2 rounded-lg border px-4 py-3 tabular-nums"
        style={{ background: palette.paper[0], borderColor: palette.paper[300] }}
      >
        <span className="text-4xl font-semibold" style={{ color: value === "" ? palette.ink[400] : palette.ink[900] }}>
          {value === "" ? "0" : value}
        </span>
        {unitLabel !== undefined && (
          <span className="text-lg" style={{ color: palette.ink[500] }}>
            {unitLabel}
          </span>
        )}
      </output>
      <div className="grid grid-cols-3 gap-2">
        {DIGIT_ROWS.flat().map((key) => keyButton(key, key))}
        {maxFractionDigits > 0 ? keyButton(".", ".", t("decimalPoint")) : keyButton("clear", t("clear"))}
        {keyButton("0", "0")}
        {keyButton("backspace", <ArrowLeftOutlined />, t("backspace"))}
      </div>
      {maxFractionDigits > 0 && (
        <Button type="text" disabled={disabled || value === ""} onClick={() => press("clear")}>
          {t("clear")}
        </Button>
      )}
    </div>
  );
}
