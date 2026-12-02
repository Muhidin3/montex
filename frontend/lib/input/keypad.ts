export type KeypadKey =
  | "0"
  | "1"
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "."
  | "backspace"
  | "clear";

export interface KeypadRules {
  maxFractionDigits: number;
  maxIntegerDigits: number;
}

export function applyKeypadKey(value: string, key: KeypadKey, rules: KeypadRules): string {
  if (key === "clear") {
    return "";
  }
  if (key === "backspace") {
    return value.slice(0, -1);
  }

  const separatorIndex = value.indexOf(".");
  const hasSeparator = separatorIndex !== -1;

  if (key === ".") {
    if (rules.maxFractionDigits === 0 || hasSeparator) {
      return value;
    }
    return value === "" ? "0." : `${value}.`;
  }

  if (hasSeparator) {
    const fractionDigits = value.length - separatorIndex - 1;
    return fractionDigits >= rules.maxFractionDigits ? value : `${value}${key}`;
  }

  if (value === "0") {
    return key;
  }
  return value.length >= rules.maxIntegerDigits ? value : `${value}${key}`;
}

export function completedKeypadValue(value: string): string | null {
  if (value === "") {
    return null;
  }
  return value.endsWith(".") ? value.slice(0, -1) : value;
}
