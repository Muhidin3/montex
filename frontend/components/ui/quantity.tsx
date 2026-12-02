import { useTranslations } from "next-intl";
import { groupDecimalString } from "@/lib/format/decimal";

export type QuantityUnit = "kg" | "m" | "pcs" | "rolls" | "bundles" | "cartons" | "etb" | "minutes";

interface QuantityProps {
  value: string;
  unit: QuantityUnit;
  emphasis?: boolean;
}

export function Quantity({ value, unit, emphasis = false }: QuantityProps) {
  const t = useTranslations("Units");
  const amount = groupDecimalString(value);

  if (unit === "etb") {
    return (
      <span className={`tabular-nums whitespace-nowrap ${emphasis ? "font-semibold" : ""}`}>
        <span className="me-1 text-[0.85em] opacity-70">{t("etb")}</span>
        {amount}
      </span>
    );
  }

  return (
    <span className={`tabular-nums whitespace-nowrap ${emphasis ? "font-semibold" : ""}`}>
      {amount}
      <span className="ms-1 text-[0.85em] opacity-70">{t(unit)}</span>
    </span>
  );
}
