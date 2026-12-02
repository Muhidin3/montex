export const FACTORY_TIME_ZONE = "Africa/Addis_Ababa";

export type CalendarSystem = "gregorian" | "ethiopic";

export type DateTimeStyle = "date" | "dateTime" | "time";

const INTL_LOCALE_BY_APP_LOCALE: Record<string, string> = {
  en: "en-GB",
  am: "am-ET",
};

function intlLocale(appLocale: string, calendar: CalendarSystem): string {
  const base = INTL_LOCALE_BY_APP_LOCALE[appLocale] ?? INTL_LOCALE_BY_APP_LOCALE.en;
  return `${base}-u-ca-${calendar === "ethiopic" ? "ethiopic" : "gregory"}-nu-latn`;
}

const STYLE_OPTIONS: Record<DateTimeStyle, Intl.DateTimeFormatOptions> = {
  date: { day: "numeric", month: "short", year: "numeric" },
  dateTime: {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  },
  time: { hour: "2-digit", minute: "2-digit", hourCycle: "h23" },
};

export function formatFactoryDateTime(
  value: Date,
  options: { appLocale: string; calendar: CalendarSystem; style: DateTimeStyle },
): string {
  const formatter = new Intl.DateTimeFormat(intlLocale(options.appLocale, options.calendar), {
    ...STYLE_OPTIONS[options.style],
    timeZone: FACTORY_TIME_ZONE,
  });
  if (options.calendar === "gregorian") {
    return formatter.format(value);
  }
  const parts = formatter.formatToParts(value);
  return parts
    .filter((part, index) => part.type !== "era" && parts[index + 1]?.type !== "era")
    .map((part) => part.value)
    .join("");
}

const BUSINESS_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function businessDateToInstant(value: string): Date {
  if (!BUSINESS_DATE.test(value)) {
    throw new Error(`Expected a YYYY-MM-DD business date, received "${value}"`);
  }
  return new Date(`${value}T12:00:00Z`);
}

export function parseInstant(value: string): Date {
  const instant = new Date(value);
  if (Number.isNaN(instant.getTime())) {
    throw new Error(`Expected an ISO timestamp, received "${value}"`);
  }
  return instant;
}
