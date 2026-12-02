const DECIMAL_STRING = /^(-?)(\d+)(?:\.(\d+))?$/;
const GROUP_SIZE = 3;

export function isDecimalString(value: string): boolean {
  return DECIMAL_STRING.test(value);
}

export function groupDecimalString(value: string): string {
  const match = DECIMAL_STRING.exec(value);
  if (match === null) {
    throw new Error(`Expected a decimal string, received "${value}"`);
  }
  const [, sign, integerPart, fractionPart] = match;
  const groups: string[] = [];
  for (let end = integerPart.length; end > 0; end -= GROUP_SIZE) {
    groups.unshift(integerPart.slice(Math.max(0, end - GROUP_SIZE), end));
  }
  const grouped = groups.join(",");
  return fractionPart === undefined ? `${sign}${grouped}` : `${sign}${grouped}.${fractionPart}`;
}

export function decimalSign(value: string): -1 | 0 | 1 {
  const match = DECIMAL_STRING.exec(value);
  if (match === null) {
    throw new Error(`Expected a decimal string, received "${value}"`);
  }
  const [, sign, integerPart, fractionPart = ""] = match;
  if (/^0+$/.test(integerPart) && /^0*$/.test(fractionPart)) {
    return 0;
  }
  return sign === "-" ? -1 : 1;
}
