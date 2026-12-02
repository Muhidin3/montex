import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LoginBrandPanel } from "@/components/auth/login-brand-panel";
import { LoginForm } from "@/components/auth/login-form";
import { BrandMark } from "@/components/shell/brand-mark";
import { LocaleSwitcher } from "@/components/shell/locale-switcher";
import { palette } from "@/theme/palette";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Login");
  return { title: t("pageTitle") };
}

export default async function LoginPage() {
  const t = await getTranslations("Login");
  return (
    <div className="flex min-h-screen flex-1" style={{ background: palette.paper[100] }}>
      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between px-5 py-5 sm:px-10">
          <span className="lg:invisible">
            <BrandMark tone="light" />
          </span>
          <LocaleSwitcher />
        </header>
        <main className="flex flex-1 items-start justify-center px-4 pb-16 pt-[8vh] lg:items-center lg:pt-0">
          <div className="w-full max-w-[420px]">
            <LoginForm />
            <p className="mt-6 text-center text-[13px]" style={{ color: palette.ink[500] }}>
              {t("helpText")}
            </p>
          </div>
        </main>
      </div>
      <LoginBrandPanel />
    </div>
  );
}
