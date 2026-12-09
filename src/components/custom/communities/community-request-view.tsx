import { useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { ExternalLink, Eye, FileText, Globe2, Mail, MapPin, Phone, Tag, Trash2, Users } from "lucide-react"
import { TopBar } from "@/components/custom/top-bar"
import { Button } from "@/components/ui/button"
import { ConfirmationModal } from "@/components/custom/confirmation-modal"
import { ToastContainer } from "@/components/ui/toast"
import {
  BreadcrumbTrail,
  DetailItem,
  InfoLine,
  InitialsBadge,
  Panel,
  UnderlineTabs,
  formatSubmitted,
  getErrorMessage,
  tdClass,
  thClass,
} from "@/components/custom/shared"
import { CommunityStatusPill, CommunityTypeBadge } from "./community-status"
import { AskForChangesModal, RejectCommunityModal } from "./moderation-modals"
import { useToast } from "@/hooks/useToast"
import { useCommunity, useDeleteCommunity, useUpdateCommunityStatus } from "@/hooks/useCommunities"
import { CHANGE_FIELDS, type CommunityStatusPayload } from "@/types/community"

const formatBytes = (bytes?: number) =>
  bytes && bytes > 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : bytes
      ? `${Math.max(1, Math.round(bytes / 1024))} KB`
      : ""

export function CommunityRequestView() {
  const { communityId = "" } = useParams<{ communityId: string }>()
  const navigate = useNavigate()
  const { toasts, removeToast, success, error: showError } = useToast()

  const [isApproveOpen, setIsApproveOpen] = useState(false)
  const [isRejectOpen, setIsRejectOpen] = useState(false)
  const [isChangesOpen, setIsChangesOpen] = useState(false)
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [isRemoveOpen, setIsRemoveOpen] = useState(false)

  const { data, isLoading } = useCommunity(communityId)
  const statusMutation = useUpdateCommunityStatus()
  const deleteMutation = useDeleteCommunity()
  const community = data?.data
  const registeredBy = community?.registered_by
  const canReview = community && ["pending", "changes_requested"].includes(community.status)

  const update = async (payload: CommunityStatusPayload, done: string) => {
    try {
      await statusMutation.mutateAsync({ id: communityId, payload })
      success(done, community?.name)
      setIsApproveOpen(false)
      setIsRejectOpen(false)
      setIsChangesOpen(false)
    } catch (err) {
      showError("Action failed", getErrorMessage(err, "Please try again."))
    }
  }

  const certificate = community?.registration_certificate?.url
    ? community.registration_certificate
    : null

  return (
    <div className="flex h-screen flex-col">
      <TopBar />
      <div className="flex-1 overflow-y-auto bg-gray-50 pt-[100px] pr-8 pb-8 pl-0">
        <div className="mb-5">
          <BreadcrumbTrail
            items={[
              { label: "Communities", onClick: () => navigate("/communities") },
              { label: "Registration requests", onClick: () => navigate("/communities?tab=requests") },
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
            {community.cover_image && (
              <a href={community.cover_image} target="_blank" rel="noreferrer" title="Open cover photo">
                <img src={community.cover_image} alt="Cover" className="mb-3 h-36 w-full rounded-2xl object-cover" />
              </a>
            )}
            <div className="mb-5 flex items-center justify-between gap-4 rounded-2xl bg-[#EDF1FD] px-6 py-5">
              <div className="flex items-center gap-4">
                <InitialsBadge name={community.name} image={community.logo} size="lg" rounded="circle" />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold text-[#161616]">{community.name}</h2>
                    <CommunityStatusPill status={community.status} requestView />
                  </div>
                  <p className="mt-1 flex items-center gap-2 text-xs text-[#717171]">
                    <CommunityTypeBadge rule={community.who_can_join} compact />
                    {community.category} · Submitted {formatSubmitted(community.createdAt).replace(/^(Today|Yesterday)/, (w) => w.toLowerCase())}
                  </p>
                </div>
              </div>
              {canReview && (
                <div className="flex items-center gap-2">
                  <Button
                    onClick={() => setIsChangesOpen(true)}
                    className="rounded-full bg-white px-5 text-xs text-[#161616] hover:bg-gray-50"
                  >
                    Ask for changes
                  </Button>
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
              {community.status === "rejected" && (
                <Button
                  onClick={() => setIsRemoveOpen(true)}
                  className="flex items-center gap-1.5 rounded-full bg-white px-5 text-xs text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </Button>
              )}
            </div>

            {community.status === "changes_requested" && (
              <div className="mb-5 rounded-2xl border border-blue-100 bg-[#E6F1FD] px-5 py-3 text-xs text-[#2F6FD6]">
                <span className="font-medium">
                  Waiting for the creator to update:{" "}
                  {(community.change_request?.fields || [])
                    .map((f) => CHANGE_FIELDS.find((c) => c.value === f)?.label || f)
                    .join(", ")}
                </span>
                {community.change_request?.note && <span className="ml-1">— {community.change_request.note}</span>}
              </div>
            )}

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
                <DetailItem icon={<Phone className="h-3.5 w-3.5" />} label="Phone" value={community.phone || registeredBy?.phone} />
                <DetailItem icon={<Mail className="h-3.5 w-3.5" />} label="Email" value={community.email || registeredBy?.email} />
                <DetailItem
                  icon={<Users className="h-3.5 w-3.5" />}
                  label="Invited members"
                  value={
                    community.invited_members?.length
                      ? `${community.invited_members.length} ${community.invited_members.length === 1 ? "member" : "members"}`
                      : ""
                  }
                />
                <DetailItem icon={<MapPin className="h-3.5 w-3.5" />} label="Address" value={community.address} />
                <DetailItem
                  icon={<Eye className="h-3.5 w-3.5" />}
                  label="Who can see posts?"
                  value={
                    community.who_can_join === "anyone"
                      ? "Public · anyone on MMC can see posts and join"
                      : "Private · only members see posts, others send a request"
                  }
                />
              </div>

              {community.rules && (
                <div className="mb-6">
                  <p className="mb-1 text-xs font-medium text-[#161616]">Community rules</p>
                  <p className="whitespace-pre-line break-words text-xs text-[#303030]">{community.rules}</p>
                </div>
              )}

              <div className="mb-6">
                <p className="mb-2 text-xs font-medium text-[#161616]">Registered by</p>
                {registeredBy ? (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <InitialsBadge name={registeredBy.name} image={registeredBy.image} rounded="circle" />
                      <div>
                        <p className="text-xs font-medium text-[#161616]">
                          {registeredBy.name}
                          {community.registered_by_role ? ` · ${community.registered_by_role}` : ""}
                        </p>
                        <p className="text-[11px] text-[#9C9C9C]">
                          {[
                            registeredBy.createdAt && `Member since ${new Date(registeredBy.createdAt).getFullYear()}`,
                            registeredBy.id_number && `ID ${registeredBy.id_number}`,
                            registeredBy.phone,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                    </div>
                    <button onClick={() => setIsProfileOpen(true)} className="text-xs text-[#3B82C4] hover:underline">
                      View profile
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-[#9C9C9C]">—</p>
                )}
              </div>

              <div className="mb-6 grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <p className="mb-2 text-xs font-medium text-[#161616]">Registration Certificate</p>
                  {certificate?.url ? (
                    <a
                      href={certificate.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-3 rounded-xl border border-[#F1F1F1] px-3 py-2.5 transition-colors hover:bg-gray-50"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-500">
                        <FileText className="h-4 w-4 text-white" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium text-[#161616]">
                          {certificate.name || "Registration certificate"}
                        </p>
                        {certificate.size ? (
                          <p className="text-[11px] text-[#9C9C9C]">{formatBytes(certificate.size)}</p>
                        ) : null}
                      </div>
                      <span className="flex shrink-0 items-center gap-1 text-xs text-[#3B82C4]">
                        View <ExternalLink className="h-3 w-3" />
                      </span>
                    </a>
                  ) : (
                    <p className="text-xs text-[#9C9C9C]">No certificate uploaded.</p>
                  )}
                </div>
                <div>
                  <p className="mb-2 text-xs font-medium text-[#161616]">Registration Number</p>
                  <p className="text-xs text-[#303030]">{community.registration_number || "—"}</p>
                </div>
              </div>

              {community.documents?.length ? (
                <div className="mb-6">
                  <p className="mb-2 text-xs font-medium text-[#161616]">Additional Documents</p>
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
                </div>
              ) : null}

              <div>
                <p className="mb-2 text-xs font-medium text-[#161616]">Members invited</p>
                {community.invited_members?.length ? (
                  <div className="-mx-2 overflow-x-auto">
                    <table className="w-full min-w-[560px]">
                      <thead>
                        <tr className="border-b border-[#F1F1F1]">
                          <th className={thClass}>Name</th>
                          <th className={thClass}>Phone number</th>
                          <th className={thClass}>Role</th>
                          <th className={thClass}>MMC account</th>
                        </tr>
                      </thead>
                      <tbody>
                        {community.invited_members.map((m) => (
                          <tr key={m.phone} className="border-b border-[#F5F5F5] last:border-0">
                            <td className={tdClass}>{m.name || "—"}</td>
                            <td className={`${tdClass} whitespace-nowrap`}>{m.phone}</td>
                            <td className={tdClass}>{m.role === "co_admin" ? "Co-admin" : "Member"}</td>
                            <td className={tdClass}>
                              {m.on_platform ? (
                                <span className="rounded-full bg-[#E6F8ED] px-2.5 py-1 text-[11px] text-[#2AA65A]">On MMC</span>
                              ) : m.account_status === "incomplete" ? (
                                <span
                                  className="rounded-full bg-[#FFF5E8] px-2.5 py-1 text-[11px] text-[#C98A2E]"
                                  title="This number has an MMC account, but sign-up wasn't finished"
                                >
                                  Signup not finished
                                </span>
                              ) : (
                                <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[11px] text-gray-500">Not on MMC</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-xs text-[#9C9C9C]">The creator didn't invite anyone yet.</p>
                )}
              </div>
            </Panel>
          </>
        )}
      </div>

      <ConfirmationModal
        isOpen={isApproveOpen}
        onClose={() => setIsApproveOpen(false)}
        onConfirm={() => update({ status: "active" }, "Registration approved")}
        title="Approve registration"
        message={`Approve "${community?.name}"? It will go live in the app and ${registeredBy?.name || "the creator"} becomes its admin.`}
        confirmText={statusMutation.isPending ? "Approving..." : "Approve"}
        disabled={statusMutation.isPending}
      />

      <RejectCommunityModal
        isOpen={isRejectOpen}
        creatorName={registeredBy?.name}
        isLoading={statusMutation.isPending}
        onClose={() => setIsRejectOpen(false)}
        onConfirm={(reason, message) =>
          update({ status: "rejected", rejection_reason: reason, rejection_message: message }, "Registration rejected")
        }
      />

      <AskForChangesModal
        isOpen={isChangesOpen}
        creatorName={registeredBy?.name}
        isLoading={statusMutation.isPending}
        onClose={() => setIsChangesOpen(false)}
        onConfirm={(fields, note) =>
          update({ status: "changes_requested", change_fields: fields, change_note: note }, "Changes requested")
        }
      />

      {isProfileOpen && registeredBy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setIsProfileOpen(false)}>
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center gap-3">
              <InitialsBadge name={registeredBy.name} image={registeredBy.image} size="lg" rounded="circle" soft />
              <div>
                <p className="text-sm font-semibold text-[#161616]">{registeredBy.name}</p>
                {community?.registered_by_role && <p className="text-xs text-[#9C9C9C]">{community.registered_by_role}</p>}
              </div>
            </div>
            <div className="space-y-2">
              <InfoLine icon={<Phone className="h-3.5 w-3.5" />}>{registeredBy.phone || "—"}</InfoLine>
              <InfoLine icon={<Mail className="h-3.5 w-3.5" />}>{registeredBy.email || "—"}</InfoLine>
              <InfoLine icon={<Users className="h-3.5 w-3.5" />}>
                {[registeredBy.id_number && `ID ${registeredBy.id_number}`, registeredBy.createdAt && `Joined ${new Date(registeredBy.createdAt).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}`]
                  .filter(Boolean)
                  .join(" · ") || "—"}
              </InfoLine>
            </div>
          </div>
        </div>
      )}

      <ConfirmationModal
        isOpen={isRemoveOpen}
        onClose={() => setIsRemoveOpen(false)}
        onConfirm={async () => {
          try {
            await deleteMutation.mutateAsync(communityId)
            success("Community removed", community?.name)
            setIsRemoveOpen(false)
            navigate("/communities?tab=requests")
          } catch (err) {
            showError("Action failed", getErrorMessage(err, "Unable to remove community."))
          }
        }}
        title="Remove community"
        message={`Remove "${community?.name}" permanently?`}
        confirmText={deleteMutation.isPending ? "Removing..." : "Remove"}
        disabled={deleteMutation.isPending}
      />

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  )
}
