import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { UiKitShowcase } from "./ui-kit-showcase";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("UiKit");
  return { title: t("pageTitle") };
}

export default function UiKitPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }
  return <UiKitShowcase />;
}
