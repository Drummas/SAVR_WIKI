"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Calculator, ChevronDown, Gift, Menu, Search, X } from "lucide-react";

import siteConfig from "@/data/site.json";
import { BrandMark } from "@/components/brand-mark";
import { CategoryIcon } from "@/components/category-icon";
import { ExperienceToggle } from "@/components/experience/experience-toggle";
import { useExperience } from "@/components/experience/experience-provider";
import { SearchTrigger } from "@/components/search/search-trigger";
import { ThemeMenu, ThemePicker } from "@/components/theme/theme-switcher";
import { ClockControls } from "@/components/time/clock-controls";
import { ClockMenu } from "@/components/time/clock-menu";
import { useClock } from "@/components/time/clock-provider";
import { LiveClock } from "@/components/time/live-clock";
import { ServerDay } from "@/components/time/server-day";
import { beginnerNav, primaryNavWithNotes, type NavItem } from "@/lib/navigation";
import { cn } from "@/lib/utils";

function isActive(pathname: string, href?: string) {
  if (!href) return false;
  if (href === "/") return pathname === "/";
  const base = href.replace(/\/$/, "");
  return pathname === base || pathname === `${base}/` || pathname.startsWith(`${base}/`);
}

function NavChildIcon({ item, className }: { item: NavItem; className?: string }) {
  if (item.icon === "calculator") return <Calculator className={className} aria-hidden="true" />;
  if (item.icon === "gift") return <Gift className={className} aria-hidden="true" />;
  if (item.icon === "category") return <CategoryIcon category={item.label} className={className} />;
  return null;
}

/**
 * Shared flyout for header sections (Events, Tools). Hover/focus opens it, but
 * the panel is stateful so picking an entry closes it immediately — a CSS-only
 * menu stays open after the click because the pointer is still parked over the
 * header. A section without a landing page (Tools) uses a button trigger so it
 * never navigates to a missing route.
 */
