import type { Metadata } from "next"
import { createServerSupabaseClient } from "@/src/db/server"
import { HomePage } from "@/src/home"

/** The title stays the site's name (app/layout.tsx); search results read this line. */
export const metadata: Metadata = {
  description: "Free tools for quitting nicotine, alcohol, weed, porn, gaming and more.",
}

export default async function Page() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  return <HomePage isLoggedIn={!!user} />
}
