export const VENDOR_CASE_SLUG = "ai-vendor-evaluation"
export const VENDOR_CASE_URL = `/scenarios/${VENDOR_CASE_SLUG}`
const storageKey = "ascent_vendor_case_v1"

export const vendorEvidence = {
  methodology: {
    label: "Ask how they measured accuracy",
    detail: "Find out which tickets and outcomes count toward the headline number.",
    title: "The benchmark counts only answered tickets",
    finding: "Of 100 historical tickets, the tool answered 70 and reviewers accepted 63. That’s 90% of answers, but 63 acceptable outcomes per 100 incoming tickets. Seven answers were wrong and 30 tickets needed a handoff.",
    risk: "The benchmark omits the work that goes to your team and the effort to recover from incorrect answers.",
    gate: "Retest on representative tickets and count acceptable answers, incorrect answers, and handoffs against all incoming tickets.",
  },
  reference: {
    label: "Interview a customer who ran a pilot",
    detail: "Ask what happened after rollout and what the aggregate metrics missed.",
    title: "Customers got faster replies and reopened more tickets",
    finding: "The reference shared two groups of 100 tickets. Median first response fell from 18 hours to 4 hours, while reopened tickets went from 6 to 9 per 100. The groups came from different queues.",
    risk: "Different ticket mixes and a small sample make it hard to tell whether the tool caused the change. First response also measures something different from resolution.",
    gate: "Compare like-for-like queues and track time to resolution, reopen rate, and time spent on rework.",
  },
  data: {
    label: "Review the data terms",
    detail: "Find out what the vendor stores and what your team can test safely.",
    title: "The contract leaves a data question open",
    finding: "The draft contract allows the vendor to retain ticket contents for 30 days. Your security team hasn’t approved that arrangement. The vendor can run a sandbox trial on synthetic tickets while the terms are being reviewed.",
    risk: "A sandbox can test behavior on designed examples. It provides limited evidence about messy incoming tickets, and it does not clear real customer data for use.",
    gate: "Get written approval for the data handling terms before using customer data. Use synthetic tickets for a first pass while approval is pending.",
  },
} as const

export const vendorDecisions = {
  pilot: {
    label: "Run a limited pilot",
    readout: "A small test keeps the commitment reversible. Set the success and stop criteria before testing, and assign someone who can pause the pilot.",
    next: "Agree on the pilot owner, success criteria, and stop conditions before testing.",
  },
  buy: {
    label: "Sign the annual contract",
    readout: "Signing now secures the tool but commits budget before the remaining risk is measured. Make any commitment conditional on concrete acceptance criteria and a way to exit.",
    next: "Ask procurement to make the contract contingent on acceptance criteria and an exit clause before signing.",
  },
  decline: {
    label: "Pass for now",
    readout: "Passing avoids a commitment while evidence is thin. Give the vendor a specific condition for reopening the decision so the team can revisit it when the evidence changes.",
    next: "Record why the team is passing and what evidence would justify reopening the decision.",
  },
} as const

export type EvidenceId = keyof typeof vendorEvidence
export type DecisionId = keyof typeof vendorDecisions
type VendorCase = { evidence: EvidenceId; decision?: DecisionId; memo?: string }

export function readVendorCase(): VendorCase | null {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null")
    if (!saved || !Object.hasOwn(vendorEvidence, saved.evidence)) return null
    const evidence = saved.evidence as EvidenceId
    if (!Object.hasOwn(vendorDecisions, saved.decision)) return { evidence }
    const decision = saved.decision as DecisionId
    return { evidence, decision, memo: typeof saved.memo === "string" ? saved.memo : buildVendorMemo(evidence, decision) }
  } catch {
    return null
  }
}

export function saveVendorCase(value: VendorCase | null) {
  try {
    if (value) localStorage.setItem(storageKey, JSON.stringify(value))
    else localStorage.removeItem(storageKey)
  } catch {}
}

export function buildVendorMemo(evidence: EvidenceId, decision: DecisionId) {
  const source = vendorEvidence[evidence]
  const choice = vendorDecisions[decision]
  return [
    "# Decision memo: Support AI vendor",
    "",
    "## Recommendation",
    choice.label + ".",
    "",
    "## Evidence",
    source.finding,
    "",
    "## Risk and open question",
    source.risk,
    "",
    "## Next step",
    choice.next + " " + source.gate,
    "Owner: [name]  |  Decision date: [date]",
  ].join("\n")
}
