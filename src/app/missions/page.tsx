import { redirect } from "next/navigation"

export default function MissionsPage() {
  redirect("/practice?type=missions")
}
