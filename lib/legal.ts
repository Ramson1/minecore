/** Current legal document versions. Keep in sync with supabase/seed.db. */
export const TERMS_VERSION = "1.0";
export const LEGAL_EFFECTIVE_DATE = "22 December 2026";

export const LEGAL_DOCUMENTS = [
  { slug: "terms", version: TERMS_VERSION, title: "Terms and Conditions" },
  { slug: "privacy", version: TERMS_VERSION, title: "Privacy Policy" },
  { slug: "mining-risk-disclosure", version: TERMS_VERSION, title: "Mining Risk Disclosure" },
] as const;
