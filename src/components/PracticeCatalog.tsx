"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { ArrowRight, Check, Compass, FileText, LockKeyhole, Search } from "lucide-react"
import { readVendorCase, VENDOR_CASE_SLUG } from "@/lib/vendor-case"

export type PracticeItem = {
  slug: string
  title: string
  summary: string
  difficulty: string
  roles: string[]
  type: "scenarios" | "missions"
  free: boolean
  completed: boolean
}

const roleLabels = { PM: "Product", EM: "Engineering management", IC: "Individual contributor" } as const
const types = [{ id: "all", name: "All practice" }, { id: "scenarios", name: "Scenarios" }, { id: "missions", name: "Missions" }] as const
const difficultyLabels: Record<string, string> = { BEGINNER: "Beginner", INTERMEDIATE: "Intermediate", ADVANCED: "Advanced" }
const roleKey = "ascent_guest_role"
const itemKey = (item: PracticeItem) => `${item.type}/${item.slug}`
const vendorKey = `scenarios/${VENDOR_CASE_SLUG}`

function hasDraft(item: PracticeItem) {
  try {
    if (item.type === "missions") return Boolean(localStorage.getItem(`ascent_mission_draft_${item.slug}`)?.trim())
    const draft = JSON.parse(localStorage.getItem(`ascent_scenario_draft_${item.slug}`) ?? "{}")
    return Boolean(draft && typeof draft === "object" && Object.values(draft).some(value => typeof value === "string" && value.trim()))
  } catch {
    return false
  }
}

