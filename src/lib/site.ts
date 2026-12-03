export const site = {
  name: "VEYRA ORBITAL",
  title: "VEYRA ORBITAL: a week above the world",
  description:
    "Week-long stays on a private station in low Earth orbit. First flights 2031.",
  /** First crewed launch, used by the T-minus counter. */
  firstLaunch: new Date("2031-03-21T06:00:00Z"),
} as const

export type NavItem = { readonly href: `#${string}`, readonly label: string }

export const navItems: readonly NavItem[] = [
  { href: "#journey", label: "Journey" },
  { href: "#station", label: "Station" },
  { href: "#missions", label: "Missions" },
  { href: "#plan", label: "Reserve" },
]
