import type { Metadata } from "next";
import Link from "next/link";
import { NotebookPen } from "lucide-react";

import { NoteCard } from "@/components/content/cards";
import { JsonLd } from "@/components/json-ld";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getNotes } from "@/lib/content";
import { breadcrumbSchema, buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Field Notes",
  description:
    "Short, dated updates from Goth leadership: tips, corrections, patch notes and announcements that do not need a full guide.",
  path: "/notes/",
  keywords: ["alliance notes", "field notes", "tips", "patch notes", "announcements"],
});

export default function NotesPage() {
  const notes = getNotes();
  const kinds = [...new Set(notes.map((note) => note.kind))];

  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Notes", path: "/notes/" },
        ])}
      />
      <PageHeader
        eyebrow={`Field notes · ${String(notes.length).padStart(2, "0")} entries`}
        title="Short updates, dated and sourced"
        description="Not everything needs a full guide. This is where leadership posts a tip, a correction or a change that only takes a paragraph."
        crumbs={[{ label: "Notes" }]}
      >
        <div className="flex flex-wrap gap-2">
          <Badge>
            <NotebookPen className="size-3" /> Tips &amp; announcements
          </Badge>
          {kinds.map((kind) => (
            <Badge key={kind} variant="secondary">
              {kind}
            </Badge>
          ))}
        </div>
      </PageHeader>

      <section className="container-page py-10">
        {notes.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {notes.map((note) => (
              <NoteCard key={note.slug} note={note} />
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-border/70 bg-card/40 p-8 text-center">
            <NotebookPen className="mx-auto size-8 text-primary/50" />
            <h2 className="mt-4 font-display text-2xl uppercase tracking-wide text-foreground">
              No notes published yet
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
              Leadership can publish the first one from the content studio. A note appears here, in
              search and in the sitemap as soon as the site rebuilds.
            </p>
            <Button asChild className="mt-5">
              <Link href="/admin/studio/">Open content studio</Link>
            </Button>
          </div>
        )}
      </section>
    </>
  );
}
