import { useDeferredValue, useRef, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { BadgeCheck, CalendarDays, CheckCircle2, Download, Eye, ImageIcon, Loader2, MapPin, PenLine, Trash2, Upload } from "lucide-react"
import { TopBar } from "@/components/custom/top-bar"
import { Button } from "@/components/ui/button"
import { ConfirmationModal } from "@/components/custom/confirmation-modal"
import { ToastContainer } from "@/components/ui/toast"
import {
  BreadcrumbTrail,
  EmptyRow,
  InitialsBadge,
  Panel,
  StatusPill,
  TablePagination,
  TableToolbar,
  UnderlineTabs,
  fieldClass,
  getErrorMessage,
  tdClass,
  thClass,
} from "@/components/custom/shared"
import { DriveStatusPill, formatDriveSchedule, organiserName } from "./drive-status"
import { useToast } from "@/hooks/useToast"
import {
  useAddDrivePhotos,
  useDeleteDrivePhoto,
  useDriveParticipants,
  useGreenDrive,
  useUpdateDrive,
} from "@/hooks/useGreenKerala"
import { greenKeralaService } from "@/services/greenKeralaService"
import { uploadService } from "@/services/uploadService"
import type { DriveParticipant, DrivePhoto, DrivePhotoType, GreenDrive } from "@/types/green-kerala"

type DriveTab = "participants" | "photos"

const formatClock = (value?: string) =>
  value ? new Date(value).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }).toUpperCase() : "—"

const photoDateLabel = (photo: DrivePhoto) =>
  new Date(photo.taken_at || Date.now()).toLocaleDateString("en-IN", { day: "numeric", month: "short" }).toUpperCase()

function ParticipantStatus({ participant, driveEnded }: { participant: DriveParticipant; driveEnded: boolean }) {
  if (participant.status === "checked_in") return <StatusPill tone="green">Checked in</StatusPill>
  if (participant.status === "no_show" || driveEnded) return <StatusPill tone="gray">Did not come</StatusPill>
  return <StatusPill tone="blue">Registered</StatusPill>
}

