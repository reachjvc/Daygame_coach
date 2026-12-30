import { EarlierPlansOnTheCopy } from "@/src/goals/components/next-plan/OnTheCopy"

export const metadata = { title: "Earlier plans" }

export default async function EarlierPlansCopyPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams
  return <EarlierPlansOnTheCopy id={id ?? null} />
}
