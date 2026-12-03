import { StatusPill } from "@/components/custom/shared"
import type { DriveDisplayStatus, DriveRequestStatus, GreenDrive } from "@/types/green-kerala"

export function DriveStatusPill({ status }: { status: DriveDisplayStatus }) {
  switch (status) {
    case "upcoming":
      return <StatusPill tone="blue">Upcoming</StatusPill>
    case "live":
      return (
        <StatusPill tone="red" dot>
          Live
        </StatusPill>
      )
    case "needs_results":
      return <StatusPill tone="orange">Needs results</StatusPill>
    case "completed":
      return <StatusPill tone="green">Completed</StatusPill>
    case "cancelled":
      return <StatusPill tone="gray">Cancelled</StatusPill>
    case "pending":
      return <StatusPill tone="orange">Pending</StatusPill>
    case "rejected":
      return <StatusPill tone="red">Rejected</StatusPill>
    default:
      return <StatusPill tone="gray">{status}</StatusPill>
  }
}

export function RequestStatusPill({ status }: { status: DriveRequestStatus }) {
  if (status === "approved") return <StatusPill tone="green">Approved</StatusPill>
  if (status === "rejected") return <StatusPill tone="red">Rejected</StatusPill>
  return <StatusPill tone="orange">Pending</StatusPill>
}

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

const formatTime = (date: Date) =>
  date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }).replace(" ", " ").toUpperCase()

//* "Today · 7 – 10 AM", "Sun, 18 Jan", "18 Jan 2027, 7:00 AM"
export const formatDriveDay = (startAt: string, endAt?: string) => {
  const start = new Date(startAt)
  const now = new Date()
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  const range = endAt ? ` · ${formatTime(start)} – ${formatTime(new Date(endAt))}` : ""
  if (sameDay(start, now)) return `Today${range}`
  if (sameDay(start, tomorrow)) return `Tomorrow${range}`
  return start.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })
}

export const formatDriveDateTime = (startAt: string) => {
  const start = new Date(startAt)
  return `${start.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}, ${formatTime(start)}`
}

export const formatDriveSchedule = (startAt: string, endAt: string) => {
  const start = new Date(startAt)
  const end = new Date(endAt)
  return `${start.toLocaleDateString("en-IN", { month: "long", day: "numeric" })} • ${formatTime(start)}–${formatTime(end)}`
}

export const organiserName = (drive: GreenDrive) => drive.community?.name || "24 Connect"

export const driveLocation = (drive: GreenDrive) =>
  [drive.spot?.name, drive.spot?.district?.name].filter(Boolean).join(", ")

export const volunteersLabel = (drive: GreenDrive) => {
  if (drive.display_status === "upcoming") {
    return drive.volunteer_limit
      ? `${drive.registered_count} / ${drive.volunteer_limit}`
      : `${drive.registered_count} registered`
  }
  if (drive.display_status === "live") return `${drive.checked_in_count} / ${drive.registered_count} checked in`
  return `${drive.checked_in_count} / ${drive.registered_count}`
}
