import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

import { Studio } from "@/components/admin/studio/studio";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { CMS_CONFIG } from "@/lib/cms/config";

export const metadata: Metadata = {
  title: "Content studio",
  description: "Create, edit, publish and retire Goth content.",
  robots: { index: false, follow: false },
};

export default function StudioPage() {
  return (
    <>
      <PageHeader
        eyebrow="Command console · restricted"
        title="Content studio"
        description="Publish a guide, retire an event file, drop a field note, fix a calendar entry or update an FAQ answer — every collection in one place, without touching a repository by hand. Every save is a commit; the site rebuilds from it."
        crumbs={[{ label: "Admin", href: "/admin/" }, { label: "Studio" }]}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">
            <ShieldCheck className="size-3" /> Admin access required
          </Badge>
          <Badge variant="secondary">
            {CMS_CONFIG.repository} · {CMS_CONFIG.branch}
          </Badge>
          <Link
            href="/admin/"
            className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-primary"
          >
            <ArrowLeft className="size-3" /> Dashboard
          </Link>
        </div>
      </PageHeader>

      <section className="container-page py-8 lg:py-10">
        <Studio />
      </section>
    </>
  );
}
