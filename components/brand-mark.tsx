import siteConfig from "@/data/site.json";
import { BrandWordmark } from "@/components/brand-wordmark";
import { cn } from "@/lib/utils";

const heights = {
  sm: "h-8",
  md: "h-11",
  lg: "h-14",
  xl: "h-20",
} as const;

export function BrandMark({
  className,
  compact = false,
  size = "md",
}: {
  className?: string;
  compact?: boolean;
  size?: keyof typeof heights;
}) {
  return (
    <span className={cn("flex min-w-0 flex-col items-start gap-1.5", className)}>
      <BrandWordmark
        className={cn(heights[size], "drop-shadow-[0_0_14px_rgba(224,27,38,0.28)]")}
        sizes={
          size === "xl" ? "(min-width: 640px) 340px, 280px" : "(min-width: 1024px) 110px, 92px"
        }
      />
      {!compact && (
        <span className="whitespace-nowrap font-mono text-[7.5px] uppercase leading-none tracking-[0.22em] text-muted-foreground/70">
          {siteConfig.allianceName} · Last Asylum Ops
        </span>
      )}
    </span>
  );
}

/** Square "G" crest used where the full wordmark would not fit. */
export function BrandCrest({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-sm border border-primary/30 bg-[#08080a]",
        className,
      )}
    >
      <img
        src="/brand/goth-mark.png"
        alt=""
        aria-hidden="true"
        width={192}
        height={192}
        className="size-full select-none object-contain p-0.5"
      />
    </span>
  );
}
