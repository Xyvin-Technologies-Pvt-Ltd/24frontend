import { useDeferredValue, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { CheckCircle2, Eye, ImageIcon, MapPin, MoreVertical, Trash2, User, XCircle } from "lucide-react"
import { TopBar } from "@/components/custom/top-bar"
import { ConfirmationModal } from "@/components/custom/confirmation-modal"
import { DropdownMenu, DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { ToastContainer } from "@/components/ui/toast"
import {
  BreadcrumbTrail,
  EmptyRow,
  FilterDrawer,
  FilterField,
  InfoLine,
  Panel,
  StatusPill,
  TablePagination,
  TableToolbar,
  fieldClass,
  formatSubmitted,
  getErrorMessage,
  selectClass,
  tdClass,
  thClass,
} from "@/components/custom/shared"
import { useToast } from "@/hooks/useToast"
import { useSimpleDistricts } from "@/hooks/useDistricts"
import { useDeleteSpotReport, useReviewSpotReport, useSpotReports } from "@/hooks/useGreenKerala"
import type { SpotReport, SpotReportStatus } from "@/types/green-kerala"

function SpotStatusPill({ status }: { status: SpotReportStatus }) {
  if (status === "approved") return <StatusPill tone="green">Approved</StatusPill>
  if (status === "rejected") return <StatusPill tone="red">Rejected</StatusPill>
  if (status === "resolved") return <StatusPill tone="blue">Cleaned</StatusPill>
  return <StatusPill tone="orange">Pending</StatusPill>
}

interface Filters {
  status: string
  district: string
  start_date: string
  end_date: string
}

const EMPTY_FILTERS: Filters = { status: "", district: "", start_date: "", end_date: "" }

function SpotThumb({ report }: { report: SpotReport }) {
  return report.photos?.[0] ? (
    <img src={report.photos[0]} alt="" className="h-9 w-9 shrink-0 rounded-lg object-cover" />
  ) : (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F3EBDD]">
      <ImageIcon className="h-4 w-4 text-[#C9B48F]" />
    </div>
  )
}

export function SpotReportsPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS)
  const [draftFilters, setDraftFilters] = useState<Filters>(EMPTY_FILTERS)
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [viewing, setViewing] = useState<SpotReport | null>(null)
  const [deleting, setDeleting] = useState<SpotReport | null>(null)
  const [rejecting, setRejecting] = useState<SpotReport | null>(null)
  const [rejectReason, setRejectReason] = useState("")
  const deferredSearch = useDeferredValue(search)
  const { toasts, removeToast, success, error: showError } = useToast()

  const params = useMemo(
    () => ({
      page_no: page,
      limit: rowsPerPage,
      ...(deferredSearch.trim() ? { search: deferredSearch.trim() } : {}),
      ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
    }),
    [page, rowsPerPage, deferredSearch, filters]
  )

  const { data, isLoading } = useSpotReports(params)
  const { data: districtsResponse } = useSimpleDistricts()
  const deleteMutation = useDeleteSpotReport()
  const reviewMutation = useReviewSpotReport()
  const reports = data?.data || []
  const districts: { _id: string; name: string }[] = districtsResponse?.data || []

  const handleReview = async (report: SpotReport, status: "approved" | "rejected", reason?: string) => {
    try {
      await reviewMutation.mutateAsync({ id: report._id, status, rejection_reason: reason })
      success(status === "approved" ? "Report approved" : "Report rejected", report.spot_name)
      setRejecting(null)
      setViewing(null)
    } catch (err) {
      showError("Action failed", getErrorMessage(err, "Unable to review report."))
    }
  }

  const handleDelete = async () => {
    if (!deleting) return
    try {
      await deleteMutation.mutateAsync(deleting._id)
      success("Report deleted", deleting.spot_name)
      setDeleting(null)
      if (viewing?._id === deleting._id) setViewing(null)
    } catch (err) {
      showError("Delete failed", getErrorMessage(err, "Unable to delete report."))
    }
  }

  return (
    <div className="flex h-screen flex-col">
      <TopBar />
      <div className="flex-1 overflow-y-auto bg-gray-50 pt-[100px] pr-8 pb-8 pl-0">
        <div className="mb-5">
          <BreadcrumbTrail
            items={[
              { label: "Clean Green Keralam", onClick: () => navigate("/green-kerala/overview") },
              { label: "Spot Reports" },
            ]}
          />
        </div>

        <Panel>
          <TableToolbar
            search={search}
            onSearchChange={(value) => {
              setSearch(value)
              setPage(1)
            }}
            placeholder="Search reports"
            activeFilters={Object.values(filters).filter(Boolean).length}
            onFilterClick={() => {
              setDraftFilters(filters)
              setIsFilterOpen(true)
            }}
          />

          <div className="overflow-x-auto px-2 pt-2">
            <table className="w-full min-w-[820px]">
              <thead>
                <tr className="border-b border-[#F1F1F1]">
                  <th className={thClass}>Spot</th>
                  <th className={thClass}>What's there</th>
                  <th className={thClass}>Reported by</th>
                  <th className={thClass}>When</th>
                  <th className={thClass}>Status</th>
                  <th className={`${thClass} text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <EmptyRow colSpan={6}>Loading reports...</EmptyRow>
                ) : reports.length === 0 ? (
                  <EmptyRow colSpan={6}>No spot reports yet.</EmptyRow>
                ) : (
                  reports.map((report) => (
                    <tr
                      key={report._id}
                      onClick={() => setViewing(report)}
                      className="cursor-pointer border-b border-[#F5F5F5] last:border-0 hover:bg-[#FAFAFA]"
                    >
                      <td className={tdClass}>
                        <div className="flex items-center gap-3">
                          <SpotThumb report={report} />
                          <div className="min-w-0">
                            <p className="max-w-[220px] truncate font-medium text-[#161616]">{report.spot_name}</p>
                            <p className="text-[11px] text-[#9C9C9C]">{report.district?.name || "—"}</p>
                          </div>
                        </div>
                      </td>
                      <td className={tdClass}>{report.waste_type || "—"}</td>
                      <td className={tdClass}>{report.reported_by?.name || "—"}</td>
                      <td className={tdClass}>{formatSubmitted(report.createdAt)}</td>
                      <td className={tdClass}><SpotStatusPill status={report.status} /></td>
                      <td className={`${tdClass} text-right`} onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => setViewing(report)} className="rounded-full p-1.5 text-[#737373] hover:bg-gray-100" title="View report">
                            <Eye className="h-4 w-4" />
                          </button>
                          <DropdownMenu
                            trigger={
                              <span className="flex rounded-full p-1.5 text-[#737373] hover:bg-gray-100">
                                <MoreVertical className="h-4 w-4" />
                              </span>
                            }
                          >
                            <DropdownMenuItem className="text-xs" onClick={() => setViewing(report)}>
                              <Eye className="h-3.5 w-3.5" /> View report
                            </DropdownMenuItem>
                            {report.status === "pending" && (
                              <>
                                <DropdownMenuItem className="text-xs" onClick={() => handleReview(report, "approved")}>
                                  <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  className="text-xs"
                                  onClick={() => {
                                    setRejectReason("")
                                    setRejecting(report)
                                  }}
                                >
                                  <XCircle className="h-3.5 w-3.5" /> Reject
                                </DropdownMenuItem>
                              </>
                            )}
                            <DropdownMenuItem className="text-xs text-red-600" onClick={() => setDeleting(report)}>
                              <Trash2 className="h-3.5 w-3.5" /> Delete report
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

          <TablePagination
            page={page}
            rowsPerPage={rowsPerPage}
            totalCount={data?.total_count || 0}
            onPageChange={setPage}
            onRowsPerPageChange={setRowsPerPage}
          />
        </Panel>
      </div>

      <FilterDrawer
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        onReset={() => {
          setDraftFilters(EMPTY_FILTERS)
          setFilters(EMPTY_FILTERS)
          setPage(1)
          setIsFilterOpen(false)
        }}
        onApply={() => {
          setFilters(draftFilters)
          setPage(1)
          setIsFilterOpen(false)
        }}
      >
        <FilterField label="Status">
          <select
            value={draftFilters.status}
            onChange={(e) => setDraftFilters((f) => ({ ...f, status: e.target.value }))}
            className={selectClass}
          >
            <option value="">Select</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="resolved">Cleaned</option>
          </select>
        </FilterField>
        <FilterField label="District">
          <select
            value={draftFilters.district}
            onChange={(e) => setDraftFilters((f) => ({ ...f, district: e.target.value }))}
            className={selectClass}
          >
            <option value="">Select</option>
            {districts.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name}
              </option>
            ))}
          </select>
        </FilterField>
        <FilterField label="From">
          <input
            type="date"
            value={draftFilters.start_date}
            onChange={(e) => setDraftFilters((f) => ({ ...f, start_date: e.target.value }))}
            className={fieldClass}
          />
        </FilterField>
        <FilterField label="To">
          <input
            type="date"
            value={draftFilters.end_date}
            onChange={(e) => setDraftFilters((f) => ({ ...f, end_date: e.target.value }))}
            className={fieldClass}
          />
        </FilterField>
      </FilterDrawer>

      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setViewing(null)}>
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-[#161616]">{viewing.spot_name}</h2>
              <SpotStatusPill status={viewing.status} />
            </div>
            <p className="mb-4 text-xs text-[#9C9C9C]">{viewing.waste_type || "Spot report"}</p>
            {viewing.photos?.length ? (
              <div className="mb-4 grid grid-cols-3 gap-2">
                {viewing.photos.map((url) => (
                  <a key={url} href={url} target="_blank" rel="noreferrer">
                    <img src={url} alt="" className="h-24 w-full rounded-lg object-cover" />
                  </a>
                ))}
              </div>
            ) : null}
            {viewing.description && <p className="mb-4 text-xs text-[#303030]">{viewing.description}</p>}
            <div className="space-y-2">
              <InfoLine icon={<MapPin className="h-3.5 w-3.5" />}>
                {[viewing.address, viewing.district?.name].filter(Boolean).join(", ") || "—"}
                {viewing.latitude != null && viewing.longitude != null && (
                  <a
                    className="ml-2 text-[#3B82C4] underline"
                    href={`https://www.google.com/maps?q=${viewing.latitude},${viewing.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open map
                  </a>
                )}
              </InfoLine>
              <InfoLine icon={<User className="h-3.5 w-3.5" />}>
                {viewing.reported_by?.name || "—"}
                {viewing.reported_by?.phone ? ` · ${viewing.reported_by.phone}` : ""} · {formatSubmitted(viewing.createdAt)}
              </InfoLine>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setDeleting(viewing)} className="rounded-full px-4 py-2 text-xs text-red-600 hover:bg-red-50">
                Delete report
              </button>
              {viewing.status === "pending" && (
                <>
                  <button
                    onClick={() => {
                      setRejectReason("")
                      setRejecting(viewing)
                    }}
                    className="rounded-full bg-gray-100 px-4 py-2 text-xs text-[#303030] hover:bg-gray-200"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => handleReview(viewing, "approved")}
                    disabled={reviewMutation.isPending}
                    className="rounded-full bg-[#2AA65A] px-4 py-2 text-xs text-white hover:bg-[#23904D]"
                  >
                    Approve
                  </button>
                </>
              )}
              <button
                onClick={() => navigate("/green-kerala/drives/new")}
                className="rounded-full bg-black px-4 py-2 text-xs text-white hover:bg-gray-800"
              >
                Plan a drive here
              </button>
            </div>
          </div>
        </div>
      )}

      {rejecting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-base font-semibold text-gray-900">Reject this report?</h2>
            <p className="mt-1 text-xs text-[#8FA3C7]">{rejecting.spot_name}</p>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Tell the reporter why (optional)"
              className={`${fieldClass} mt-4`}
            />
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setRejecting(null)} className="rounded-full bg-gray-100 px-5 py-2 text-xs text-gray-700 hover:bg-gray-200">
                Cancel
              </button>
              <button
                onClick={() => handleReview(rejecting, "rejected", rejectReason.trim())}
                disabled={reviewMutation.isPending}
                className="rounded-full bg-[#F0383E] px-5 py-2 text-xs text-white hover:bg-red-600"
              >
                Reject
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmationModal
        isOpen={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete report"
        message={`Delete the report for "${deleting?.spot_name}"?`}
        confirmText={deleteMutation.isPending ? "Deleting..." : "Delete"}
        disabled={deleteMutation.isPending}
      />

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  )
}