function NavFlyout({ item }: { item: NavItem }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const active = isActive(pathname, item.href ?? item.activePath ?? "");
  const wide = (item.children?.length ?? 0) > 4;

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  function close() {
    setOpen(false);
  }

  return (
    <div
      ref={wrapper}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={close}
      onFocus={() => setOpen(true)}
      onBlur={(event) => {
        const next = event.relatedTarget as Node | null;
        if (next && event.currentTarget.contains(next)) return;
        // let a click on an entry land before the panel disappears
        window.setTimeout(() => {
          if (!wrapper.current?.contains(document.activeElement)) close();
        }, 0);
      }}
    >
      {item.href ? (
        <Link
          href={item.href}
          data-active={active}
          aria-haspopup="true"
          aria-expanded={open}
          className="nav-link uppercase tracking-wide"
        >
          {item.label}
          <ChevronDown className={cn("size-3 transition-transform", open && "rotate-180")} />
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          data-active={active}
          aria-haspopup="true"
          aria-expanded={open}
          aria-label={`${item.label} menu`}
          className="nav-link uppercase tracking-wide"
        >
          {item.label}
          <ChevronDown className={cn("size-3 transition-transform", open && "rotate-180")} />
        </button>
      )}
      <div
        className={cn(
          "absolute top-full z-50 pt-3 transition-all duration-150",
          wide ? "left-0 w-[520px]" : "right-0 w-[340px]",
          open ? "visible translate-y-0 opacity-100" : "invisible translate-y-1 opacity-0",
        )}
      >
        <div className="hud-corners rounded-lg border border-border bg-popover p-2 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]">
          <div className={cn("grid gap-1", wide ? "grid-cols-2" : "grid-cols-1")}>
            {item.children?.map((child) => {
              const body = (
                <>
                  <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-sm border border-border bg-background/60 text-muted-foreground transition-colors group-hover/item:border-primary/40 group-hover/item:text-primary">
                    <NavChildIcon item={child} className="size-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-medium text-foreground">{child.label}</span>
                    <span className="mt-0.5 block font-mono text-[9px] uppercase tracking-[0.1em] text-muted-foreground/60">
                      {child.description ?? (item.label === "Events" ? "Event file" : "Tool")}
                    </span>
                  </span>
                  {child.disabled && (
                    <span className="ml-auto shrink-0 rounded-sm border border-border/70 bg-background/60 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.1em] text-muted-foreground/50">
                      Soon
                    </span>
                  )}
                </>
              );

              if (!child.href || child.disabled) {
                return (
                  <div
                    key={child.label}
                    aria-disabled="true"
                    className="flex cursor-not-allowed items-start gap-2.5 rounded-sm px-3 py-2.5 opacity-55"
                  >
                    {body}
                  </div>
                );
              }

              return (
                <Link
                  key={child.label}
                  href={child.href}
                  onClick={close}
                  className="group/item flex items-start gap-2.5 rounded-sm px-3 py-2.5 transition-colors hover:bg-secondary"
                >
                  {body}
                </Link>
              );
            })}
          </div>
          {item.href && item.footerLabel && (
            <Link
              href={item.href}
              onClick={close}
              className="mt-1 flex items-center justify-between rounded-sm border-t border-border/60 px-3 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-primary transition-colors hover:bg-primary/5"
            >
              {item.footerLabel} <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export function SiteHeader({ server, notes }: { server: string; notes: boolean }) {
  const pathname = usePathname();
  const clock = useClock();
  const { experience } = useExperience();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const navItems = primaryNavWithNotes(notes).filter((item) => item.label !== "Home");
  const starterNav = beginnerNav.filter((item) => item.label !== "Home");

  return (
    <>
      <div className="hidden border-b border-border/50 bg-ink lg:block">
        <div className="container-page flex h-8 items-center justify-between font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground/70">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 text-primary/80">
              <span className="size-1 animate-pulse-soft rounded-full bg-primary" />
              {siteConfig.callsign} field manual
            </span>
            <span className="h-3 w-px bg-border" />
            <span>{server}</span>
            <span className="h-3 w-px bg-border" />
            <ServerDay />
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden xl:inline">Fan-made · verify live event data</span>
            <span className="hidden h-3 w-px bg-border xl:block" />
            <ThemeMenu />
            <span className="h-3 w-px bg-border" />
            <ClockMenu />
            <span className="h-3 w-px bg-border" />
            <Link href="/admin/" className="transition-colors hover:text-primary">
              Admin
            </Link>
          </div>
        </div>
      </div>

      <header className="sticky top-0 z-50 border-b border-border/70 bg-background/90 backdrop-blur-xl">
        <div className="container-page flex h-[62px] items-center justify-between gap-3">
          <Link
            href="/"
            aria-label={`${siteConfig.allianceName} (${siteConfig.callsign}) home`}
            className="shrink-0"
          >
            <BrandMark />
          </Link>

          <nav
            className="experience-advanced-only hidden items-center lg:flex [&_.nav-link]:px-1.5"
            aria-label="Primary navigation"
          >
            {navItems.map((item) =>
              item.children ? (
                <NavFlyout key={item.label} item={item} />
              ) : item.href ? (
                <Link
                  key={item.label}
                  href={item.href}
                  data-active={isActive(pathname, item.href)}
                  aria-label={
                    item.label === "Alliance vs Alliance" ? "Alliance vs Alliance" : undefined
                  }
                  title={item.label === "Alliance vs Alliance" ? "Alliance vs Alliance" : undefined}
                  className="nav-link uppercase tracking-wide"
                >
                  {item.label === "Alliance vs Alliance" ? "AvA" : item.label}
                </Link>
              ) : null,
            )}
          </nav>

          <nav
            className="experience-beginner-only hidden items-center lg:flex [&_.nav-link]:px-1.5"
            aria-label="Beginner navigation"
          >
            {starterNav.map((item) =>
              item.href ? (
                <Link
                  key={item.label}
                  href={item.href}
                  data-active={isActive(pathname, item.href)}
                  className="nav-link uppercase tracking-wide"
                >
                  {item.label}
                </Link>
              ) : null,
            )}
          </nav>

          <div className="flex items-center gap-2">
            <ExperienceToggle />
            <SearchTrigger />
            <Link
              href="/calendar/"
              className="hidden h-9 items-center rounded-sm border border-primary/40 bg-primary/10 px-3 font-mono text-[10px] uppercase tracking-[0.12em] text-primary transition-colors hover:bg-primary hover:text-primary-foreground xl:inline-flex"
            >
              Event clock
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex size-9 items-center justify-center rounded-sm border border-border bg-secondary/40 text-muted-foreground lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="size-4" />
            </button>
          </div>
        </div>
      </header>

      <DialogPrimitive.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
          <DialogPrimitive.Content className="fixed inset-y-0 right-0 z-[71] flex w-[min(92vw,380px)] flex-col border-l border-border bg-panel data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right">
            <DialogPrimitive.Title className="sr-only">
              {siteConfig.allianceName} navigation
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">
              {experience === "beginner"
                ? "Browse starter guides, gift codes, the calendar and the FAQ."
                : "Browse events, guides, strategies, AvA, calendar, tools, roster, gallery and FAQ."}
            </DialogPrimitive.Description>
            <div className="flex items-center justify-between border-b border-border/70 px-4 py-3.5">
              <Link href="/" onClick={() => setMobileOpen(false)}>
                <BrandMark />
              </Link>
              <DialogPrimitive.Close
                className="inline-flex size-9 items-center justify-center rounded-sm border border-border text-muted-foreground"
                aria-label="Close menu"
              >
                <X className="size-4" />
              </DialogPrimitive.Close>
            </div>

            <div className="no-scrollbar flex-1 overflow-y-auto px-4 py-4">
              <div className="mb-5 rounded-sm border border-border bg-background/60 p-3">
                <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-primary">
                  Event clock
                </p>
                <LiveClock size="md" className="mt-1.5" />
                <p className="mt-1 font-mono text-[8px] uppercase tracking-[0.1em] text-muted-foreground/60">
                  {clock.nowMs
                    ? `${clock.formatWeekday(clock.nowMs)} · ${clock.formatDate(clock.nowMs)}`
                    : "\u00a0"}
                </p>
                <ServerDay
                  showDate={false}
                  className="mt-1 font-mono text-[9px] uppercase tracking-[0.12em]"
                />
                <ClockControls className="mt-3" compact />
              </div>

              <div className="mb-5 rounded-sm border border-border bg-background/60 p-3">
                <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-primary">
                  Appearance
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground/70">
                  Palette for this device
                </p>
                <ThemePicker className="mt-2.5" />
              </div>

              <Link
                href="/search/"
                onClick={() => setMobileOpen(false)}
                className="mb-5 flex items-center gap-2 rounded-sm border border-border bg-secondary/40 px-3 py-3 text-sm text-muted-foreground"
              >
                <Search className="size-4 text-primary" />
                Search the archive
                <span className="ml-auto font-mono text-[9px] uppercase tracking-widest text-muted-foreground/50">
                  /
                </span>
              </Link>

              <p className="eyebrow-muted mb-2">Navigation</p>
              <nav
                className="experience-advanced-only flex flex-col"
                aria-label="Mobile navigation"
              >
                {navItems.map((item) =>
                  item.href ? (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center justify-between border-b border-border/50 py-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
                        isActive(pathname, item.href) && "text-primary",
                      )}
                    >
                      {item.label}
                      <span aria-hidden="true" className="font-mono text-xs text-muted-foreground/50">
                        →
                      </span>
                    </Link>
                  ) : (
                    <div
                      key={item.label}
                      className={cn(
                        "flex items-center justify-between border-b border-border/50 py-3 text-sm font-medium text-foreground",
                        isActive(pathname, item.activePath ?? "") && "text-primary",
                      )}
                    >
                      {item.label}
                      <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground/50">
                        Menu
                      </span>
                    </div>
                  ),
                )}
              </nav>

              <nav
                className="experience-beginner-only flex flex-col"
                aria-label="Beginner navigation"
              >
                {beginnerNav.map((item) =>
                  item.href ? (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center justify-between border-b border-border/50 py-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
                        isActive(pathname, item.href) && "text-primary",
                      )}
                    >
                      {item.label}
                      <span aria-hidden="true" className="font-mono text-xs text-muted-foreground/50">
                        →
                      </span>
                    </Link>
                  ) : null,
                )}
              </nav>

              {navItems
                .filter((item) => item.children?.length)
                .map((group) => (
                  <div key={group.label} className="experience-advanced-only mt-6">
                    <p className="eyebrow-muted mb-2">{group.label}</p>
                    <div className="grid grid-cols-1 gap-1">
                      {group.children?.map((child) =>
                        child.href && !child.disabled ? (
                          <Link
                            key={child.label}
                            href={child.href}
                            onClick={() => setMobileOpen(false)}
                            className="flex items-center gap-2.5 rounded-sm px-2 py-2 text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                          >
                            <NavChildIcon item={child} className="size-3.5 text-primary/70" />
                            {child.label}
                          </Link>
                        ) : (
                          <span
                            key={child.label}
                            aria-disabled="true"
                            className="flex items-center gap-2.5 rounded-sm px-2 py-2 text-xs text-muted-foreground/45"
                          >
                            <NavChildIcon item={child} className="size-3.5" />
                            {child.label}
                            <span className="ml-auto font-mono text-[8px] uppercase tracking-[0.12em]">
                              Soon
                            </span>
                          </span>
                        ),
                      )}
                    </div>
                  </div>
                ))}

              <div className="mt-6 grid grid-cols-2 gap-2">
                <Link
                  href="/admin/"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-sm border border-border px-3 py-2.5 text-center font-mono text-[10px] uppercase tracking-widest text-muted-foreground hover:border-primary/40 hover:text-primary"
                >
                  Admin
                </Link>
                <Link
                  href="/calendar/"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-sm border border-primary/40 bg-primary/10 px-3 py-2.5 text-center font-mono text-[10px] uppercase tracking-widest text-primary"
                >
                  Event clock
                </Link>
              </div>
            </div>

            <div className="border-t border-border/70 px-4 py-3 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground/50">
              {siteConfig.allianceName} · {siteConfig.callsign} · Fan-made
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  );
}