function ParticipantsTab({ drive, onError }: { drive: GreenDrive; onError: (title: string, msg?: string) => void }) {
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [isExporting, setIsExporting] = useState(false)
  const deferredSearch = useDeferredValue(search)

  const { data, isLoading } = useDriveParticipants(drive._id, {
    page_no: page,
    limit: rowsPerPage,
    ...(deferredSearch.trim() ? { search: deferredSearch.trim() } : {}),
  })
  const participants = data?.data || []
  const driveEnded = new Date() > new Date(drive.end_at)

  const exportCsv = async () => {
    setIsExporting(true)
    try {
      await greenKeralaService.downloadParticipants(
        drive._id,
        `drive-report-${drive.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`
      )
    } catch (err) {
      onError("Export failed", getErrorMessage(err, "Unable to export participants."))
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="-mx-6">
      <TableToolbar search={search} onSearchChange={(v) => { setSearch(v); setPage(1) }} placeholder="Search participants">
        <Button
          onClick={exportCsv}
          disabled={isExporting}
          className="flex items-center gap-2 rounded-full bg-black px-5 text-xs text-white hover:bg-gray-800"
        >
          {isExporting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Export
        </Button>
      </TableToolbar>
      <div className="overflow-x-auto px-2 pt-2">
        <table className="w-full min-w-[640px]">
          <thead>
            <tr className="border-b border-[#F1F1F1]">
              <th className={thClass}>Name</th>
              <th className={thClass}>Joining as</th>
              <th className={thClass}>Checked in at</th>
              <th className={thClass}>Status</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <EmptyRow colSpan={4}>Loading participants...</EmptyRow>
            ) : participants.length === 0 ? (
              <EmptyRow colSpan={4}>No one has registered yet.</EmptyRow>
            ) : (
              participants.map((p) => (
                <tr key={p._id} className="border-b border-[#F5F5F5] last:border-0">
                  <td className={tdClass}>
                    <div className="flex items-center gap-3">
                      <InitialsBadge name={p.user.name} image={p.user.image} size="sm" rounded="circle" soft />
                      <span className="font-medium text-[#161616] inline-flex items-center gap-1">
                        {p.user.name}
                        {p.user.is_verified && (
                          <BadgeCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        )}
                      </span>
                    </div>
                  </td>
                  <td className={tdClass}>{p.joining_count} {p.joining_count === 1 ? "person" : "people"}</td>
                  <td className={tdClass}>{formatClock(p.checked_in_at)}</td>
                  <td className={tdClass}><ParticipantStatus participant={p} driveEnded={driveEnded} /></td>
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

function PhotoTile({ photo, label, tone, onDelete }: { photo: DrivePhoto; label?: string; tone?: "then" | "after"; onDelete: () => void }) {
  return (
    <div className="group relative h-40 overflow-hidden rounded-xl bg-[#E8EEF7]">
      <img src={photo.url} alt={photo.caption || ""} className="h-full w-full object-cover" />
      {label && (
        <span
          className={`absolute left-2 top-2 rounded-md px-2 py-0.5 text-[10px] font-semibold ${
            tone === "after" ? "bg-[#2AA65A] text-white" : "bg-white/90 text-[#303030]"
          }`}
        >
          {label}
        </span>
      )}
      <button
        onClick={onDelete}
        className="absolute right-2 top-2 hidden rounded-full bg-white/90 p-1.5 text-red-600 group-hover:block"
        title="Remove photo"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

function PhotosTab({ drive, onSuccess, onError }: { drive: GreenDrive; onSuccess: (t: string) => void; onError: (t: string, m?: string) => void }) {
  const [uploadType, setUploadType] = useState<DrivePhotoType>("gallery")
  const [isUploading, setIsUploading] = useState(false)
  const [removing, setRemoving] = useState<DrivePhoto | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const addMutation = useAddDrivePhotos()
  const deleteMutation = useDeleteDrivePhoto()

  const before = drive.photos.filter((p) => p.type === "before")
  const after = drive.photos.filter((p) => p.type === "after")
  const gallery = drive.photos.filter((p) => p.type === "gallery" || p.type === "spot")
  const pairs = Math.max(before.length, after.length)

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) return
    setIsUploading(true)
    try {
      const uploads = await Promise.all(Array.from(files).map((file) => uploadService.uploadFile(file, "green-kerala")))
      await addMutation.mutateAsync({
        id: drive._id,
        photos: uploads.map((u) => ({ url: u.data.url, type: uploadType })),
      })
      onSuccess(`${uploads.length} photo${uploads.length > 1 ? "s" : ""} added`)
    } catch (err) {
      onError("Upload failed", getErrorMessage(err, "Unable to upload photos."))
    } finally {
      setIsUploading(false)
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  const confirmRemove = async () => {
    if (!removing) return
    try {
      await deleteMutation.mutateAsync({ id: drive._id, photoId: removing._id })
      onSuccess("Photo removed")
      setRemoving(null)
    } catch (err) {
      onError("Action failed", getErrorMessage(err, "Unable to remove photo."))
    }
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-end gap-2">
        <select
          value={uploadType}
          onChange={(e) => setUploadType(e.target.value as DrivePhotoType)}
          className="h-9 rounded-full border border-gray-200 px-3 text-xs outline-none"
        >
          <option value="before">Before</option>
          <option value="after">After</option>
          <option value="gallery">From the drive</option>
        </select>
        <Button
          onClick={() => inputRef.current?.click()}
          disabled={isUploading}
          className="flex items-center gap-2 rounded-full bg-black px-4 text-xs text-white hover:bg-gray-800"
        >
          {isUploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
          Add photos
        </Button>
        <input ref={inputRef} type="file" accept="image/png,image/jpeg" multiple className="hidden" onChange={(e) => handleFiles(e.target.files)} />
      </div>

      {pairs > 0 && (
        <div className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: pairs }).flatMap((_, i) => [
            before[i] ? (
              <PhotoTile key={`b-${before[i]._id}`} photo={before[i]} label={`THEN · ${photoDateLabel(before[i])}`} tone="then" onDelete={() => setRemoving(before[i])} />
            ) : (
              <div key={`b-empty-${i}`} className="h-40 rounded-xl border border-dashed border-gray-200" />
            ),
            after[i] ? (
              <PhotoTile key={`a-${after[i]._id}`} photo={after[i]} label={`AFTER · ${photoDateLabel(after[i])}`} tone="after" onDelete={() => setRemoving(after[i])} />
            ) : (
              <div key={`a-empty-${i}`} className="h-40 rounded-xl border border-dashed border-gray-200" />
            ),
          ])}
        </div>
      )}

      <p className="mb-3 text-xs font-medium text-[#161616]">From the drive</p>
      {gallery.length ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {gallery.map((photo) => (
            <PhotoTile key={photo._id} photo={photo} onDelete={() => setRemoving(photo)} />
          ))}
        </div>
      ) : (
        <div className="flex h-32 flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 text-xs text-[#9C9C9C]">
          <ImageIcon className="mb-2 h-5 w-5" />
          No photos yet
        </div>
      )}

      <ConfirmationModal
        isOpen={Boolean(removing)}
        onClose={() => setRemoving(null)}
        onConfirm={confirmRemove}
        title="Remove photo"
        message="Remove this photo from the drive?"
        confirmText={deleteMutation.isPending ? "Removing..." : "Remove"}
        disabled={deleteMutation.isPending}
      />
    </div>
  )
}

export function DriveView() {
  const { driveId = "" } = useParams<{ driveId: string }>()
  const navigate = useNavigate()
  const { toasts, removeToast, success, error: showError } = useToast()
  const [tab, setTab] = useState<DriveTab>("participants")
  const [resultsModalMode, setResultsModalMode] = useState<"complete" | "edit" | null>(null)
  const [registeredInput, setRegisteredInput] = useState("")
  const [checkedInInput, setCheckedInInput] = useState("")
  const [bagsInput, setBagsInput] = useState("")
  const [areaInput, setAreaInput] = useState("")
  const [noteInput, setNoteInput] = useState("")

  const { data, isLoading } = useGreenDrive(driveId)
  const updateMutation = useUpdateDrive()
  const drive = data?.data

  const coverPhoto = drive?.photos?.find((p) => p.type === "after" || p.type === "gallery")?.url || drive?.photos?.[0]?.url

  const openResultsModal = (mode: "complete" | "edit") => {
    setRegisteredInput(String(drive?.registered_count ?? 0))
    setCheckedInInput(String(drive?.checked_in_count ?? 0))
    setBagsInput(drive?.results?.bags_collected != null ? String(drive.results.bags_collected) : "")
    setAreaInput(drive?.results?.area_cleared || "")
    setNoteInput(drive?.results?.volunteer_note || "")
    setResultsModalMode(mode)
  }

  const submitResultsModal = async () => {
    if (!resultsModalMode || !drive) return
    // A blank count goes back to the automatic participant count
    const registered = registeredInput.trim() === "" ? null : Number(registeredInput.trim())
    const checkedIn = checkedInInput.trim() === "" ? null : Number(checkedInInput.trim())
    for (const [label, count] of [["Registered", registered], ["Checked in", checkedIn]] as const) {
      if (count !== null && (!Number.isInteger(count) || count < 0)) {
        showError("Invalid value", `${label} must be a whole number (0 or more).`)
        return
      }
    }
    const parsedBags = bagsInput.trim() === "" ? 0 : Number(bagsInput.trim())
    if (!Number.isFinite(parsedBags) || parsedBags < 0 || !Number.isInteger(parsedBags)) {
      showError("Invalid value", "Bags of waste must be a whole number (0 or more).")
      return
    }
    const results = {
      bags_collected: parsedBags,
      area_cleared: areaInput.trim(),
      volunteer_note: noteInput.trim(),
    }
    // Only send counts that were edited, so untouched ones keep updating automatically
    const manualCounts = {
      ...(registered !== drive.registered_count ? { registered } : {}),
      ...(checkedIn !== drive.checked_in_count ? { checked_in: checkedIn } : {}),
    }
    const countsChanged = Object.keys(manualCounts).length > 0
    const resultsChanged =
      results.bags_collected !== (drive.results?.bags_collected ?? 0) ||
      results.area_cleared !== (drive.results?.area_cleared ?? "") ||
      results.volunteer_note !== (drive.results?.volunteer_note ?? "")
    // Sending results publishes them in the app, so a counts-only edit leaves them out
    const sendResults = resultsModalMode === "complete" || resultsChanged || !countsChanged
    try {
      await updateMutation.mutateAsync({
        id: driveId,
        data: {
          ...(resultsModalMode === "complete" ? { status: "completed" as const } : {}),
          ...(sendResults ? { results } : {}),
          ...(countsChanged ? { manual_counts: manualCounts } : {}),
        },
      })
      success(resultsModalMode === "complete" ? "Drive marked as completed" : "Drive results updated")
      setResultsModalMode(null)
    } catch (err) {
      showError("Action failed", getErrorMessage(err, "Unable to update drive."))
    }
  }

  return (
    <div className="flex h-screen flex-col">
      <TopBar />
      <div className="flex-1 overflow-y-auto bg-gray-50 pt-[100px] pr-8 pb-8 pl-0">
        <div className="mb-5 flex items-center justify-between">
          <BreadcrumbTrail
            items={[
              { label: "Clean Green Keralam", onClick: () => navigate("/green-kerala/overview") },
              { label: "Drives", onClick: () => navigate("/green-kerala/drives") },
              { label: drive?.name || "Drive" },
            ]}
          />
          {drive && drive.status !== "cancelled" && (
            <div className="flex items-center gap-2">
              {drive.display_status === "needs_results" && (
                <Button
                  onClick={() => openResultsModal("complete")}
                  className="flex items-center gap-1.5 rounded-full bg-[#2AA65A] px-4 text-xs text-white hover:bg-[#23904D]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Mark completed
                </Button>
              )}
              <Button
                onClick={() => navigate(`/green-kerala/drives/${drive._id}/edit`)}
                className="flex items-center gap-1.5 rounded-full bg-black px-4 text-xs text-white hover:bg-gray-800"
              >
                <PenLine className="h-3.5 w-3.5" />
                Edit
              </Button>
            </div>
          )}
        </div>

        {isLoading ? (
          <Panel className="p-12 text-center text-sm text-[#9C9C9C]">Loading drive...</Panel>
        ) : !drive ? (
          <Panel className="p-12 text-center text-sm text-[#9C9C9C]">Drive not found.</Panel>
        ) : (
          <Panel className="px-6 py-5">
            <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="flex gap-4 rounded-2xl bg-[#F5F5F5] p-3">
                {coverPhoto ? (
                  <img src={coverPhoto} alt="" className="h-28 w-40 shrink-0 rounded-xl object-cover" />
                ) : (
                  <div className="flex h-28 w-40 shrink-0 items-center justify-center rounded-xl bg-[#E8EEF7]">
                    <ImageIcon className="h-6 w-6 text-[#8FA3C7]" />
                  </div>
                )}
                <div className="py-1">
                  <DriveStatusPill status={drive.display_status} />
                  <h2 className="mt-2 text-base font-semibold text-[#161616]">{drive.name}</h2>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-[#303030]">
                    <MapPin className="h-3.5 w-3.5" />
                    {[drive.spot?.name, drive.spot?.district?.name].filter(Boolean).join(", ")}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-[#303030]">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {formatDriveSchedule(drive.start_at, drive.end_at)}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-[#F5F5F5] p-4">
                <p className="mb-3 text-xs text-[#9C9C9C]">Drive Coordinators</p>
                {drive.coordinators.length ? (
                  <div className="space-y-3">
                    {drive.coordinators.map((c, index) => (
                      <div key={c._id} className="flex items-center gap-3">
                        <InitialsBadge name={c.name} image={c.image} size="sm" rounded="circle" soft />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium text-[#161616]">{c.name}</p>
                          <p className="text-[11px] text-[#9C9C9C]">
                            {index === 0 ? "Organiser" : "Volunteer lead"}
                            {c.phone ? ` · ${c.phone}` : ""}
                          </p>
                        </div>
                        <Eye className="h-4 w-4 text-[#9C9C9C]" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#9C9C9C]">No coordinators assigned.</p>
                )}
              </div>
            </div>

            <div className="mb-5">
              <p className="mb-2 text-xs text-[#9C9C9C]">Organised by</p>
              <div className="flex items-center gap-3">
                <InitialsBadge name={organiserName(drive)} image={drive.community?.logo} rounded="circle" />
                <div>
                  <p className="text-xs font-medium text-[#161616]">{organiserName(drive)}</p>
                  <p className="text-[11px] text-[#9C9C9C]">
                    {drive.community
                      ? [drive.community.category, drive.community.is_green_partner && "Clean Green Keralam partner"].filter(Boolean).join(" · ")
                      : "Clean Green Keralam team"}
                  </p>
                </div>
              </div>
            </div>

            <div className="mb-5">
              <p className="mb-1 text-xs text-[#9C9C9C]">About Drive</p>
              <p className="text-xs text-[#303030]">{drive.about || "—"}</p>
            </div>

            <div className="mb-5">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs text-[#9C9C9C]">Results</p>
                {drive.status !== "cancelled" && (
                  <button
                    type="button"
                    onClick={() => openResultsModal("edit")}
                    className="flex items-center gap-1 text-xs font-medium text-[#161616] hover:underline"
                  >
                    <PenLine className="h-3 w-3" />
                    Update results
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-3">
                <div className="w-40 rounded-xl border border-[#ECECEC] px-4 py-3">
                  <p className="text-xl font-semibold text-[#161616]">{drive.registered_count}</p>
                  <p className="text-[11px] text-[#9C9C9C]">registered</p>
                </div>
                <div className="w-40 rounded-xl border border-[#ECECEC] px-4 py-3">
                  <p className="text-xl font-semibold text-[#161616]">{drive.checked_in_count}</p>
                  <p className="text-[11px] text-[#9C9C9C]">checked in</p>
                </div>
                {(drive.results?.published_at ||
                  (drive.results?.bags_collected ?? 0) > 0 ||
                  Boolean(drive.results?.area_cleared)) && (
                  <>
                    <div className="w-40 rounded-xl border border-[#ECECEC] px-4 py-3">
                      <p className="text-xl font-semibold text-[#161616]">{drive.results?.bags_collected ?? 0}</p>
                      <p className="text-[11px] text-[#9C9C9C]">bags of waste</p>
                    </div>
                    <div className="w-40 rounded-xl border border-[#ECECEC] px-4 py-3">
                      <p className="text-xl font-semibold text-[#161616]">{drive.results?.area_cleared || "—"}</p>
                      <p className="text-[11px] text-[#9C9C9C]">area cleared</p>
                    </div>
                  </>
                )}
                {drive.results?.volunteer_note && (
                  <div className="min-w-40 max-w-sm rounded-xl border border-[#ECECEC] px-4 py-3">
                    <p
                      className={`whitespace-pre-line break-words text-[#161616] ${
                        drive.results.volunteer_note.length <= 12 ? "text-xl font-semibold" : "text-xs font-medium"
                      }`}
                    >
                      {drive.results.volunteer_note}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#9C9C9C]">note for volunteers</p>
                  </div>
                )}
              </div>
            </div>

            {drive.report_url && (
              <div className="mb-5">
                <p className="mb-2 text-xs text-[#9C9C9C]">Documents</p>
                <a
                  href={drive.report_url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-xl bg-[#F5F5F5] px-4 py-3 text-xs text-[#303030] hover:bg-gray-100"
                >
                  <span>Drive report · {drive.name}</span>
                  <Download className="h-4 w-4 text-[#9C9C9C]" />
                </a>
              </div>
            )}

            <UnderlineTabs
              className="mb-2"
              value={tab}
              onChange={setTab}
              tabs={[
                { value: "participants", label: "Participants list" },
                { value: "photos", label: "Photos" },
              ]}
            />

            {tab === "participants" ? (
              <ParticipantsTab drive={drive} onError={showError} />
            ) : (
              <div className="pt-4">
                <PhotosTab drive={drive} onSuccess={(t) => success(t)} onError={showError} />
              </div>
            )}
          </Panel>
        )}
      </div>

      {resultsModalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-full w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-gray-900">
              {resultsModalMode === "complete" ? "Mark drive as completed" : "Update drive results"}
            </h2>
            <p className="mt-1 text-xs text-[#6B7076]">
              {resultsModalMode === "complete"
                ? `Close "${drive?.name}" with ${drive?.checked_in_count ?? 0} volunteers checked in.`
                : `Update counts and impact metrics for "${drive?.name}".`}
            </p>

            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#161616]">Registered</label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    className={fieldClass}
                    placeholder="Automatic"
                    value={registeredInput}
                    onChange={(e) => setRegisteredInput(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#161616]">Checked in</label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    className={fieldClass}
                    placeholder="Automatic"
                    value={checkedInInput}
                    onChange={(e) => setCheckedInInput(e.target.value)}
                  />
                </div>
              </div>
              <p className="text-[11px] text-[#9C9C9C]">
                An edited count stays fixed. Clear the field to go back to the automatic count.
              </p>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#161616]">Bags of waste</label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  className={fieldClass}
                  placeholder="e.g. 86"
                  value={bagsInput}
                  onChange={(e) => setBagsInput(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#161616]">Area cleared</label>
                <input
                  type="text"
                  className={fieldClass}
                  placeholder="e.g. 600 m"
                  value={areaInput}
                  onChange={(e) => setAreaInput(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#161616]">
                  Note for volunteers <span className="font-normal text-[#8FA3C7]">· optional</span>
                </label>
                <textarea
                  rows={3}
                  className={fieldClass}
                  placeholder="Share a short thank-you note..."
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                />
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <Button
                variant="outline"
                onClick={() => setResultsModalMode(null)}
                disabled={updateMutation.isPending}
                className="flex-1 rounded-full border-gray-300 bg-gray-100 text-xs text-gray-700 hover:bg-gray-200"
              >
                Cancel
              </Button>
              <Button
                onClick={submitResultsModal}
                disabled={updateMutation.isPending}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-black text-xs text-white hover:bg-gray-800"
              >
                {updateMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {resultsModalMode === "complete" ? "Mark completed" : "Save results"}
              </Button>
            </div>
          </div>
        </div>
      )}

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  )
}
