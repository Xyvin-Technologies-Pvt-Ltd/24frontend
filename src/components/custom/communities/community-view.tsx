import { useRef, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { ImagePlus, Loader2, PenLine } from "lucide-react"
import { TopBar } from "@/components/custom/top-bar"
import { Button } from "@/components/ui/button"
import { ConfirmationModal } from "@/components/custom/confirmation-modal"
import { ToastContainer } from "@/components/ui/toast"
import {
  BreadcrumbTrail,
  InitialsBadge,
  Panel,
  UnderlineTabs,
  formatMonthYear,
  getErrorMessage,
} from "@/components/custom/shared"
import { CommunityStatusPill, CommunityTypeBadge, GreenPartnerPill } from "./community-status"
import { SuspendCommunityModal } from "./moderation-modals"
import {
  CommunityDrivesTab,
  CommunityJoinRequestsTab,
  CommunityMembersTab,
  CommunityOverviewTab,
  CommunityPostsTab,
} from "./community-tabs"
import { useToast } from "@/hooks/useToast"
import { useCommunity, useReviewPendingChanges, useUpdateCommunity, useUpdateCommunityStatus } from "@/hooks/useCommunities"
import { uploadService } from "@/services/uploadService"
import { cn } from "@/lib/utils"

type DetailTab = "overview" | "members" | "requests" | "posts" | "drives"

export function CommunityView() {
  const { communityId = "" } = useParams<{ communityId: string }>()
  const navigate = useNavigate()
  const { toasts, removeToast, success, error: showError } = useToast()
  const [tab, setTab] = useState<DetailTab>("overview")
  const [isRestoreOpen, setIsRestoreOpen] = useState(false)
  const [isSuspendOpen, setIsSuspendOpen] = useState(false)
  const [isUploadingCover, setIsUploadingCover] = useState(false)
  const coverInput = useRef<HTMLInputElement>(null)

  const { data, isLoading } = useCommunity(communityId)
  const statusMutation = useUpdateCommunityStatus()
  const updateMutation = useUpdateCommunity()
  const reviewMutation = useReviewPendingChanges()
  const community = data?.data
  const pending = community?.pending_changes?.requested_at ? community.pending_changes : null

  const reviewChange = async (action: "approve" | "reject") => {
    try {
      await reviewMutation.mutateAsync({ id: communityId, action })
      success(action === "approve" ? "Change approved" : "Change rejected")
    } catch (err) {
      showError("Action failed", getErrorMessage(err, "Unable to review the change."))
    }
  }
  const isActive = community?.status === "active"

  const restore = async () => {
    try {
      await statusMutation.mutateAsync({ id: communityId, payload: { status: "active" } })
      success("Community active again")
      setIsRestoreOpen(false)
    } catch (err) {
      showError("Action failed", getErrorMessage(err, "Unable to update status."))
    }
  }

  const uploadCover = async (file?: File) => {
    if (!file) return
    setIsUploadingCover(true)
    try {
      const result = await uploadService.uploadFile(file, "communities")
      await updateMutation.mutateAsync({ id: communityId, data: { cover_image: result.data.url } })
      success("Cover photo updated")
    } catch (err) {
      showError("Upload failed", getErrorMessage(err, "Unable to update cover photo."))
    } finally {
      setIsUploadingCover(false)
      if (coverInput.current) coverInput.current.value = ""
    }
  }

  return (
    <div className="flex h-screen flex-col">
      <TopBar />
      <div className="flex-1 overflow-y-auto bg-gray-50 pt-[100px] pr-8 pb-8 pl-0">
        <div className="mb-5">
          <BreadcrumbTrail
            items={[
              { label: "Communities", onClick: () => navigate("/communities") },
              { label: community?.name || "Community" },
            ]}
          />
        </div>

        {isLoading ? (
          <Panel className="p-12 text-center text-sm text-[#9C9C9C]">Loading community...</Panel>
        ) : !community ? (
          <Panel className="p-12 text-center text-sm text-[#9C9C9C]">Community not found.</Panel>
        ) : ["pending", "changes_requested", "rejected"].includes(community.status) ? (
          <Panel className="p-12 text-center text-sm text-[#9C9C9C]">
            This community is still a registration request.{" "}
            <button className="text-[#3B82C4] underline" onClick={() => navigate(`/communities/requests/${community._id}`)}>
              Open the request
            </button>
          </Panel>
        ) : (
          <>
            <Panel className="mb-5 overflow-hidden">
              <div
                className="relative h-36 w-full bg-gradient-to-r from-[#2F7FB8] via-[#3B8FC6] to-[#7FB6DD]"
                style={community.cover_image ? { backgroundImage: `url(${community.cover_image})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
              >
                <button
                  onClick={() => coverInput.current?.click()}
                  disabled={isUploadingCover}
                  className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-lg bg-white/95 px-3 py-1.5 text-[11px] font-medium text-[#303030] shadow-sm hover:bg-white"
                >
                  {isUploadingCover ? <Loader2 className="h-3 w-3 animate-spin" /> : <ImagePlus className="h-3 w-3" />}
                  Cover photo
                </button>
                <input ref={coverInput} type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => uploadCover(e.target.files?.[0])} />
              </div>
              <div className="flex items-end justify-between gap-4 px-6 pb-5">
                <div className="flex items-end gap-4">
                  <div className="-mt-10 rounded-full border-4 border-white">
                    <InitialsBadge name={community.name} image={community.logo} size="xl" rounded="circle" />
                  </div>
                  <div className="pb-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold text-[#161616]">{community.name}</h2>
                      <CommunityStatusPill status={community.status} />
                      {community.is_green_partner && <GreenPartnerPill />}
                    </div>
                    <p className="mt-1 flex items-center gap-2 text-xs text-[#717171]">
                      <CommunityTypeBadge rule={community.who_can_join} compact />
                      {community.category} · Joined MMC {formatMonthYear(community.approved_at || community.createdAt)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4 pb-1">
                  <div className="flex items-center gap-2 text-xs text-[#303030]">
                    {isActive ? "Active" : community.status === "hidden" ? "Hidden" : "Suspended"}
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isActive}
                      onClick={() => (isActive ? setIsSuspendOpen(true) : setIsRestoreOpen(true))}
                      className={cn("inline-flex h-6 w-11 items-center rounded-full p-0.5 transition-colors", isActive ? "bg-[#2AA65A]" : "bg-gray-300")}
                    >
                      <span className={cn("h-5 w-5 rounded-full bg-white shadow transition-transform", isActive && "translate-x-5")} />
                    </button>
                  </div>
                  <Button
                    onClick={() => navigate(`/communities/${community._id}/edit`)}
                    variant="outline"
                    className="flex items-center gap-1.5 rounded-full border-gray-200 px-4 text-xs text-[#161616]"
                  >
                    <PenLine className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                </div>
              </div>
            </Panel>

            {community.status === "suspended" && community.suspension?.reason && (
              <div className="mb-5 rounded-2xl border border-red-100 bg-red-50 px-5 py-3 text-xs text-red-700">
                <span className="font-medium">Suspended · {community.suspension.reason}</span>
                {community.suspension.message && <span className="ml-1">— {community.suspension.message}</span>}
              </div>
            )}

            {pending && (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-100 bg-amber-50 px-5 py-3 text-xs text-amber-800">
                <div>
                  <span className="font-medium">Change waiting for review · </span>
                  {[
                    pending.name && `name "${community.name}" → "${pending.name}"`,
                    pending.category && `type ${community.category} → ${pending.category}`,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={reviewMutation.isPending}
                    onClick={() => reviewChange("reject")}
                    className="rounded-full border-amber-200 px-4 text-xs"
                  >
                    Reject
                  </Button>
                  <Button
                    size="sm"
                    disabled={reviewMutation.isPending}
                    onClick={() => reviewChange("approve")}
                    className="rounded-full px-4 text-xs"
                  >
                    Approve
                  </Button>
                </div>
              </div>
            )}

            <Panel className="px-6 py-5">
              <UnderlineTabs
                className="mb-5"
                value={tab}
                onChange={setTab}
                tabs={[
                  { value: "overview", label: "Overview" },
                  { value: "members", label: "Members", count: community.member_count },
                  //* private communities: people waiting for approval (also shown if some are left from when it was private)
                  ...(community.who_can_join !== "anyone" || (community.pending_join_requests || 0) > 0
                    ? [{ value: "requests" as const, label: "Join requests", count: community.pending_join_requests || 0 }]
                    : []),
                  { value: "posts", label: "Posts", count: community.post_count },
                  { value: "drives", label: "Drives", count: community.drive_count },
                ]}
              />

              {tab === "overview" && <CommunityOverviewTab community={community} success={success} showError={showError} />}
              {tab === "members" && <CommunityMembersTab communityId={community._id} success={success} showError={showError} />}
              {tab === "requests" && <CommunityJoinRequestsTab communityId={community._id} success={success} showError={showError} />}
              {tab === "posts" && <CommunityPostsTab communityId={community._id} success={success} showError={showError} />}
              {tab === "drives" && <CommunityDrivesTab communityId={community._id} success={success} showError={showError} />}
            </Panel>
          </>
        )}
      </div>

      <ConfirmationModal
        isOpen={isRestoreOpen}
        onClose={() => setIsRestoreOpen(false)}
        onConfirm={restore}
        title="Make community active"
        message={`Make "${community?.name}" active and visible again?`}
        confirmText={statusMutation.isPending ? "Please wait..." : "Make active"}
        disabled={statusMutation.isPending}
      />

      <SuspendCommunityModal
        isOpen={isSuspendOpen}
        isLoading={statusMutation.isPending}
        onClose={() => setIsSuspendOpen(false)}
        onConfirm={async ({ action, reason, message }) => {
          try {
            await statusMutation.mutateAsync({
              id: communityId,
              payload: action === "suspended" ? { status: "suspended", suspend_reason: reason, suspend_message: message } : { status: "hidden" },
            })
            success(action === "suspended" ? "Community suspended" : "Community hidden")
            setIsSuspendOpen(false)
          } catch (err) {
            showError("Action failed", getErrorMessage(err, "Unable to update status."))
          }
        }}
      />

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  )
}
