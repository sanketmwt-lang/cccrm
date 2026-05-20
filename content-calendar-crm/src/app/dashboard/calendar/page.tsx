import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Calendar" };

// The calendar view now lives inside /dashboard/content
// Redirect seamlessly so bookmarks still work
export default function CalendarPage() {
  redirect("/dashboard/content");
}
