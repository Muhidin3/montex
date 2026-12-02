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
    <div className="flex min-h-screen flex-1" style={{ background: palette.paper[0] }}>
      <div className="flex min-w-0 flex-1 flex-col px-6 py-6 sm:px-10 sm:py-8">
        <header className="flex items-center justify-between gap-4">
          <BrandMark tone="light" />
          <LocaleSwitcher />
        </header>
        <main className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-[400px]">
            <LoginForm />
          </div>
        </main>
        <footer className="text-[13px]" style={{ color: palette.ink[500] }}>
          {t("footer")}
        </footer>
      </div>
      <LoginBrandPanel />
    </div>
  );
}
