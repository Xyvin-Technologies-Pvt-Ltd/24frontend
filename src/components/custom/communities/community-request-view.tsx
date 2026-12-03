import { useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { FileText, Mail, MapPin, Phone, Tag, Users } from "lucide-react"
import { TopBar } from "@/components/custom/top-bar"
import { Button } from "@/components/ui/button"
import { ConfirmationModal } from "@/components/custom/confirmation-modal"
import { ToastContainer } from "@/components/ui/toast"
import {
  BreadcrumbTrail,
  InfoLine,
  InitialsBadge,
  Panel,
  UnderlineTabs,
  formatSubmitted,
  getErrorMessage,
} from "@/components/custom/shared"
import { CommunityStatusPill } from "./community-status"
import { RejectRegistrationModal } from "./reject-registration-modal"
import { useToast } from "@/hooks/useToast"
import { useCommunity, useUpdateCommunityStatus } from "@/hooks/useCommunities"

export function CommunityRequestView() {
  const { communityId = "" } = useParams<{ communityId: string }>()
  const navigate = useNavigate()
  const { toasts, removeToast, success, error: showError } = useToast()

  const [isApproveOpen, setIsApproveOpen] = useState(false)
  const [isRejectOpen, setIsRejectOpen] = useState(false)

  const { data, isLoading } = useCommunity(communityId)
  const statusMutation = useUpdateCommunityStatus()
  const community = data?.data

  const goToRequests = () => navigate("/communities?tab=requests")

  const handleApprove = async () => {
    try {
      await statusMutation.mutateAsync({ id: communityId, payload: { status: "active" } })
      success("Registration approved", `${community?.name} is now live.`)
      setIsApproveOpen(false)
    } catch (err) {
      showError("Approval failed", getErrorMessage(err, "Unable to approve this registration."))
    }
  }

  const handleReject = async (reason: string, message: string) => {
    try {
      await statusMutation.mutateAsync({
        id: communityId,
        payload: { status: "rejected", rejection_reason: reason, rejection_message: message },
      })
      success("Registration rejected", `${community?.name} has been notified.`)
      setIsRejectOpen(false)
    } catch (err) {
      showError("Action failed", getErrorMessage(err, "Unable to reject this registration."))
    }
  }

  const registeredBy = community?.registered_by

  return (
    <div className="flex h-screen flex-col">
      <TopBar />
      <div className="flex-1 overflow-y-auto bg-gray-50 pt-[100px] pr-8 pb-8 pl-0">
        <div className="mb-5">
          <BreadcrumbTrail
            items={[
              { label: "Communities", onClick: () => navigate("/communities") },
              { label: "Registration requests", onClick: goToRequests },
              { label: community?.name || "Request" },
            ]}
          />
        </div>

        {isLoading ? (
          <Panel className="p-12 text-center text-sm text-[#9C9C9C]">Loading request...</Panel>
        ) : !community ? (
          <Panel className="p-12 text-center text-sm text-[#9C9C9C]">Registration request not found.</Panel>
        ) : (
          <>
            <div className="mb-5 flex items-center justify-between gap-4 rounded-2xl bg-[#EDF1FD] px-6 py-5">
              <div className="flex items-center gap-4">
                <InitialsBadge name={community.name} image={community.logo} size="lg" rounded="circle" />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold text-[#161616]">{community.name}</h2>
                    <CommunityStatusPill status={community.status} requestView />
                  </div>
                  <p className="mt-0.5 text-xs text-[#717171]">
                    {community.category} · Submitted {formatSubmitted(community.createdAt).toLowerCase()}
                  </p>
                </div>
              </div>
              {community.status === "pending" && (
                <div className="flex items-center gap-2">
                  <Button
                    onClick={() => setIsRejectOpen(true)}
                    className="rounded-full bg-white px-5 text-xs text-red-600 hover:bg-red-50"
                  >
                    Reject
                  </Button>
                  <Button
                    onClick={() => setIsApproveOpen(true)}
                    className="rounded-full bg-black px-5 text-xs text-white hover:bg-gray-800"
                  >
                    Approve
                  </Button>
                </div>
              )}
            </div>

            {community.status === "rejected" && (community.rejection_reason || community.rejection_message) && (
              <div className="mb-5 rounded-2xl border border-red-100 bg-red-50 px-5 py-3 text-xs text-red-700">
                <span className="font-medium">Rejected · {community.rejection_reason}</span>
                {community.rejection_message && <span className="ml-1">— {community.rejection_message}</span>}
              </div>
            )}

            <Panel className="px-6 py-5">
              <UnderlineTabs className="mb-5" value="overview" onChange={() => undefined} tabs={[{ value: "overview", label: "Overview" }]} />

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
                  {community.approx_members ? `About ${community.approx_members} members` : "—"}
                </InfoLine>
                <InfoLine icon={<Phone className="h-3.5 w-3.5" />}>{community.phone || "—"}</InfoLine>
                <InfoLine icon={<Mail className="h-3.5 w-3.5" />}>{community.email || "—"}</InfoLine>
                <InfoLine icon={<MapPin className="h-3.5 w-3.5" />}>{community.address || "—"}</InfoLine>
              </div>

              <div className="mb-6">
                <p className="mb-2 text-xs font-medium text-[#161616]">Registered by</p>
                {registeredBy ? (
                  <div className="flex items-center gap-3">
                    <InitialsBadge name={registeredBy.name} image={registeredBy.image} rounded="circle" />
                    <div>
                      <p className="text-xs font-medium text-[#161616]">
                        {registeredBy.name}
                        {community.registered_by_role ? ` · ${community.registered_by_role}` : ""}
                      </p>
                      <p className="text-[11px] text-[#9C9C9C]">
                        {[
                          registeredBy.createdAt && `24 Connect member since ${new Date(registeredBy.createdAt).getFullYear()}`,
                          registeredBy.id_number && `ID ${registeredBy.id_number}`,
                          registeredBy.phone,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[#9C9C9C]">—</p>
                )}
              </div>

              <div>
                <p className="mb-2 text-xs font-medium text-[#161616]">Documents</p>
                {community.documents?.length ? (
                  <div className="flex flex-wrap gap-2">
                    {community.documents.map((doc, index) => (
                      <a
                        key={`${doc.url}-${index}`}
                        href={doc.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2 rounded-lg border border-[#ECECEC] px-3 py-2 text-xs text-[#303030] hover:bg-gray-50"
                      >
                        <FileText className="h-3.5 w-3.5 text-[#9C9C9C]" />
                        {doc.name || `Document ${index + 1}`}
                      </a>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#9C9C9C]">No documents uploaded.</p>
                )}
              </div>
            </Panel>
          </>
        )}
      </div>

      <ConfirmationModal
        isOpen={isApproveOpen}
        onClose={() => setIsApproveOpen(false)}
        onConfirm={handleApprove}
        title="Approve registration"
        message={`Approve "${community?.name}"? It will go live in the app and ${registeredBy?.name || "the registering member"} becomes its admin.`}
        confirmText={statusMutation.isPending ? "Approving..." : "Approve"}
        disabled={statusMutation.isPending}
      />

      <RejectRegistrationModal
        isOpen={isRejectOpen}
        communityName={community?.name || ""}
        isLoading={statusMutation.isPending}
        onClose={() => setIsRejectOpen(false)}
        onConfirm={handleReject}
      />

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  )
}
