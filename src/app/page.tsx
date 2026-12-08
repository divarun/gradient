import Link from "next/link"
import { ArrowDown, ArrowRight, BookOpen, Compass, Route } from "lucide-react"
import { AppShell } from "@/components/layout/AppShell"
import { QuickDecision } from "@/components/QuickDecision"

const routes = [
  { title: "Practice a decision", description: "Work through a scenario or apply a technique on your own work.", href: "/practice", icon: Compass },
  { title: "Follow a learning path", description: "Read, practice, and make something useful for your role.", href: "/learn#learning-paths", icon: Route },
  { title: "Look up a concept", description: "Find a short lesson on evaluation, risk, cost, and more.", href: "/learn#lesson-library", icon: BookOpen },
]

export default function HomePage() {
  return (
    <AppShell>
      <div className="ascent-home">
        <section className="home-splash" aria-labelledby="home-title">
          <div className="home-intro">
            <p className="ascent-eyebrow"><span /> AI decision training</p>
            <h1 id="home-title">Make better<br className="hidden sm:block" /> <em>AI decisions.</em></h1>
            <p className="home-lede">Practice the calls you’ll make at work, from vetting a vendor to deciding when AI-generated code is ready to ship.</p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <a href="#quick-decision" className="ascent-button">Try a decision <ArrowDown size={17} aria-hidden="true" /></a>
              <Link href="/practice" className="ascent-text-link">Browse practice <ArrowRight size={16} aria-hidden="true" /></Link>
            </div>
            <p className="home-note">Free to try. No account needed.</p>
          </div>
          <QuickDecision />
        </section>
        <section aria-label="Explore Ascent" className="home-routes">
          {routes.map(({ title, description, href, icon: Icon }) => (
            <Link href={href} key={href}>
              <Icon size={20} aria-hidden="true" />
              <div><h2>{title}</h2><p>{description}</p></div>
              <ArrowRight size={17} className="ml-auto shrink-0" aria-hidden="true" />
            </Link>
          ))}
        </section>
      </div>
    </AppShell>
  )
}
