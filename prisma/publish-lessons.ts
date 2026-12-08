import { PrismaClient } from "@prisma/client"
import { sampleModules } from "../src/data/modules"
import { sampleScenarios } from "../src/data/scenarios"
import { sampleMissions } from "../src/data/missions"

const db = new PrismaClient()

function updateEntry(ref: string) {
  if (ref.startsWith("scenario:")) {
    const slug = ref.slice("scenario:".length)
    const scenario = sampleScenarios.find(item => item.slug === slug)
    if (!scenario) throw new Error(`Unknown scenario: ${slug}`)
    const { summary, context, prompts, rubric, staticFeedback } = scenario
    return db.scenario.update({ where: { slug }, data: { summary, context, prompts, rubric, staticFeedback } })
  }

  if (ref.startsWith("mission:")) {
    const slug = ref.slice("mission:".length)
    const mission = sampleMissions.find(item => item.slug === slug)
    if (!mission) throw new Error(`Unknown mission: ${slug}`)
    const { description, instructions, staticGuidance, checklist, staticFeedback } = mission
    return db.mission.update({ where: { slug }, data: { description, instructions, staticGuidance, checklist: [...checklist], staticFeedback } })
  }

  const lesson = sampleModules.find(item => item.slug === ref)
  if (!lesson) throw new Error(`Unknown module: ${ref}`)
  return db.module.update({ where: { slug: ref }, data: { content: lesson.content, summary: lesson.summary, quiz: lesson.quiz ?? [] } })
}

async function main() {
  const refs = [...new Set(process.argv.slice(2))]
  if (!refs.length) throw new Error("Usage: npm run db:publish-content -- <module-slug | scenario:slug | mission:slug> ...")

  // Prisma executes the updates together. A missing row rolls back the batch.
  await db.$transaction(refs.map(updateEntry))
  console.log(`Published ${refs.length} item(s): ${refs.join(", ")}`)
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
}).finally(() => db.$disconnect())
