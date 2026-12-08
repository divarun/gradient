import { AppShell } from "@/components/layout/AppShell"
import { SupportForm } from "@/components/SupportForm"
import { getSupportOrigin } from "@/lib/support-origin"

export default function BugReportPage({ searchParams }: { searchParams: { from?: string } }) {
  return <AppShell><SupportForm kind="bug-report" initialPage={getSupportOrigin(searchParams.from)} /></AppShell>
}