export function PracticeCatalog({ items, isGuest, initialRole, initialType }: {
  items: PracticeItem[]
  isGuest: boolean
  initialRole?: string
  initialType: typeof types[number]["id"]
}) {
  const [type, setType] = useState(initialType)
  const [role, setRole] = useState(initialRole ?? "")
  const [difficulty, setDifficulty] = useState("")
  const [query, setQuery] = useState("")
  const [freeOnly, setFreeOnly] = useState(false)
  const [drafts, setDrafts] = useState<Set<string>>(new Set())
  const [vendorState, setVendorState] = useState<ReturnType<typeof readVendorCase>>(null)

  useEffect(() => {
    setType(initialType)
    try {
      const savedRole = isGuest && !initialRole ? localStorage.getItem(roleKey) : null
      setRole(initialRole ?? (savedRole && Object.hasOwn(roleLabels, savedRole) ? savedRole : ""))
    } catch {
      setRole(initialRole ?? "")
    }
  }, [initialRole, initialType, isGuest])

  useEffect(() => {
    const refresh = () => {
      setDrafts(new Set(items.filter(hasDraft).map(itemKey)))
      setVendorState(readVendorCase())
    }
    refresh()
    window.addEventListener("pageshow", refresh)
    return () => window.removeEventListener("pageshow", refresh)
  }, [items])

  function changeRole(value: string) {
    setRole(value)
    if (!isGuest) return
    try {
      if (value) localStorage.setItem(roleKey, value)
      else localStorage.removeItem(roleKey)
    } catch {}
  }

  function reset() {
    setType("all")
    changeRole("")
    setDifficulty("")
    setFreeOnly(false)
    setQuery("")
  }

  const vendorDraft = !!vendorState && !vendorState.decision
  const isDraft = (item: PracticeItem) => drafts.has(itemKey(item)) || (itemKey(item) === vendorKey && vendorDraft)
  const isComplete = (item: PracticeItem) => item.completed || (itemKey(item) === vendorKey && !!vendorState?.decision)
  const hrefFor = (item: PracticeItem) => {
    const key = itemKey(item)
    const resumeWritten = drafts.has(key) && !(key === vendorKey && vendorDraft)
    return `/${key}${resumeWritten ? "?resume=1" : ""}`
  }
  const accessible = items.filter(item => !isGuest || item.free)
  const roleMatch = (item: PracticeItem) => !role || item.roles.includes(role)
  const typeMatch = (item: PracticeItem) => type === "all" || item.type === type
  const draftToResume = accessible.find(item => itemKey(item) === vendorKey && vendorDraft)
    ?? accessible.find(isDraft)
  const unfinished = accessible.filter(item => !isComplete(item) && roleMatch(item) && typeMatch(item))
  const next = draftToResume
    ?? unfinished.find(item => itemKey(item) === vendorKey)
    ?? unfinished[0]
    ?? accessible.find(item => !isComplete(item))

  const search = query.trim().toLowerCase()
  const visible = items.filter(item =>
    (type === "all" || item.type === type) &&
    (!role || item.roles.includes(role)) &&
    (!difficulty || item.difficulty === difficulty) &&
    (!freeOnly || item.free) &&
    (!search || `${item.title} ${item.summary}`.toLowerCase().includes(search))
  ).sort((a, b) => {
    const priority = (item: PracticeItem) => (isGuest && !item.free ? 2 : 0) - Number(isDraft(item))
    return priority(a) - priority(b)
  })

  return (
    <>
      {next && (
        <section className="practice-next" aria-labelledby="practice-next-title">
          <div>
            <p className="ascent-eyebrow"><span /> {draftToResume ? "Continue practicing" : "Up next"}</p>
            <h2 id="practice-next-title">{next.title}</h2>
            <p>{itemKey(next) === vendorKey && !draftToResume ? "Ask for evidence, make the purchase call, and leave with a decision memo." : next.summary}</p>
          </div>
          <Link href={hrefFor(next)} className="ascent-button">
            {draftToResume ? "Resume your draft" : "Start exercise"} <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </section>
      )}
      <div className="catalog-controls">
        <div className="catalog-types" aria-label="Exercise type">
          {types.map(option => <button type="button" key={option.id} aria-pressed={type === option.id} onClick={() => setType(option.id)}>{option.name}</button>)}
        </div>
        <div className="catalog-filters">
          <label className="catalog-search"><Search size={17} aria-hidden="true" /><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search practice" aria-label="Search practice" /></label>
          <select aria-label="Role" value={role} onChange={event => changeRole(event.target.value)}>
            <option value="">All roles</option>
            {Object.entries(roleLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
          <select aria-label="Difficulty" value={difficulty} onChange={event => setDifficulty(event.target.value)}>
            <option value="">All levels</option>
            {Object.entries(difficultyLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
          {isGuest && <label className="catalog-check"><input type="checkbox" checked={freeOnly} onChange={event => setFreeOnly(event.target.checked)} /> No sign-in needed</label>}
        </div>
      </div>
      <div className="catalog-summary">
        <p role="status">{visible.length} {visible.length === 1 ? "exercise" : "exercises"}</p>
        {(type !== "all" || role || difficulty || search || freeOnly) && <button type="button" onClick={reset}>Clear filters</button>}
      </div>
      {visible.length === 0 ? (
        <div className="catalog-empty"><h2>No matching exercises</h2><p>Try a different search or clear the filters.</p></div>
      ) : (
        <div className="catalog-grid">
          {visible.map(item => {
            const key = itemKey(item)
            const locked = isGuest && !item.free
            const inProgress = !locked && isDraft(item)
            const Icon = item.type === "scenarios" ? Compass : FileText
            return (
              <Link href={hrefFor(item)} className="catalog-card" key={key}>
                <div className="catalog-card-meta">
                  <span><Icon size={16} aria-hidden="true" />{key === vendorKey ? "Interactive scenario" : item.type === "scenarios" ? "Scenario" : "Mission"}</span>
                  <span>{difficultyLabels[item.difficulty] ?? item.difficulty}</span>
                </div>
                <h2>{item.title}</h2>
                <p>{item.summary}</p>
                <div className="catalog-card-footer">
                  {locked ? <span><LockKeyhole size={14} aria-hidden="true" /> Sign-in required</span>
                    : inProgress ? <strong>Resume draft</strong>
                    : isComplete(item) ? <span><Check size={15} aria-hidden="true" /> Completed</span>
                    : <span>{item.roles.join(" · ")}</span>}
                  <ArrowRight size={17} aria-hidden="true" />
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </>
  )
}
