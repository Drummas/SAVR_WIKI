import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import { ArrowLeft, ArrowUpRight, NotebookPen } from "lucide-react";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd } from "@/components/json-ld";
import { mdxComponents } from "@/components/mdx-components";
import { Badge } from "@/components/ui/badge";
import { getNote, getNotes, getSiteConfig } from "@/lib/content";
import { articleSchema, breadcrumbSchema, buildMetadata } from "@/lib/seo";
import { formatDate } from "@/lib/utils";

export function generateStaticParams() {
  return getNotes().map((note) => ({ slug: note.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const note = getNote(slug);
  if (!note) return {};
  return buildMetadata({
    title: note.title,
    description: note.summary,
    path: `/notes/${note.slug}/`,
    image: note.heroImage ?? "/og.png",
    type: "article",
    keywords: [note.kind, note.category, ...note.tags],
  });
}

export default async function NotePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const note = getNote(slug);
  if (!note) notFound();

  const site = getSiteConfig();
  const others = getNotes()
    .filter((entry) => entry.slug !== note.slug)
    .slice(0, 4);

  return (
    <>
      <JsonLd
        data={[
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Notes", path: "/notes/" },
            { name: note.title, path: `/notes/${note.slug}/` },
          ]),
          articleSchema({
            title: note.title,
            description: note.summary,
            path: `/notes/${note.slug}/`,
            updated: note.updated,
            category: note.category,
          }),
        ]}
      />

      <header className="relative overflow-hidden border-b border-border/60 pt-7">
        <div className="pointer-events-none absolute inset-0 grid-mask opacity-60" aria-hidden="true" />
        <div className="container-page relative pb-9">
          <Breadcrumbs
            items={[{ label: "Notes", href: "/notes/" }, { label: note.title }]}
            className="mb-6"
          />
          <div className="flex flex-wrap items-center gap-2">
            <Badge>
              <NotebookPen className="size-3" /> {note.kind}
            </Badge>
            <Badge variant="secondary">{note.category}</Badge>
            {note.tags.map((tag) => (
              <Badge key={tag} variant="outline">
                {tag}
              </Badge>
            ))}
          </div>
          <h1 className="mt-4 max-w-4xl font-display text-4xl uppercase leading-[0.94] tracking-wide text-foreground sm:text-5xl">
            {note.title}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground pretty sm:text-[15px]">
            {note.summary}
          </p>
          <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground/60">
            Updated {formatDate(note.updated)}
            {note.author ? ` · ${note.author}` : ""} · {site.allianceName}
          </p>
        </div>
      </header>

      <div className="container-page py-8 lg:py-10">
        <div className="max-w-3xl">
          {note.body ? (
            <div className="prose-tactical">
              <MDXRemote
                source={note.body}
                components={mdxComponents()}
                options={{
                  mdxOptions: {
                    remarkPlugins: [remarkGfm],
                    rehypePlugins: [rehypeSlug],
                  },
                }}
              />
            </div>
          ) : (
            <p className="text-sm leading-relaxed text-muted-foreground">
              This note has no body yet.
            </p>
          )}

          <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-border/60 pt-6">
            <Link
              href="/notes/"
              className="inline-flex items-center gap-2 rounded-sm border border-border px-3 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
            >
              <ArrowLeft className="size-3.5" /> All notes
            </Link>
            <Link
              href="/search/"
              className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground/60 transition-colors hover:text-primary"
            >
              Search the archive
            </Link>
          </div>

          {others.length > 0 && (
            <div className="mt-10">
              <p className="eyebrow mb-3">More notes</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {others.map((entry) => (
                  <Link
                    key={entry.slug}
                    href={`/notes/${entry.slug}/`}
                    className="group flex items-center justify-between gap-3 rounded-sm border border-border/60 bg-card/40 px-3.5 py-3 transition-colors hover:border-primary/40"
                  >
                    <span className="min-w-0">
                      <span className="block font-mono text-[9px] uppercase tracking-[0.14em] text-primary/60">
                        {entry.kind}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-foreground group-hover:text-primary-soft">
                        {entry.title}
                      </span>
                    </span>
                    <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground group-hover:text-primary" />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
