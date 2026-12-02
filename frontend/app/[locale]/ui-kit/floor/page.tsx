import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { FloorShowcase } from "./floor-showcase";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("UiKit.floor");
  return { title: t("pageTitle") };
}

export default function FloorUiKitPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }
  return <FloorShowcase />;
}
