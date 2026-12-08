export const appConfig = {
  // Set NEXT_PUBLIC_BETA=false to remove the beta label from the footer.
  beta: process.env.NEXT_PUBLIC_BETA !== "false",

  name: "Ascent",
  version: "1.0",
  bugReportUrl: "/bug-report",
  feedbackUrl: "/feedback",
}
