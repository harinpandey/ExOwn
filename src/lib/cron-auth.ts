/** Accept Vercel's Authorization header, plus the legacy internal header. */
export function isAuthorizedCron(headers: Headers, secret: string | undefined): boolean {
  if (!secret) return false;
  return headers.get("authorization") === `Bearer ${secret}` ||
    headers.get("x-cron-secret") === secret;
}
