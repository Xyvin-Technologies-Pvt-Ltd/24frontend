import { useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { PenLine } from "lucide-react"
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
import { CommunityStatusPill, GreenPartnerPill } from "./community-status"
import { CommunityDrivesTab, CommunityMembersTab, CommunityOverviewTab, CommunityPostsTab } from "./community-tabs"
import { useToast } from "@/hooks/useToast"
import { useCommunity, useUpdateCommunityStatus } from "@/hooks/useCommunities"
import { cn } from "@/lib/utils"

type DetailTab = "overview" | "members" | "posts" | "drives"

export function CommunityView() {
  const { communityId = "" } = useParams<{ communityId: string }>()
  const navigate = useNavigate()
  const { toasts, removeToast, success, error: showError } = useToast()
  const [tab, setTab] = useState<DetailTab>("overview")
  const [pendingToggle, setPendingToggle] = useState<"active" | "suspended" | null>(null)

  const { data, isLoading } = useCommunity(communityId)
  const statusMutation = useUpdateCommunityStatus()
  const community = data?.data
  const isActive = community?.status === "active"

  const confirmToggle = async () => {
    if (!pendingToggle) return
    try {
      await statusMutation.mutateAsync({ id: communityId, payload: { status: pendingToggle } })
      success(pendingToggle === "active" ? "Community activated" : "Community suspended")
      setPendingToggle(null)
    } catch (err) {
      showError("Action failed", getErrorMessage(err, "Unable to update status."))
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
        ) : community.status === "pending" || community.status === "rejected" ? (
          <Panel className="p-12 text-center text-sm text-[#9C9C9C]">
            This community is still a registration request.{" "}
            <button className="text-[#3B82C4] underline" onClick={() => navigate(`/communities/requests/${community._id}`)}>
              Open the request
            </button>
          </Panel>
        ) : (
          <>
            <div className="mb-5 flex items-center justify-between gap-4 rounded-2xl bg-[#EDF1FD] px-6 py-5">
              <div className="flex items-center gap-4">
                <InitialsBadge name={community.name} image={community.logo} size="lg" rounded="circle" />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold text-[#161616]">{community.name}</h2>
                    <CommunityStatusPill status={community.status} />
                    {community.is_green_partner && <GreenPartnerPill />}
                  </div>
                  <p className="mt-0.5 text-xs text-[#717171]">
                    {community.category} · Joined 24 Connect {formatMonthYear(community.approved_at || community.createdAt)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 text-xs text-[#303030]">
                  {isActive ? "Active" : "Suspended"}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isActive}
                    onClick={() => setPendingToggle(isActive ? "suspended" : "active")}
                    className={cn(
                      "inline-flex h-6 w-11 items-center rounded-full p-0.5 transition-colors",
                      isActive ? "bg-[#2AA65A]" : "bg-gray-300"
                    )}
                  >
                    <span className={cn("h-5 w-5 rounded-full bg-white shadow transition-transform", isActive && "translate-x-5")} />
                  </button>
                </div>
                <Button
                  onClick={() => navigate(`/communities/${community._id}/edit`)}
                  className="flex items-center gap-1.5 rounded-full bg-black px-4 text-xs text-white hover:bg-gray-800"
                >
                  <PenLine className="h-3.5 w-3.5" />
                  Edit
                </Button>
              </div>
            </div>

            <Panel className="px-6 py-5">
              <UnderlineTabs
                className="mb-5"
                value={tab}
                onChange={setTab}
                tabs={[
                  { value: "overview", label: "Overview" },
                  { value: "members", label: "Members", count: community.member_count },
                  { value: "posts", label: "Posts", count: community.post_count },
                  { value: "drives", label: "Drives", count: community.drive_count },
                ]}
              />

              {tab === "overview" && <CommunityOverviewTab community={community} />}
              {tab === "members" && <CommunityMembersTab communityId={community._id} success={success} showError={showError} />}
              {tab === "posts" && <CommunityPostsTab communityId={community._id} success={success} showError={showError} />}
              {tab === "drives" && <CommunityDrivesTab communityId={community._id} success={success} showError={showError} />}
            </Panel>
          </>
        )}
      </div>

      <ConfirmationModal
        isOpen={Boolean(pendingToggle)}
        onClose={() => setPendingToggle(null)}
        onConfirm={confirmToggle}
        title={pendingToggle === "active" ? "Activate community" : "Suspend community"}
        message={
          pendingToggle === "active"
            ? `Activate "${community?.name}" again?`
            : `Suspend "${community?.name}"? Members won't be able to post or join drives until it is activated again.`
        }
        confirmText={statusMutation.isPending ? "Please wait..." : pendingToggle === "active" ? "Activate" : "Suspend"}
        disabled={statusMutation.isPending}
      />

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  )
}
