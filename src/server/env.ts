import "server-only"
import { z } from "zod"

/** Thrown when the server is missing configuration. The API answers 503. */
export class ConfigError extends Error {
  override name = "ConfigError"
}

const supabaseEnvSchema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_SECRET_KEY: z.string().min(20),
})
export type SupabaseEnv = z.infer<typeof supabaseEnvSchema>

let supabaseEnv: SupabaseEnv | undefined

/** Read lazily so `next build` works without secrets; the first request validates them. */
export function getSupabaseEnv(): SupabaseEnv {
  if (supabaseEnv) return supabaseEnv
  const parsed = supabaseEnvSchema.safeParse(process.env)
  if (!parsed.success) {
    const missing = parsed.error.issues.map((issue) => issue.path.join(".")).join(", ")
    throw new ConfigError(`Invalid or missing environment variables: ${missing}`)
  }
  supabaseEnv = parsed.data
  return supabaseEnv
}
