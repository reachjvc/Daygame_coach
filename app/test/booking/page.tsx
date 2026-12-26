import { BookingDemo } from "./BookingDemo"

/** The booking screens with pretend answers, to look at and try: nothing is saved, no email goes out. */
export const metadata = { title: "Try booking" }

export default function BookingDemoPage() {
  return <BookingDemo now={new Date().toISOString()} />
}
