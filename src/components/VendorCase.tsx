"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { ArrowRight, ChevronLeft, Clipboard, Download, FileText } from "lucide-react"
import {
  buildVendorMemo, readVendorCase, saveVendorCase, vendorDecisions, vendorEvidence,
  type DecisionId, type EvidenceId,
} from "@/lib/vendor-case"

export function VendorCase({ onWriteResponse, hasWrittenDraft }: { onWriteResponse: () => void; hasWrittenDraft: boolean }) {
  const [state, setState] = useState<ReturnType<typeof readVendorCase>>(null)
  const [ready, setReady] = useState(false)
  const [copyStatus, setCopyStatus] = useState("")
  const [confirmReset, setConfirmReset] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const memoField = useRef<HTMLTextAreaElement>(null)
  const focusOnChange = useRef(false)
  const stage = state?.decision ? 3 : state ? 2 : 1

  useEffect(() => {
    setState(readVendorCase())
    setReady(true)
  }, [])

  useEffect(() => {
    if (!focusOnChange.current) return
    heading.current?.focus()
    focusOnChange.current = false
  }, [stage])

  function update(value: typeof state, focus = true) {
    focusOnChange.current = focus
    setState(value)
    saveVendorCase(value)
    setCopyStatus("")
    setConfirmReset(false)
  }

  async function copyMemo() {
    if (!state?.memo) return
    try {
      await navigator.clipboard.writeText(state.memo)
      setCopyStatus("Memo copied.")
    } catch {
      memoField.current?.focus()
      memoField.current?.select()
      setCopyStatus("Memo selected. Use your device’s copy command or download it.")
    }
  }

  function downloadMemo() {
    if (!state?.memo) return
    const url = URL.createObjectURL(new Blob([state.memo], { type: "text/markdown;charset=utf-8" }))
    const link = document.createElement("a")
    link.href = url
    link.download = "vendor-decision-memo.md"
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const source = state ? vendorEvidence[state.evidence] : null
  const choice = state?.decision ? vendorDecisions[state.decision] : null

  return (
    <div className="vendor-case">
      <Link href="/practice?type=scenarios" className="ascent-text-link"><ChevronLeft size={16} aria-hidden="true" /> Practice</Link>
      <header className="ascent-section-head">
        <p className="ascent-eyebrow"><span /> Interactive scenario · About 5 min</p>
        <h1>The AI vendor pitch</h1>
        <p>Your support team gets 8,000 tickets a month. A vendor claims its AI can resolve 60% and wants a 12-month contract. Leadership needs your recommendation by Friday.</p>
      </header>

      <div className="vendor-steps" aria-label="Scenario progress">
        {["Gather evidence", "Make the call", "Decision memo"].map((label, index) => (
          <span key={label} aria-current={stage === index + 1 ? "step" : undefined}>{index + 1}. {label}</span>
        ))}
      </div>

      {!ready ? <p role="status">Loading scenario…</p> : (
        <section className="vendor-panel" aria-labelledby="vendor-stage-heading">
          {stage === 1 ? (
            <>
              <h2 id="vendor-stage-heading" tabIndex={-1} ref={heading}>You have time to check one thing. What do you ask for?</h2>
              <div className="vendor-options">
                {(Object.entries(vendorEvidence) as [EvidenceId, typeof vendorEvidence[EvidenceId]][]).map(([id, option]) => (
                  <button key={id} type="button" onClick={() => update({ evidence: id })}>
                    <span><strong>{option.label}</strong><small>{option.detail}</small></span><ArrowRight size={17} aria-hidden="true" />
                  </button>
                ))}
              </div>
            </>
          ) : source && !choice && state ? (
            <>
              <h2 id="vendor-stage-heading" tabIndex={-1} ref={heading}>{source.title}</h2>
              <p className="vendor-finding">{source.finding}</p>
              <h3>What do you recommend?</h3>
              <div className="vendor-options">
                {(Object.entries(vendorDecisions) as [DecisionId, typeof vendorDecisions[DecisionId]][]).map(([id, option]) => (
                  <button key={id} type="button" onClick={() => update({ evidence: state.evidence, decision: id, memo: buildVendorMemo(state.evidence, id) })}>
                    <strong>{option.label}</strong><ArrowRight size={17} aria-hidden="true" />
                  </button>
                ))}
              </div>
              <button type="button" className="vendor-link" onClick={() => update(null)}>Choose different evidence</button>
            </>
          ) : source && choice && state && (
            <>
              <h2 id="vendor-stage-heading" tabIndex={-1} ref={heading}>Your call: {choice.label}</h2>
              <p>{choice.readout}</p>
              <div className="vendor-finding"><strong>What to check next</strong><p>{source.gate}</p></div>
              <label htmlFor="vendor-memo" className="vendor-memo-label"><FileText size={18} aria-hidden="true" /> Your editable decision memo</label>
              <p className="vendor-memo-help">Adapt it for a real decision. Your edits are kept on this device when browser storage is available.</p>
              <textarea id="vendor-memo" ref={memoField} rows={13} maxLength={8000} value={state.memo ?? ""} onChange={event => update({ ...state, memo: event.target.value }, false)} />
              <div className="vendor-actions">
                <button type="button" className="ascent-button" disabled={!state.memo?.trim()} onClick={copyMemo}><Clipboard size={16} aria-hidden="true" /> Copy memo</button>
                <button type="button" className="ascent-text-link" disabled={!state.memo?.trim()} onClick={downloadMemo}><Download size={16} aria-hidden="true" /> Download Markdown</button>
              </div>
              <p role="status" className="vendor-status">{copyStatus}</p>
              <div className="vendor-result-links">
                <Link href="/learn/evaluating-ai-vendor-pitches" className="ascent-text-link">Read the vendor evaluation guide <ArrowRight size={15} aria-hidden="true" /></Link>
                {confirmReset ? (
                  <div className="vendor-reset"><p>Starting over replaces this memo. Copy or download it first.</p><button className="vendor-link" type="button" onClick={() => update(null)}>Start a new attempt</button><button className="vendor-link" type="button" onClick={() => setConfirmReset(false)}>Keep this memo</button></div>
                ) : <button type="button" className="vendor-link" onClick={() => setConfirmReset(true)}>Try another branch</button>}
              </div>
            </>
          )}
        </section>
      )}

      <div className="vendor-alternate">
        <button type="button" className="vendor-link" onClick={onWriteResponse}>{hasWrittenDraft ? "Resume written response" : "Open the written version"}</button>
        <span>Submit written practice to track progress with your account.</span>
      </div>
    </div>
  )
}
