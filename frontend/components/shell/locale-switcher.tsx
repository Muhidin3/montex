"use client";

import { Segmented } from "antd";
import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

type AppLocale = (typeof routing.locales)[number];

function isAppLocale(value: string): value is AppLocale {
  return routing.locales.some((locale) => locale === value);
}

export function LocaleSwitcher() {
  const t = useTranslations("Shell.locale");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Segmented<string>
      size="small"
      aria-label={t("label")}
      value={locale}
      disabled={pending}
      options={routing.locales.map((value) => ({ value, label: t(value) }))}
      onChange={(next) => {
        if (!isAppLocale(next)) {
          return;
        }
        startTransition(() => router.replace(pathname, { locale: next }));
      }}
    />
  );
}
