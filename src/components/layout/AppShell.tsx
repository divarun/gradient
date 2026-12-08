import Link from "next/link"
import { MainNav, SupportLinks } from "./MainNav"
import { appConfig } from "@/config/app"

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <MainNav />
      <main id="main-content" className="ascent-page flex-1">{children}</main>
      <footer className="ascent-footer">
        <Link href="/" className="font-medium">Ascent{appConfig.beta ? " beta" : ""}</Link>
        <SupportLinks />
      </footer>
    </div>
  )
}
