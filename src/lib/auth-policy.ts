type EmailIdentity = { email?: string | null; emailVerified?: boolean };

export function verifiedEmail(identity: EmailIdentity): string | null {
  return identity.emailVerified === true && typeof identity.email === "string"
    ? identity.email.trim().toLowerCase() || null
    : null;
}

export function isVerifiedConfiguredAdmin(identity: EmailIdentity, allowlist?: string): boolean {
  const email = verifiedEmail(identity);
  return Boolean(email && (allowlist || "").split(",").map(item => item.trim().toLowerCase()).filter(Boolean).includes(email));
}
