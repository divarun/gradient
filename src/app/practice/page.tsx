import { getServerSession } from "next-auth"
import { AppShell } from "@/components/layout/AppShell"
import { PracticeCatalog, type PracticeItem } from "@/components/PracticeCatalog"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"
import { sampleScenarios } from "@/data/scenarios"
import { sampleMissions } from "@/data/missions"

const catalogFields = { id: true, slug: true, title: true, difficulty: true, roles: true, enabled: true, published: true, isUnlocked: true } as const

export default async function PracticePage({ searchParams }: { searchParams: { type?: string; role?: string } }) {
  const session = await getServerSession(authOptions)
  const userId = session?.user?.id
  const [scenarios, missions, progress, profile] = await Promise.all([
    db.scenario.findMany({ select: { ...catalogFields, summary: true }, orderBy: { createdAt: "asc" } }),
    db.mission.findMany({ select: { ...catalogFields, description: true }, orderBy: { createdAt: "asc" } }),
    userId ? db.progress.findUnique({ where: { userId }, select: { completedScenarios: true, completedMissions: true } }) : null,
    userId ? db.profile.findUnique({ where: { userId }, select: { role: true } }) : null,
  ])

  const availableScenarios = scenarios.length ? scenarios.filter(item => item.enabled && item.published) : sampleScenarios.filter(item => item.enabled).map(item => ({ ...item, id: item.slug }))
  const availableMissions = missions.length ? missions.filter(item => item.enabled && item.published) : sampleMissions.filter(item => item.enabled).map(item => ({ ...item, id: item.slug }))
  const items: PracticeItem[] = [
    ...availableScenarios.map(item => ({
      slug: item.slug, title: item.title, summary: item.summary, difficulty: item.difficulty, roles: [...item.roles],
      type: "scenarios" as const, completed: progress?.completedScenarios.includes(item.id) ?? false, free: item.isUnlocked,
    })),
    ...availableMissions.map(item => ({
      slug: item.slug, title: item.title, summary: item.description, difficulty: item.difficulty, roles: [...item.roles],
      type: "missions" as const, completed: progress?.completedMissions.includes(item.id) ?? false, free: item.isUnlocked,
    })),
  ]
  const requestedRole = ["PM", "EM", "IC"].find(role => role === searchParams.role)

  return (
    <AppShell>
      <section className="ascent-section-head">
        <p className="ascent-eyebrow"><span /> Practice</p>
        <h1>Put your judgment to work.</h1>
        <p>Make a call in a realistic scenario or apply what you learn on your own work.</p>
      </section>
      <PracticeCatalog
        items={items}
        isGuest={!userId}
        initialRole={requestedRole ?? profile?.role}
        initialType={searchParams.type === "missions" || searchParams.type === "scenarios" ? searchParams.type : "all"}
      />
    </AppShell>
  )
}
