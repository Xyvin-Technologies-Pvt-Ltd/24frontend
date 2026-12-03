import { useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { CalendarDays, MapPin, Phone, ShieldCheck, Tag, Users } from "lucide-react"
import { TopBar } from "@/components/custom/top-bar"
import { Button } from "@/components/ui/button"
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
import { RequestStatusPill, organiserName } from "./drive-status"
import { ReviewDriveModal } from "./review-drive-modal"
import { useToast } from "@/hooks/useToast"
import { useGreenDrive, useReviewDriveRequest } from "@/hooks/useGreenKerala"
import { SPOT_TYPES } from "@/types/green-kerala"

const formatRequestWindow = (startAt: string, endAt: string) => {
  const start = new Date(startAt)
  const end = new Date(endAt)
  const day = start.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })
  const time = (d: Date) => d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }).toUpperCase()
  return `${day} · ${time(start)} – ${time(end)}`
}

export function DriveRequestView() {
  const { driveId = "" } = useParams<{ driveId: string }>()
  const navigate = useNavigate()
  const { toasts, removeToast, success, error: showError } = useToast()
  const [reviewMode, setReviewMode] = useState<"approve" | "reject" | null>(null)

  const { data, isLoading } = useGreenDrive(driveId)
  const reviewMutation = useReviewDriveRequest()
  const drive = data?.data
  const requestStatus = drive?.request_status || "pending"

  const handleReview = async (reason?: string) => {
    if (!reviewMode) return
    try {
      await reviewMutation.mutateAsync({ id: driveId, action: reviewMode, rejection_reason: reason })
      success(reviewMode === "approve" ? "Drive published" : "Drive rejected", drive?.name)
      setReviewMode(null)
    } catch (err) {
      showError("Action failed", getErrorMessage(err, "Unable to review request."))
    }
  }

  const spotPhotos = drive?.photos?.filter((p) => p.type === "spot") || []
  const coordinator = drive?.coordinators?.[0] || drive?.requested_by
  const hasCoordinates = drive?.spot?.latitude != null && drive?.spot?.longitude != null
  const mapUrl = hasCoordinates
    ? `https://www.google.com/maps?q=${drive?.spot.latitude},${drive?.spot.longitude}`
    : drive?.spot?.address
      ? `https://www.google.com/maps/search/${encodeURIComponent(drive.spot.address)}`
      : null

  return (
    <div className="flex h-screen flex-col">
      <TopBar />
      <div className="flex-1 overflow-y-auto bg-gray-50 pt-[100px] pr-8 pb-8 pl-0">
        <div className="mb-5">
          <BreadcrumbTrail
            items={[
              { label: "Clean Green Keralam", onClick: () => navigate("/green-kerala/overview") },
              { label: "Drives", onClick: () => navigate("/green-kerala/drives") },
              { label: "Drive requests", onClick: () => navigate("/green-kerala/drives?tab=requests") },
              { label: drive?.spot?.name || drive?.name || "Request" },
            ]}
          />
        </div>

        {isLoading ? (
          <Panel className="p-12 text-center text-sm text-[#9C9C9C]">Loading request...</Panel>
        ) : !drive ? (
          <Panel className="p-12 text-center text-sm text-[#9C9C9C]">Drive request not found.</Panel>
        ) : (
          <>
            <div className="mb-5 flex items-center justify-between gap-4 rounded-2xl bg-[#EDF1FD] px-6 py-5">
              <div className="flex items-center gap-4">
                <InitialsBadge name={organiserName(drive)} image={drive.community?.logo} size="lg" rounded="circle" />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold text-[#161616]">{drive.spot?.name || drive.name}</h2>
                    <RequestStatusPill status={requestStatus} />
                  </div>
                  <p className="mt-0.5 text-xs text-[#717171]">
                    Requested by {organiserName(drive)} · {formatSubmitted(drive.createdAt)}
                  </p>
                </div>
              </div>
              {requestStatus === "pending" && (
                <div className="flex items-center gap-2">
                  <Button
                    onClick={() => setReviewMode("reject")}
                    className="rounded-full bg-white px-5 text-xs text-red-600 hover:bg-red-50"
                  >
                    Reject
                  </Button>
                  <Button
                    onClick={() => setReviewMode("approve")}
                    className="rounded-full bg-black px-5 text-xs text-white hover:bg-gray-800"
                  >
                    Approve
                  </Button>
                </div>
              )}
              {requestStatus === "approved" && (
                <Button
                  onClick={() => navigate(`/green-kerala/drives/${drive._id}`)}
                  className="rounded-full bg-black px-5 text-xs text-white hover:bg-gray-800"
                >
                  Open drive
                </Button>
              )}
            </div>

            {requestStatus === "rejected" && drive.rejection_reason && (
              <div className="mb-5 rounded-2xl border border-red-100 bg-red-50 px-5 py-3 text-xs text-red-700">
                Rejected — {drive.rejection_reason}
              </div>
            )}

            <Panel className="px-6 py-5">
              <UnderlineTabs className="mb-5" value="overview" onChange={() => undefined} tabs={[{ value: "overview", label: "Overview" }]} />

              <div className="mb-5 rounded-xl border border-[#F1F1F1] px-4 py-3">
                <p className="mb-1 text-[11px] text-[#9C9C9C]">About the drive</p>
                <p className="text-xs text-[#303030]">{drive.about || "—"}</p>
              </div>

              <div className="mb-6 grid grid-cols-1 gap-x-6 gap-y-3 md:grid-cols-3">
                <InfoLine icon={<CalendarDays className="h-3.5 w-3.5" />}>
                  {formatRequestWindow(drive.start_at, drive.end_at)}
                </InfoLine>
                <InfoLine icon={<MapPin className="h-3.5 w-3.5" />}>
                  {mapUrl ? (
                    <a href={mapUrl} target="_blank" rel="noreferrer" className="underline">
                      {[drive.spot?.address || drive.spot?.name, drive.spot?.district?.name].filter(Boolean).join(" · ")}
                    </a>
                  ) : (
                    [drive.spot?.name, drive.spot?.district?.name].filter(Boolean).join(" · ")
                  )}
                </InfoLine>
                <InfoLine icon={<Tag className="h-3.5 w-3.5" />}>
                  {SPOT_TYPES.find((s) => s.value === drive.spot_type)?.label || "—"}
                </InfoLine>
                <InfoLine icon={<Users className="h-3.5 w-3.5" />}>{drive.expected_people || 0} people expected</InfoLine>
                <InfoLine icon={<Phone className="h-3.5 w-3.5" />}>
                  {coordinator ? `${coordinator.name}${coordinator.phone ? ` · ${coordinator.phone}` : ""}` : "—"}
                </InfoLine>
                <InfoLine icon={<ShieldCheck className="h-3.5 w-3.5" />}>
                  {drive.terms_accepted_by ? `Terms accepted by ${drive.terms_accepted_by.name}` : "Terms not accepted"}
                </InfoLine>
              </div>

              <p className="mb-2 text-xs text-[#161616]">Current situation · {spotPhotos.length} photos</p>
              {spotPhotos.length ? (
                <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
                  {spotPhotos.map((photo) => (
                    <a key={photo._id} href={photo.url} target="_blank" rel="noreferrer">
                      <img src={photo.url} alt="" className="h-32 w-full rounded-xl object-cover" />
                    </a>
                  ))}
                </div>
              ) : (
                <p className="mb-6 text-xs text-[#9C9C9C]">No photos shared.</p>
              )}

              <p className="mb-2 text-xs text-[#9C9C9C]">What they'll provide</p>
              {drive.provisions?.length ? (
                <div className="flex flex-wrap gap-2">
                  {drive.provisions.map((item) => (
                    <span key={item} className="rounded-full bg-gray-100 px-3 py-1 text-xs text-[#303030]">
                      {item}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#9C9C9C]">—</p>
              )}
            </Panel>
          </>
        )}
      </div>

      <ReviewDriveModal
        mode={reviewMode}
        drive={drive || null}
        isLoading={reviewMutation.isPending}
        onClose={() => setReviewMode(null)}
        onConfirm={handleReview}
      />

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  )
}
