import { useDeferredValue, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  Archive,
  BadgeCheck,
  CalendarCheck,
  Check,
  Globe2,
  Download,
  Eye,
  FileText,
  Heart,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  MoreVertical,
  Phone,
  ShieldCheck,
  ShieldOff,
  Tag,
  Trash2,
  User,
  UserMinus,
  Users,
  X,
} from "lucide-react"
import { DropdownMenu, DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { ConfirmationModal } from "@/components/custom/confirmation-modal"
import {
  DetailItem,
  EmptyRow,
  InfoLine,
  InitialsBadge,
  TablePagination,
  TableToolbar,
  formatMonthYear,
  formatSubmitted,
  getErrorMessage,
  tdClass,
  thClass,
} from "@/components/custom/shared"
import { DriveStatusPill, driveLocation, formatDriveDateTime } from "@/components/custom/greenKerala/drive-status"
import { MemberRolePill, PostStatusPill } from "./community-status"
import { ViewPostModal } from "./moderation-modals"
import {
  useCommunityDrives,
  useCommunityMembers,
  useCommunityPosts,
  useReviewJoinRequest,
  useUpdateCommunity,
  useUpdateCommunityMember,
  useUpdateCommunityPost,
} from "@/hooks/useCommunities"
import { greenKeralaService } from "@/services/greenKeralaService"
import { uploadService } from "@/services/uploadService"
import { COMMUNITY_JOIN_RULES, type Community, type CommunityMember, type CommunityMemberRole, type CommunityPost } from "@/types/community"

interface ToastFns {
  success: (title: string, message?: string) => void
  showError: (title: string, message?: string) => void
}

// -----------------------------------------------------------------------------
// Overview
// -----------------------------------------------------------------------------

const formatBytes = (bytes = 0) =>
  bytes > 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : bytes ? `${Math.max(1, Math.round(bytes / 1024))} KB` : ""

export function CommunityOverviewTab({ community, success, showError }: { community: Community } & ToastFns) {
  const joinRule = COMMUNITY_JOIN_RULES.find((r) => r.value === community.who_can_join)?.label.toLowerCase()
  const updateMutation = useUpdateCommunity()
  const [isUploading, setIsUploading] = useState(false)
  const certInput = useRef<HTMLInputElement>(null)
  const certificate = community.registration_certificate
  const people = [...(community.admins || []), ...(community.co_admins || [])]

  const replaceCertificate = async (file?: File) => {
    if (!file) return
    setIsUploading(true)
    try {
      const result = await uploadService.uploadFile(file, "communities")
      await updateMutation.mutateAsync({
        id: community._id,
        data: { registration_certificate: { name: file.name, url: result.data.url, size: file.size } },
      })
      success("Certificate updated")
    } catch (err) {
      showError("Upload failed", getErrorMessage(err, "Unable to replace the certificate."))
    } finally {
      setIsUploading(false)
      if (certInput.current) certInput.current.value = ""
    }
  }

  return (
    <div>
      <div className="mb-5 rounded-xl border border-[#F1F1F1] px-4 py-3">
        <p className="mb-1 text-[11px] text-[#9C9C9C]">About</p>
        <p className="whitespace-pre-line break-words text-xs text-[#303030]">{community.about || "—"}</p>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-3">
        <DetailItem icon={<Tag className="h-3.5 w-3.5" />} label="Category" value={community.category} />
        <DetailItem
          icon={<MapPin className="h-3.5 w-3.5" />}
          label="District / Region"
          value={[community.local_body, community.district?.name || community.region].filter(Boolean).join(", ")}
        />
        <DetailItem icon={<Globe2 className="h-3.5 w-3.5" />} label="Country" value={community.country} />
        <DetailItem
          icon={<Users className="h-3.5 w-3.5" />}
          label="Members"
          value={`${community.member_count} members${joinRule ? ` · ${joinRule}` : ""}`}
        />
        <DetailItem
          icon={<Eye className="h-3.5 w-3.5" />}
          label="Who can see posts?"
          value={
            community.who_can_join === "anyone"
              ? "Public · anyone on MMC can see posts and join"
              : "Private · only members see posts, others send a request"
          }
        />
        <DetailItem icon={<Phone className="h-3.5 w-3.5" />} label="Phone" value={community.phone} />
        <DetailItem icon={<Mail className="h-3.5 w-3.5" />} label="Email" value={community.email} />
        <DetailItem icon={<MapPin className="h-3.5 w-3.5" />} label="Address" value={community.address} />
        <DetailItem
          icon={<CalendarCheck className="h-3.5 w-3.5" />}
          label="Approved"
          value={
            community.approved_at
              ? new Date(community.approved_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
              : ""
          }
        />
      </div>

      {community.rules && (
        <div className="mb-6">
          <p className="mb-1 text-xs font-medium text-[#161616]">Community rules</p>
          <p className="whitespace-pre-line break-words text-xs text-[#303030]">{community.rules}</p>
        </div>
      )}

      <p className="mb-2 text-xs font-medium text-[#161616]">Admins</p>
      {people.length ? (
        <div className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {people.map((admin) => (
            <div key={admin._id} className="flex items-center gap-3 rounded-xl border border-[#F1F1F1] px-3 py-2.5">
              <InitialsBadge name={admin.name} image={admin.image} rounded="circle" soft />
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-[#161616]">{admin.name}</p>
                <p className="text-[11px] text-[#9C9C9C]">
                  {admin.is_creator ? "Creator · Admin" : admin.role === "co_admin" ? "Co-admin" : "Admin"}
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="mb-6 text-xs text-[#9C9C9C]">No admins assigned yet.</p>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div>
          <p className="mb-2 text-xs font-medium text-[#161616]">Registration Certificate</p>
          {certificate?.url ? (
            <div className="flex items-center gap-3 rounded-xl border border-[#F1F1F1] px-3 py-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-500">
                <FileText className="h-4 w-4 text-white" />
              </div>
              <a href={certificate.url} target="_blank" rel="noreferrer" className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-[#161616] hover:underline">{certificate.name || "Registration certificate"}</p>
                {certificate.size ? <p className="text-[11px] text-[#9C9C9C]">{formatBytes(certificate.size)}</p> : null}
              </a>
              <button
                onClick={() => certInput.current?.click()}
                disabled={isUploading}
                className="flex items-center gap-1 text-xs text-[#3B82C4] hover:underline"
              >
                {isUploading && <Loader2 className="h-3 w-3 animate-spin" />}
                Replace
              </button>
            </div>
          ) : (
            <button
              onClick={() => certInput.current?.click()}
              disabled={isUploading}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#D0D7E5] px-3 py-4 text-xs text-[#8FA3C7]"
            >
              {isUploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileText className="h-3.5 w-3.5" />}
              Upload certificate (PDF or photo)
            </button>
          )}
          <input ref={certInput} type="file" accept="application/pdf,image/png,image/jpeg" className="hidden" onChange={(e) => replaceCertificate(e.target.files?.[0])} />
        </div>
        <div>
          <p className="mb-2 text-xs font-medium text-[#161616]">Registration Number</p>
          <p className="text-xs text-[#303030]">{community.registration_number || "—"}</p>
        </div>
      </div>
    </div>
  )
}

// -----------------------------------------------------------------------------
// Members
// -----------------------------------------------------------------------------

export function CommunityMembersTab({ communityId, success, showError }: { communityId: string } & ToastFns) {
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [viewing, setViewing] = useState<CommunityMember | null>(null)
  const [removing, setRemoving] = useState<CommunityMember | null>(null)
  const deferredSearch = useDeferredValue(search)

  const { data, isLoading } = useCommunityMembers(communityId, {
    page_no: page,
    limit: rowsPerPage,
    ...(deferredSearch.trim() ? { search: deferredSearch.trim() } : {}),
  })
  const memberMutation = useUpdateCommunityMember()
  const members = data?.data || []

  const setRole = async (member: CommunityMember, role: CommunityMemberRole) => {
    const label = { admin: "an admin", co_admin: "a co-admin", member: "a member" }[role]
    try {
      await memberMutation.mutateAsync({ id: communityId, memberId: member._id, payload: { role } })
      success("Role updated", `${member.user.name} is now ${label}.`)
    } catch (err) {
      showError("Action failed", getErrorMessage(err, "Unable to update member."))
    }
  }

  const removeMember = async () => {
    if (!removing) return
    try {
      await memberMutation.mutateAsync({ id: communityId, memberId: removing._id, payload: { status: "removed" } })
      success("Member removed", `${removing.user.name} was removed from the community.`)
      setRemoving(null)
    } catch (err) {
      showError("Action failed", getErrorMessage(err, "Unable to remove member."))
    }
  }

  return (
    <div className="-mx-6">
      <TableToolbar search={search} onSearchChange={(v) => { setSearch(v); setPage(1) }} placeholder="Search members" />
      <div className="overflow-x-auto px-2 pt-2">
        <table className="w-full min-w-[720px]">
          <thead>
            <tr className="border-b border-[#F1F1F1]">
              <th className={thClass}>Member</th>
              <th className={thClass}>Role</th>
              <th className={thClass}>Joined</th>
              <th className={thClass}>Drives attended</th>
              <th className={`${thClass} text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <EmptyRow colSpan={5}>Loading members...</EmptyRow>
            ) : members.length === 0 ? (
              <EmptyRow colSpan={5}>No members found.</EmptyRow>
            ) : (
              members.map((member) => (
                <tr key={member._id} className="border-b border-[#F5F5F5] last:border-0">
                  <td className={tdClass}>
                    <div className="flex items-center gap-3">
                      <InitialsBadge name={member.user.name} image={member.user.image} size="sm" rounded="circle" soft />
                      <span className="font-medium text-[#161616] inline-flex items-center gap-1">
                        {member.user.name}
                        {member.user.is_verified && (
                          <BadgeCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        )}
                      </span>
                    </div>
                  </td>
                  <td className={tdClass}><MemberRolePill role={member.role} isCreator={member.is_creator} /></td>
                  <td className={tdClass}>{formatMonthYear(member.joined_at)}</td>
                  <td className={tdClass}>{member.drives_attended}</td>
                  <td className={`${tdClass} text-right`}>
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => setViewing(member)} className="rounded-full p-1.5 text-[#737373] hover:bg-gray-100" title="View profile">
                        <Eye className="h-4 w-4" />
                      </button>
                      <DropdownMenu trigger={<span className="flex rounded-full p-1.5 text-[#737373] hover:bg-gray-100"><MoreVertical className="h-4 w-4" /></span>}>
                        <DropdownMenuItem className="text-xs" onClick={() => setViewing(member)}>
                          <User className="h-3.5 w-3.5" /> View profile
                        </DropdownMenuItem>
                        {!member.is_creator && (
                          <>
                            {member.role === "co_admin" ? (
                              <DropdownMenuItem className="text-xs" onClick={() => setRole(member, "member")}>
                                <ShieldOff className="h-3.5 w-3.5" /> Remove co-admin
                              </DropdownMenuItem>
                            ) : (
                              member.role !== "admin" && (
                                <DropdownMenuItem className="text-xs" onClick={() => setRole(member, "co_admin")}>
                                  <ShieldCheck className="h-3.5 w-3.5" /> Make co-admin
                                </DropdownMenuItem>
                              )
                            )}
                            {member.role === "admin" ? (
                              <DropdownMenuItem className="text-xs" onClick={() => setRole(member, "member")}>
                                <ShieldOff className="h-3.5 w-3.5" /> Remove admin
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem className="text-xs" onClick={() => setRole(member, "admin")}>
                                <ShieldCheck className="h-3.5 w-3.5" /> Make admin
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem className="text-xs text-red-600" onClick={() => setRemoving(member)}>
                              <UserMinus className="h-3.5 w-3.5" /> Remove from community
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenu>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <TablePagination page={page} rowsPerPage={rowsPerPage} totalCount={data?.total_count || 0} onPageChange={setPage} onRowsPerPageChange={setRowsPerPage} />

      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setViewing(null)}>
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center gap-3">
              <InitialsBadge name={viewing.user.name} image={viewing.user.image} size="lg" rounded="circle" soft />
              <div>
                <p className="text-sm font-semibold text-[#161616] inline-flex items-center gap-1">
                  {viewing.user.name}
                  {viewing.user.is_verified && (
                    <BadgeCheck className="w-4 h-4 text-blue-600 shrink-0" />
                  )}
                </p>
                <MemberRolePill role={viewing.role} isCreator={viewing.is_creator} />
              </div>
            </div>
            <div className="space-y-2">
              <InfoLine icon={<Phone className="h-3.5 w-3.5" />}>{viewing.user.phone || "—"}</InfoLine>
              <InfoLine icon={<Mail className="h-3.5 w-3.5" />}>{viewing.user.email || "—"}</InfoLine>
              <InfoLine icon={<Users className="h-3.5 w-3.5" />}>
                Joined {formatMonthYear(viewing.joined_at)} · {viewing.drives_attended} drives attended
              </InfoLine>
            </div>
          </div>
        </div>
      )}

      <ConfirmationModal
        isOpen={Boolean(removing)}
        onClose={() => setRemoving(null)}
        onConfirm={removeMember}
        title="Remove from community"
        message={`Remove ${removing?.user.name} from this community?`}
        confirmText={memberMutation.isPending ? "Removing..." : "Remove"}
        disabled={memberMutation.isPending}
      />
    </div>
  )
}

// -----------------------------------------------------------------------------
// Join requests (private communities)
// -----------------------------------------------------------------------------

export function CommunityJoinRequestsTab({ communityId, success, showError }: { communityId: string } & ToastFns) {
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [rejecting, setRejecting] = useState<CommunityMember | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const deferredSearch = useDeferredValue(search)

  const { data, isLoading } = useCommunityMembers(communityId, {
    status: "pending",
    page_no: page,
    limit: rowsPerPage,
    ...(deferredSearch.trim() ? { search: deferredSearch.trim() } : {}),
  })
  const reviewMutation = useReviewJoinRequest()
  const requests = data?.data || []

  const review = async (request: CommunityMember, action: "approve" | "reject") => {
    setBusyId(request._id)
    try {
      await reviewMutation.mutateAsync({ id: communityId, memberId: request._id, action })
      if (action === "approve") success("Request approved", `${request.user.name} is now a member.`)
      else success("Request rejected", `${request.user.name}'s join request was rejected.`)
      setRejecting(null)
    } catch (err) {
      showError("Action failed", getErrorMessage(err, "Unable to update the join request."))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="-mx-6">
      <TableToolbar search={search} onSearchChange={(v) => { setSearch(v); setPage(1) }} placeholder="Search requests" />
      <p className="px-6 pt-1 text-xs text-[#737373]">
        This is a private community. People who tap Join in the app wait here until they are approved, here or by the community's admins in the app.
      </p>
      <div className="overflow-x-auto px-2 pt-2">
        <table className="w-full min-w-[640px]">
          <thead>
            <tr className="border-b border-[#F1F1F1]">
              <th className={thClass}>Person</th>
              <th className={thClass}>Phone</th>
              <th className={thClass}>Requested</th>
              <th className={`${thClass} text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <EmptyRow colSpan={4}>Loading join requests...</EmptyRow>
            ) : requests.length === 0 ? (
              <EmptyRow colSpan={4}>No join requests waiting.</EmptyRow>
            ) : (
              requests.map((request) => (
                <tr key={request._id} className="border-b border-[#F5F5F5] last:border-0">
                  <td className={tdClass}>
                    <div className="flex items-center gap-3">
                      <InitialsBadge name={request.user.name} image={request.user.image} size="sm" rounded="circle" soft />
                      <span className="font-medium text-[#161616] inline-flex items-center gap-1">
                        {request.user.name}
                        {request.user.is_verified && (
                          <BadgeCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        )}
                      </span>
                    </div>
                  </td>
                  <td className={tdClass}>{request.user.phone || "—"}</td>
                  <td className={tdClass}>{formatSubmitted(request.requested_at)}</td>
                  <td className={`${tdClass} text-right`}>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => setRejecting(request)}
                        disabled={busyId === request._id}
                        className="inline-flex items-center gap-1 rounded-full border border-[#E5E5E5] px-3 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                      >
                        <X className="h-3.5 w-3.5" /> Reject
                      </button>
                      <button
                        onClick={() => review(request, "approve")}
                        disabled={busyId === request._id}
                        className="inline-flex items-center gap-1 rounded-full bg-[#161616] px-3 py-1 text-xs font-medium text-white hover:bg-black disabled:opacity-50"
                      >
                        {busyId === request._id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                        Approve
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <TablePagination page={page} rowsPerPage={rowsPerPage} totalCount={data?.total_count || 0} onPageChange={setPage} onRowsPerPageChange={setRowsPerPage} />

      <ConfirmationModal
        isOpen={Boolean(rejecting)}
        onClose={() => setRejecting(null)}
        onConfirm={() => rejecting && review(rejecting, "reject")}
        title="Reject join request"
        message={rejecting ? `${rejecting.user.name} won't be added to this community. They can send a new request later.` : ""}
        confirmText={reviewMutation.isPending ? "Rejecting..." : "Reject"}
        disabled={reviewMutation.isPending}
      />
    </div>
  )
}

// -----------------------------------------------------------------------------
// Posts
// -----------------------------------------------------------------------------

export function CommunityPostsTab({ communityId, success, showError }: { communityId: string } & ToastFns) {
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [viewing, setViewing] = useState<CommunityPost | null>(null)
  const [removing, setRemoving] = useState<CommunityPost | null>(null)
  const deferredSearch = useDeferredValue(search)

  const { data, isLoading } = useCommunityPosts(communityId, {
    page_no: page,
    limit: rowsPerPage,
    ...(deferredSearch.trim() ? { search: deferredSearch.trim() } : {}),
  })
  const postMutation = useUpdateCommunityPost()
  const posts = data?.data || []

  const updatePost = async (post: CommunityPost, status: "archived" | "removed" | "published") => {
    try {
      await postMutation.mutateAsync({ id: communityId, postId: post._id, status })
      success(status === "removed" ? "Post removed" : status === "archived" ? "Post archived" : "Post restored")
      setRemoving(null)
    } catch (err) {
      showError("Action failed", getErrorMessage(err, "Unable to update post."))
    }
  }

  return (
    <div className="-mx-6">
      <TableToolbar search={search} onSearchChange={(v) => { setSearch(v); setPage(1) }} placeholder="Search posts" />
      <div className="overflow-x-auto px-2 pt-2">
        <table className="w-full min-w-[820px]">
          <thead>
            <tr className="border-b border-[#F1F1F1]">
              <th className={thClass}>Posted by</th>
              <th className={thClass}>Caption</th>
              <th className={thClass}>Media</th>
              <th className={thClass}>Tag</th>
              <th className={thClass}>Likes · Comments</th>
              <th className={thClass}>Status</th>
              <th className={`${thClass} text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <EmptyRow colSpan={7}>Loading posts...</EmptyRow>
            ) : posts.length === 0 ? (
              <EmptyRow colSpan={7}>No posts yet.</EmptyRow>
            ) : (
              posts.map((post) => (
                <tr key={post._id} className="border-b border-[#F5F5F5] last:border-0">
                  <td className={tdClass}>
                    <div className="flex items-center gap-3">
                      <InitialsBadge name={post.author?.name || "?"} image={post.author?.image} size="sm" rounded="circle" soft />
                      <span className="font-medium text-[#161616] inline-flex items-center gap-1">
                        {post.author?.name || "—"}
                        {post.author?.is_verified && (
                          <BadgeCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        )}
                      </span>
                    </div>
                  </td>
                  <td className={`${tdClass} max-w-[260px] truncate`}>{post.caption || "—"}</td>
                  <td className={tdClass}>
                    {post.media?.length ? (
                      <img src={post.media[0]} alt="" className="h-8 w-8 rounded-md object-cover" />
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className={tdClass}>
                    {post.tag || post.is_green_keralam ? (
                      <span className="rounded-full bg-[#E6F8ED] px-2 py-0.5 text-[11px] text-[#2AA65A]">{post.tag || "Green Keralam"}</span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className={tdClass}>
                    <div className="flex items-center gap-3 text-xs text-[#4A4A4A]">
                      <span className="flex items-center gap-1">
                        <Heart className="h-3.5 w-3.5 text-red-500" />
                        {post.like_count ?? 0}
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageSquare className="h-3.5 w-3.5 text-blue-500" />
                        {post.comment_count ?? 0}
                      </span>
                    </div>
                  </td>
                  <td className={tdClass}><PostStatusPill status={post.status} /></td>
                  <td className={`${tdClass} text-right`}>
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => setViewing(post)} className="rounded-full p-1.5 text-[#737373] hover:bg-gray-100" title="View post">
                        <Eye className="h-4 w-4" />
                      </button>
                      <DropdownMenu trigger={<span className="flex rounded-full p-1.5 text-[#737373] hover:bg-gray-100"><MoreVertical className="h-4 w-4" /></span>}>
                        <DropdownMenuItem className="text-xs" onClick={() => setViewing(post)}>
                          <Eye className="h-3.5 w-3.5" /> View post
                        </DropdownMenuItem>
                        {post.status === "archived" ? (
                          <DropdownMenuItem className="text-xs" onClick={() => updatePost(post, "published")}>
                            <Archive className="h-3.5 w-3.5" /> Restore
                          </DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem className="text-xs" onClick={() => updatePost(post, "archived")}>
                            <Archive className="h-3.5 w-3.5" /> Archive
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem className="text-xs text-red-600" onClick={() => setRemoving(post)}>
                          <Trash2 className="h-3.5 w-3.5" /> Remove post
                        </DropdownMenuItem>
                      </DropdownMenu>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <TablePagination page={page} rowsPerPage={rowsPerPage} totalCount={data?.total_count || 0} onPageChange={setPage} onRowsPerPageChange={setRowsPerPage} />

      <ViewPostModal postId={viewing?._id || null} onClose={() => setViewing(null)} />

      <ConfirmationModal
        isOpen={Boolean(removing)}
        onClose={() => setRemoving(null)}
        onConfirm={() => removing && updatePost(removing, "removed")}
        title="Remove post"
        message="Remove this post from the community? Members will no longer see it."
        confirmText={postMutation.isPending ? "Removing..." : "Remove"}
        disabled={postMutation.isPending}
      />
    </div>
  )
}

// -----------------------------------------------------------------------------
// Drives
// -----------------------------------------------------------------------------

export function CommunityDrivesTab({ communityId, showError }: { communityId: string } & ToastFns) {
  const navigate = useNavigate()
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const deferredSearch = useDeferredValue(search)

  const { data, isLoading } = useCommunityDrives(communityId, {
    page_no: page,
    limit: rowsPerPage,
    ...(deferredSearch.trim() ? { search: deferredSearch.trim() } : {}),
  })
  const drives = data?.data || []

  const downloadReport = async (id: string, name: string) => {
    try {
      await greenKeralaService.downloadParticipants(id, `drive-report-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`)
    } catch (err) {
      showError("Download failed", getErrorMessage(err, "Unable to download report."))
    }
  }

  return (
    <div className="-mx-6">
      <TableToolbar search={search} onSearchChange={(v) => { setSearch(v); setPage(1) }} placeholder="Search drives" />
      <div className="overflow-x-auto px-2 pt-2">
        <table className="w-full min-w-[820px]">
          <thead>
            <tr className="border-b border-[#F1F1F1]">
              <th className={thClass}>Drive</th>
              <th className={thClass}>Date &amp; time</th>
              <th className={thClass}>Location</th>
              <th className={thClass}>Volunteers</th>
              <th className={thClass}>Status</th>
              <th className={`${thClass} text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <EmptyRow colSpan={6}>Loading drives...</EmptyRow>
            ) : drives.length === 0 ? (
              <EmptyRow colSpan={6}>This community hasn't run any drives yet.</EmptyRow>
            ) : (
              drives.map((drive) => (
                <tr key={drive._id} className="border-b border-[#F5F5F5] last:border-0">
                  <td className={`${tdClass} font-medium text-[#161616]`}>{drive.name}</td>
                  <td className={tdClass}>{formatDriveDateTime(drive.start_at)}</td>
                  <td className={tdClass}>{driveLocation(drive) || "—"}</td>
                  <td className={tdClass}>
                    {drive.display_status === "upcoming"
                      ? `— / ${drive.volunteer_limit || drive.registered_count}`
                      : `${drive.checked_in_count} / ${drive.registered_count}`}
                  </td>
                  <td className={tdClass}><DriveStatusPill status={drive.display_status} /></td>
                  <td className={`${tdClass} text-right`}>
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => navigate(`/green-kerala/drives/${drive._id}`)} className="rounded-full p-1.5 text-[#737373] hover:bg-gray-100" title="View drive">
                        <Eye className="h-4 w-4" />
                      </button>
                      <DropdownMenu trigger={<span className="flex rounded-full p-1.5 text-[#737373] hover:bg-gray-100"><MoreVertical className="h-4 w-4" /></span>}>
                        <DropdownMenuItem className="text-xs" onClick={() => navigate(`/green-kerala/drives/${drive._id}`)}>
                          <Eye className="h-3.5 w-3.5" /> View drive
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-xs" onClick={() => downloadReport(drive._id, drive.name)}>
                          <Download className="h-3.5 w-3.5" /> Download report
                        </DropdownMenuItem>
                      </DropdownMenu>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <TablePagination page={page} rowsPerPage={rowsPerPage} totalCount={data?.total_count || 0} onPageChange={setPage} onRowsPerPageChange={setRowsPerPage} />
    </div>
  )
}
