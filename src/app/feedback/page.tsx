import { AppShell } from "@/components/layout/AppShell"
import { SupportForm } from "@/components/SupportForm"
import { getSupportOrigin } from "@/lib/support-origin"

export default function FeedbackPage({ searchParams }: { searchParams: { from?: string } }) {
  return <AppShell><SupportForm kind="feedback" initialPage={getSupportOrigin(searchParams.from)} /></AppShell>
}
