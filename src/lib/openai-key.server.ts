// Server-only. Always load scoped API key from environment (never hardcode provider secrets).
export const OPENAI_KEY = (process.env.OPENAI_API_KEY || "").trim();
