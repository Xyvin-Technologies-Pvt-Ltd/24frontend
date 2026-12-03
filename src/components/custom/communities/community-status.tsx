import { Leaf } from "lucide-react"
import { StatusPill } from "@/components/custom/shared"
import type { CommunityPostStatus, CommunityStatus } from "@/types/community"

export function CommunityStatusPill({ status, requestView = false }: { status: CommunityStatus; requestView?: boolean }) {
  switch (status) {
    case "active":
      return <StatusPill tone="green">{requestView ? "Approved" : "Active"}</StatusPill>
    case "pending":
      return <StatusPill tone="orange">Pending</StatusPill>
    case "rejected":
      return <StatusPill tone="red">Rejected</StatusPill>
    case "suspended":
      return <StatusPill tone="red">Suspended</StatusPill>
    default:
      return <StatusPill tone="gray">{status}</StatusPill>
  }
}

export function GreenPartnerPill() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F8ED] px-2 py-0.5 text-[11px] font-medium text-[#2AA65A]">
      <Leaf className="h-3 w-3" />
      Partner
    </span>
  )
}

export function PostStatusPill({ status }: { status: CommunityPostStatus }) {
  switch (status) {
    case "published":
      return <StatusPill tone="green">Published</StatusPill>
    case "rejected":
      return <StatusPill tone="red">Rejected</StatusPill>
    case "archived":
      return <StatusPill tone="gray">Archived</StatusPill>
    default:
      return <StatusPill tone="gray">{status}</StatusPill>
  }
}

export function MemberRolePill({ role }: { role: "admin" | "member" }) {
  return role === "admin" ? (
    <span className="rounded-full bg-[#F1E9FD] px-2.5 py-1 text-[11px] font-medium text-[#8B5CF6]">Admin</span>
  ) : (
    <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-medium text-gray-600">Member</span>
  )
}
