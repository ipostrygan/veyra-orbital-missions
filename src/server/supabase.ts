import "server-only"
import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { getSupabaseEnv } from "./env"

let client: SupabaseClient | undefined

/**
 * Server-only client with the secret key. It bypasses RLS, so it must never
 * reach the browser (`server-only` fails the build if it does). Rows come back
 * untyped and are parsed with Zod at the edge of each query.
 */
export function db(): SupabaseClient {
  if (client) return client
  const { SUPABASE_URL, SUPABASE_SECRET_KEY } = getSupabaseEnv()
  client = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  return client
}

type QueryResult = { data: unknown, error: { message: string, code?: string } | null }

/** Returns `data`, or throws with context so the route answers 500 and logs the cause. */
export function unwrap(result: QueryResult, context: string): unknown {
  if (result.error) {
    throw new Error(`${context}: ${result.error.message}`, { cause: result.error })
  }
  return result.data
}
