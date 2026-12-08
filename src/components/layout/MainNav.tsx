"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useSession } from "next-auth/react"
import { Activity, BookOpen, Compass, Mountain, UserRound } from "lucide-react"
import { appConfig } from "@/config/app"
import { getSupportOrigin } from "@/lib/support-origin"

export function SupportLinks() {
  const pathname = getSupportOrigin(usePathname())
  const suffix = pathname ? `?from=${encodeURIComponent(pathname)}` : ""
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2">
      <Link href={appConfig.feedbackUrl + suffix}>Give feedback</Link>
      <Link href={appConfig.bugReportUrl + suffix}>Report a bug</Link>
    </div>
  )
}

export function MainNav() {
  const pathname = usePathname()
  const { data: session } = useSession()
  const signedIn = !!session?.user
  const links = [
    { href: "/practice", label: "Practice", icon: Compass, roots: ["/practice", "/scenarios", "/missions"] },
    { href: "/learn", label: "Library", icon: BookOpen, roots: ["/learn"] },
    ...(signedIn ? [{ href: "/dashboard", label: "Progress", icon: Activity, roots: ["/dashboard"] }] : []),
  ]

  return (
    <header className="ascent-nav">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-20 focus:bg-card focus:p-3">Skip to content</a>
      <div className="ascent-nav-inner">
        <Link href="/" className="ascent-brand"><Mountain size={19} aria-hidden="true" /><span>Ascent</span></Link>
        <nav aria-label="Main navigation">
          {links.map(({ href, label, icon: Icon, roots }) => {
            const active = roots.some(root => pathname === root || pathname.startsWith(root + "/"))
            return <Link key={href} href={href} aria-current={active ? "page" : undefined}><Icon size={16} aria-hidden="true" />{label}</Link>
          })}
        </nav>
        {signedIn ? (
          <Link href="/profile" className="ascent-account" aria-label="Account" aria-current={pathname === "/profile" ? "page" : undefined}><UserRound size={17} aria-hidden="true" /></Link>
        ) : (
          <Link href="/login" className="ascent-account">Sign in</Link>
        )}
      </div>
    </header>
  )
}
