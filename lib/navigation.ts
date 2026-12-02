export const eventCategories = [
  "Survival Battle",
  "Alliance vs Alliance",
  "State Events",
  "Plague Events",
  "Doomsday Challenge",
  "Resource Events",
  "Hero Events",
] as const;

export const calendarCategories = [
  "Alliance Events",
  "Survival Battle",
  "Alliance vs Alliance",
  "State Events",
  "Resource Events",
  "Hero Events",
  "Plague Events",
] as const;

export interface NavItem {
  label: string;
  /** Omitted for a menu-only trigger or an entry that is not available yet. */
  href?: string;
  description?: string;
  children?: NavItem[];
  /** Path that marks the trigger active when the section has no landing page. */
  activePath?: string;
  /** Icon used inside a flyout. Category icons are derived from the label. */
  icon?: "category" | "calculator" | "gift";
  /** Rendered as a non-interactive "soon" entry. */
  disabled?: boolean;
  /** Optional footer link at the bottom of the flyout. */
  footerLabel?: string;
}

export const primaryNav: NavItem[] = [
  { label: "Home", href: "/" },
  {
    label: "Events",
    href: "/events/",
    description: "Every recurring event, scored and broken down",
    footerLabel: "All event intelligence",
    children: eventCategories.map(
      (category): NavItem => ({
        label: category,
        href: `/events/${category.toLowerCase().replaceAll(" ", "-").replaceAll("vs", "vs")}/`,
        icon: "category",
      }),
    ),
  },
  { label: "Guides", href: "/guides/" },
  { label: "Strategies", href: "/strategies/" },
  { label: "Alliance vs Alliance", href: "/alliance-vs-alliance/" },
  { label: "Calendar", href: "/calendar/" },
  {
    label: "Tools",
    activePath: "/tools/",
    description: "Calculators and code drops",
    children: [
      {
        label: "Calculators",
        description: "Planning maths — coming soon",
        icon: "calculator",
        disabled: true,
      },
      {
        label: "Gift codes",
        href: "/tools/gift-codes/",
        description: "Working codes, checked in-game",
        icon: "gift",
      },
    ],
  },
  { label: "Roster", href: "/roster/" },
  { label: "Gallery", href: "/gallery/" },
  { label: "FAQ", href: "/faq/" },
];

/**
 * Trimmed header for the beginner layout: the starter material, the two things
 * a new player opens daily and the questions page. Advanced pages still exist
 * and stay linked from the beginner home; they just stay out of the way.
 */
export const notesNavItem: NavItem = { label: "Notes", href: "/notes/" };

/**
 * Notes join the header after `Strategies` only once leadership has published
 * one; an empty section should not take a navigation slot.
 */
export function primaryNavWithNotes(includeNotes: boolean): NavItem[] {
  if (!includeNotes) return primaryNav;
  const items = [...primaryNav];
  const index = items.findIndex((item) => item.href === "/strategies/");
  items.splice(index + 1, 0, notesNavItem);
  return items;
}

export const beginnerNav: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Guides", href: "/guides/" },
  { label: "Gift codes", href: "/tools/gift-codes/" },
  { label: "Calendar", href: "/calendar/" },
  { label: "FAQ", href: "/faq/" },
];

export const footerNav = [
  {
    heading: "Intel",
    links: [
      { label: "Event guides", href: "/events/" },
      { label: "Field guides", href: "/guides/" },
      { label: "Hero roster", href: "/guides/know-your-heroes/" },
      { label: "Strategy hub", href: "/strategies/" },
      { label: "Field notes", href: "/notes/" },
      { label: "AvA command", href: "/alliance-vs-alliance/" },
    ],
  },
  {
    heading: "Tools",
    links: [
      { label: "Event calendar", href: "/calendar/" },
      { label: "Gift codes", href: "/tools/gift-codes/" },
      { label: "Image library", href: "/gallery/" },
      { label: "Search archive", href: "/search/" },
      { label: "FAQ", href: "/faq/" },
    ],
  },
  {
    heading: "Alliance",
    links: [
      { label: "Admin dashboard", href: "/admin/" },
      { label: "Content studio", href: "/admin/studio/" },
      { label: "Contribute a guide", href: "/admin/#contributing" },
      { label: "Contact command", href: "/admin/#contact" },
    ],
  },
];

export const avaSections = [
  { id: "overview", label: "How AvA works" },
  { id: "scoring", label: "Scoring categories" },
  { id: "phases", label: "Five-phase plan" },
  { id: "overlap", label: "Overlap windows" },
  { id: "planning", label: "Upgrade planning" },
  { id: "coordination", label: "Alliance coordination" },
  { id: "daily-plan", label: "Daily action plan" },
  { id: "errors", label: "Common errors" },
] as const;

export const guideCategories = [
  "Core Systems",
  "Progression",
  "Economy",
  "Combat",
  "Advanced Play",
] as const;

export const strategyCategories = [
  "Alliance Play",
  "Event Scoring",
  "Resource Economy",
  "Combat",
  "Free to Play",
] as const;
