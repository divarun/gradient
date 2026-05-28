import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const [scenarioAttempts, missionSubmissions] = await Promise.all([
    db.scenarioAttempt.findMany({
      where: { userId: session.user.id },
      include: { scenario: { select: { title: true, slug: true, difficulty: true, roles: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    db.missionSubmission.findMany({
      where: { userId: session.user.id },
      include: { mission: { select: { title: true, slug: true, difficulty: true, roles: true } } },
      orderBy: { completedAt: "desc" },
      take: 50,
    }),
  ])

  return NextResponse.json({ scenarioAttempts, missionSubmissions })
}
