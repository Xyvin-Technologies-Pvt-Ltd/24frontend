import { Globe, Leaf, Lock } from "lucide-react"
import { StatusPill } from "@/components/custom/shared"
import type {
  CommunityJoinRule,
  CommunityMemberRole,
  CommunityPostStatus,
  CommunityStatus,
  ReportStatus,
  ReportTargetType,
} from "@/types/community"

export function CommunityStatusPill({ status, requestView = false }: { status: CommunityStatus; requestView?: boolean }) {
  //* on the Registration requests tab every community that passed review reads "Approved"
  if (requestView && ["active", "hidden", "suspended"].includes(status)) {
    return <StatusPill tone="green">Approved</StatusPill>
  }
  switch (status) {
    case "active":
      return <StatusPill tone="green">{requestView ? "Approved" : "Active"}</StatusPill>
    case "hidden":
      return requestView ? <StatusPill tone="green">Approved</StatusPill> : <StatusPill tone="gray">Hidden</StatusPill>
    case "pending":
      return <StatusPill tone="orange">Pending</StatusPill>
    case "changes_requested":
      return <StatusPill tone="blue">Need Change</StatusPill>
    case "rejected":
      return <StatusPill tone="red">Rejected</StatusPill>
    case "suspended":
      return <StatusPill tone="red">Suspended</StatusPill>
    default:
      return <StatusPill tone="gray">{status}</StatusPill>
  }
}

export function CommunityTypeBadge({ rule, compact = false }: { rule?: CommunityJoinRule; compact?: boolean }) {
  const isPublic = (rule || "anyone") === "anyone"
  const Icon = isPublic ? Globe : Lock
  if (compact) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-[#E6F1FD] px-1.5 py-0.5 text-[10px] font-medium text-[#2F6FD6]">
        <Icon className="h-3 w-3" />
        {isPublic ? "Public" : "Private"}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-[#303030]">
      <Icon className="h-3.5 w-3.5 text-[#9C9C9C]" />
      {isPublic ? "Public" : "Private"}
    </span>
  )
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

export function MemberRolePill({ role, isCreator = false }: { role: CommunityMemberRole; isCreator?: boolean }) {
  if (isCreator) {
    return <span className="rounded-full bg-[#F1E9FD] px-2.5 py-1 text-[11px] font-medium text-[#8B5CF6]">Creator · Admin</span>
  }
  if (role === "admin") {
    return <span className="rounded-full bg-[#F1E9FD] px-2.5 py-1 text-[11px] font-medium text-[#8B5CF6]">Admin</span>
  }
  if (role === "co_admin") {
    return <span className="rounded-full bg-[#E6F1FD] px-2.5 py-1 text-[11px] font-medium text-[#2F6FD6]">Co-admin</span>
  }
  return <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-medium text-gray-600">Member</span>
}

export function ReportTypeChip({ type }: { type: ReportTargetType }) {
  const styles: Record<ReportTargetType, string> = {
    post: "bg-gray-100 text-gray-700",
    community: "bg-[#E6F1FD] text-[#2F6FD6]",
    comment: "bg-gray-100 text-gray-700",
  }
  return (
    <span className={`rounded-md px-2 py-0.5 text-[11px] font-medium capitalize ${styles[type]}`}>{type}</span>
  )
}

export function ReportStatusPill({ status }: { status: ReportStatus }) {
  switch (status) {
    case "open":
      return <StatusPill tone="orange">Open</StatusPill>
    case "kept":
      return <StatusPill tone="gray">Kept</StatusPill>
    case "removed":
      return <StatusPill tone="red">Removed</StatusPill>
    default:
      return <StatusPill tone="blue">Actioned</StatusPill>
  }
}
