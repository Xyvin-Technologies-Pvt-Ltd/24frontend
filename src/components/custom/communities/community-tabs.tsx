import { useDeferredValue, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  Archive,
  Download,
  Eye,
  Mail,
  MapPin,
  MoreVertical,
  Phone,
  ShieldCheck,
  ShieldOff,
  Tag,
  Trash2,
  User,
  UserMinus,
  Users,
} from "lucide-react"
import { DropdownMenu, DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { ConfirmationModal } from "@/components/custom/confirmation-modal"
import {
  EmptyRow,
  InfoLine,
  InitialsBadge,
  TablePagination,
  TableToolbar,
  formatMonthYear,
  getErrorMessage,
  tdClass,
  thClass,
} from "@/components/custom/shared"
import { DriveStatusPill, driveLocation, formatDriveDateTime } from "@/components/custom/greenKerala/drive-status"
import { MemberRolePill, PostStatusPill } from "./community-status"
import {
  useCommunityDrives,
  useCommunityMembers,
  useCommunityPosts,
  useUpdateCommunityMember,
  useUpdateCommunityPost,
} from "@/hooks/useCommunities"
import { greenKeralaService } from "@/services/greenKeralaService"
import { COMMUNITY_JOIN_RULES, type Community, type CommunityMember, type CommunityPost } from "@/types/community"

interface ToastFns {
  success: (title: string, message?: string) => void
  showError: (title: string, message?: string) => void
}

// -----------------------------------------------------------------------------
// Overview
// -----------------------------------------------------------------------------

export function CommunityOverviewTab({ community }: { community: Community }) {
  const joinRule = COMMUNITY_JOIN_RULES.find((r) => r.value === community.who_can_join)?.label.toLowerCase()
  return (
    <div>
      <div className="mb-5 rounded-xl border border-[#F1F1F1] px-4 py-3">
        <p className="mb-1 text-[11px] text-[#9C9C9C]">About</p>
        <p className="text-xs text-[#303030]">{community.about || "—"}</p>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-x-6 gap-y-3 md:grid-cols-3">
        <InfoLine icon={<Tag className="h-3.5 w-3.5" />}>{community.category}</InfoLine>
        <InfoLine icon={<MapPin className="h-3.5 w-3.5" />}>
          {[community.local_body, community.district?.name].filter(Boolean).join(", ") || "—"}
        </InfoLine>
        <InfoLine icon={<Users className="h-3.5 w-3.5" />}>
          {community.member_count} members{joinRule ? ` · ${joinRule}` : ""}
        </InfoLine>
        <InfoLine icon={<Phone className="h-3.5 w-3.5" />}>{community.phone || "—"}</InfoLine>
        <InfoLine icon={<Mail className="h-3.5 w-3.5" />}>{community.email || "—"}</InfoLine>
        <InfoLine icon={<MapPin className="h-3.5 w-3.5" />}>{community.address || "—"}</InfoLine>
      </div>

      <p className="mb-2 text-xs font-medium text-[#161616]">Admins</p>
      {community.admins?.length ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {community.admins.map((admin) => (
            <div key={admin._id} className="flex items-center gap-3 rounded-xl border border-[#F1F1F1] px-3 py-2.5">
              <InitialsBadge name={admin.name} image={admin.image} rounded="circle" soft />
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-[#161616]">{admin.name}</p>
                <p className="text-[11px] text-[#9C9C9C]">Admin{admin.phone ? ` · ${admin.phone}` : ""}</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-[#9C9C9C]">No admins assigned yet.</p>
      )}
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

  const toggleAdmin = async (member: CommunityMember) => {
    const role = member.role === "admin" ? "member" : "admin"
    try {
      await memberMutation.mutateAsync({ id: communityId, memberId: member._id, payload: { role } })
      success(role === "admin" ? "Admin added" : "Admin removed", `${member.user.name} is now ${role === "admin" ? "an admin" : "a member"}.`)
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
                      <span className="font-medium text-[#161616]">{member.user.name}</span>
                    </div>
                  </td>
                  <td className={tdClass}><MemberRolePill role={member.role} /></td>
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
                        <DropdownMenuItem className="text-xs" onClick={() => toggleAdmin(member)}>
                          {member.role === "admin" ? <ShieldOff className="h-3.5 w-3.5" /> : <ShieldCheck className="h-3.5 w-3.5" />}
                          {member.role === "admin" ? "Remove admin" : "Make admin"}
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-xs text-red-600" onClick={() => setRemoving(member)}>
                          <UserMinus className="h-3.5 w-3.5" /> Remove from community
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

      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setViewing(null)}>
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center gap-3">
              <InitialsBadge name={viewing.user.name} image={viewing.user.image} size="lg" rounded="circle" soft />
              <div>
                <p className="text-sm font-semibold text-[#161616]">{viewing.user.name}</p>
                <MemberRolePill role={viewing.role} />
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
                      <span className="font-medium text-[#161616]">{post.author?.name || "—"}</span>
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
                    {post.tag ? <span className="rounded-full bg-[#E6F8ED] px-2 py-0.5 text-[11px] text-[#2AA65A]">{post.tag}</span> : "—"}
                  </td>
                  <td className={tdClass}>{post.like_count} · {post.comment_count}</td>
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

      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setViewing(null)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center gap-3">
              <InitialsBadge name={viewing.author?.name || "?"} image={viewing.author?.image} rounded="circle" soft />
              <div>
                <p className="text-sm font-medium text-[#161616]">{viewing.author?.name}</p>
                <p className="text-[11px] text-[#9C9C9C]">{new Date(viewing.createdAt).toLocaleString("en-IN")}</p>
              </div>
            </div>
            {viewing.media?.length ? (
              <div className="mb-3 grid grid-cols-2 gap-2">
                {viewing.media.map((url) => (
                  <img key={url} src={url} alt="" className="h-32 w-full rounded-lg object-cover" />
                ))}
              </div>
            ) : null}
            <p className="text-sm text-[#303030]">{viewing.caption}</p>
            <p className="mt-3 text-[11px] text-[#9C9C9C]">{viewing.like_count} likes · {viewing.comment_count} comments</p>
          </div>
        </div>
      )}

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
