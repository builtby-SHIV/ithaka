export function googleErrorMessage(
  code: string | undefined,
  feature: "calendar" | "gmail",
): string | undefined {
  if (!code) return undefined;
  const what =
    feature === "calendar" ? "see your calendar" : "send email from your Gmail";
  const messages: Record<string, string> = {
    config:
      "Google sign-in isn't set up on this server, so Ithaka can't connect to Google yet.",
    denied: "You didn't give Ithaka access, so nothing was connected.",
    missing_scope: `Google didn't give Ithaka permission to ${what}. Connect again and tick that box on Google's screen.`,
    no_refresh_token:
      "Google didn't give Ithaka a lasting connection. Try connecting again.",
    state: "The connection request expired. Try connecting again.",
    failed: "Google couldn't complete the connection. Try connecting again.",
  };
  return messages[code] ?? messages.failed;
}
