"use client";

import type { ComponentProps, ReactNode } from "react";
import { Accordion } from "@/components/ui/accordion";
import ToolHeaderCard from "./tool-header-card";

type ToolPageLayoutProps = {
  title: string;
  description: string;
  /** Default: sama dengan `title`. */
  breadcrumbLabel?: string;
  tags?: ComponentProps<typeof ToolHeaderCard>["tags"];
  aboutTitle: string;
  aboutDescription: ReactNode;
  accordionItems: ComponentProps<typeof Accordion>["items"];
  children: ReactNode;
};

export default function ToolPageLayout({
  title,
  description,
  breadcrumbLabel,
  tags,
  aboutTitle,
  aboutDescription,
  accordionItems,
  children,
}: ToolPageLayoutProps) {
  return (
    <div className="space-y-8">
      <ToolHeaderCard
        title={title}
        description={description}
        breadcrumbs={[
          { label: "Home", href: "/", isHome: true },
          { label: breadcrumbLabel ?? title },
        ]}
        tags={tags}
      />

      {children}

      <div className="rounded-2xl border border-(--border) bg-(--surface) p-6 shadow-(--shadow-soft) space-y-6">
        <div>
          <h2 className="text-xl font-bold text-foreground">{aboutTitle}</h2>
          <p className="text-sm text-muted mt-2">{aboutDescription}</p>
        </div>
        <Accordion items={accordionItems} />
      </div>
    </div>
  );
}
