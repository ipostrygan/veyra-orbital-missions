import type { Metadata, Viewport } from "next"
import { IntroScript } from "@/features/intro/IntroScript"
import { fontVariables } from "@/lib/fonts"
import { site } from "@/lib/site"
import "./globals.css"

export const metadata: Metadata = {
  title: site.title,
  description: site.description,
  applicationName: site.name,
  openGraph: {
    title: site.title,
    description: site.description,
    siteName: site.name,
    type: "website",
  },
}

export const viewport: Viewport = {
  themeColor: "#050507",
  colorScheme: "dark",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The intro script sets data-intro on <html> before hydration.
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <head>
        <IntroScript />
      </head>
      <body className="min-h-dvh bg-bg text-fg">{children}</body>
    </html>
  )
}
