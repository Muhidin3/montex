import { useLocale } from "next-intl";
import {
  businessDateToInstant,
  formatFactoryDateTime,
  parseInstant,
  type CalendarSystem,
  type DateTimeStyle,
} from "@/lib/format/date";

type DateTimeTextProps =
  | { instant: string; style?: DateTimeStyle; calendar?: CalendarSystem }
  | { businessDate: string; calendar?: CalendarSystem };

export function DateTimeText(props: DateTimeTextProps) {
  const appLocale = useLocale();
  const calendar = props.calendar ?? "gregorian";

  if ("businessDate" in props) {
    const instant = businessDateToInstant(props.businessDate);
    return (
      <time dateTime={props.businessDate} className="tabular-nums whitespace-nowrap">
        {formatFactoryDateTime(instant, { appLocale, calendar, style: "date" })}
      </time>
    );
  }

  const instant = parseInstant(props.instant);
  return (
    <time dateTime={instant.toISOString()} className="tabular-nums whitespace-nowrap">
      {formatFactoryDateTime(instant, { appLocale, calendar, style: props.style ?? "dateTime" })}
    </time>
  );
}
