import { createServerSupabaseClient } from "./supabase"
import type { ProfileRow, ProfileUpdate } from "./types"
import { isBetaTester } from "./betaRepo"

/**
 * Repository for profiles table (user data).
 * All user profile operations go through here.
 */

/**
 * Get a user's profile by their user ID.
 * Returns null if profile doesn't exist.
 */
export async function getProfile(userId: string): Promise<ProfileRow | null> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single()

  if (error) {
    if (error.code === "PGRST116") {
      // No rows returned - profile doesn't exist
      return null
    }
    throw new Error(`Failed to get profile: ${error.message}`)
  }

  return data as ProfileRow
}

/**
 * Update a user's profile.
 */
export async function updateProfile(
  userId: string,
  updates: ProfileUpdate
): Promise<ProfileRow> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from("profiles")
    .update(updates)
    .eq("id", userId)
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to update profile: ${error.message}`)
  }

  return data as ProfileRow
}

/**
 * Check if a user has purchased (is premium).
 */
export async function hasPurchased(userId: string): Promise<boolean> {
  const profile = await getProfile(userId)
  return profile?.has_purchased ?? false
}

/**
 * Check if a user has access to the standard feature set:
 * purchased (premium) OR accepted beta tester.
 * Premium-only surfaces should keep using hasPurchased().
 */
export async function hasAccess(userId: string): Promise<boolean> {
  if (await hasPurchased(userId)) return true
  return isBetaTester(userId)
}

/**
 * Get the currently authenticated user's profile.
 * Returns null if not authenticated or profile doesn't exist.
 */
export async function getCurrentUserProfile(): Promise<ProfileRow | null> {
  const supabase = await createServerSupabaseClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return null
  }

  return getProfile(user.id)
}
