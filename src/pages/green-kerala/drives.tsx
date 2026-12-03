import { useDeferredValue, useMemo, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { CheckCircle2, Download, Eye, ImageIcon, MoreVertical, PenLine, Plus, XCircle } from "lucide-react"
import { TopBar } from "@/components/custom/top-bar"
import { Button } from "@/components/ui/button"
import { ConfirmationModal } from "@/components/custom/confirmation-modal"
import { DropdownMenu, DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { ToastContainer } from "@/components/ui/toast"
import {
  BreadcrumbTrail,
  EmptyRow,
  FilterDrawer,
  FilterField,
  InitialsBadge,
  Panel,
  StatTile,
  TablePagination,
  TableToolbar,
  UnderlineTabs,
  fieldClass,
  formatSubmitted,
  getErrorMessage,
  selectClass,
  tdClass,
  thClass,
} from "@/components/custom/shared"
import {
  DriveStatusPill,
  RequestStatusPill,
  ReviewDriveModal,
  formatDriveDay,
  organiserName,
  volunteersLabel,
} from "@/components/custom/greenKerala"
import { useToast } from "@/hooks/useToast"
import { useSimpleDistricts } from "@/hooks/useDistricts"
import { useCommunities } from "@/hooks/useCommunities"
import {
  useDriveRequests,
  useDriveStats,
  useGreenDrives,
  useReviewDriveRequest,
  useUpdateDrive,
} from "@/hooks/useGreenKerala"
import { greenKeralaService } from "@/services/greenKeralaService"
import type { GreenDrive } from "@/types/green-kerala"

type DrivesTab = "drives" | "requests"

interface Filters {
  status: string
  district: string
  community: string
  date: string
}

const EMPTY_FILTERS: Filters = { status: "", district: "", community: "", date: "" }

function DriveThumb({ drive }: { drive: GreenDrive }) {
  const photo = drive.photos?.find((p) => p.type !== "spot")?.url || drive.photos?.[0]?.url
  return photo ? (
    <img src={photo} alt="" className="h-9 w-9 shrink-0 rounded-lg object-cover" />
  ) : (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E8EEF7]">
      <ImageIcon className="h-4 w-4 text-[#8FA3C7]" />
    </div>
  )
}

export function DrivesPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab: DrivesTab = searchParams.get("tab") === "requests" ? "requests" : "drives"

  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS)
  const [draftFilters, setDraftFilters] = useState<Filters>(EMPTY_FILTERS)
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [selected, setSelected] = useState<GreenDrive | null>(null)
  const [reviewMode, setReviewMode] = useState<"approve" | "reject" | null>(null)
  const [isCancelOpen, setIsCancelOpen] = useState(false)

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

  const drivesQuery = useGreenDrives(params, tab === "drives")
  const requestsQuery = useDriveRequests(params, tab === "requests")
  const { data: statsResponse } = useDriveStats()
  const { data: districtsResponse } = useSimpleDistricts()
  const { data: communitiesResponse } = useCommunities({ view: "all", status: "active", limit: 100 })
  const reviewMutation = useReviewDriveRequest()
  const updateMutation = useUpdateDrive()

  const activeQuery = tab === "drives" ? drivesQuery : requestsQuery
  const drives = activeQuery.data?.data || []
  const totalCount = activeQuery.data?.total_count || 0
  const stats = statsResponse?.data
  const districts: { _id: string; name: string }[] = districtsResponse?.data || []
  const communities = communitiesResponse?.data || []
  const activeFilterCount = Object.values(filters).filter(Boolean).length

  const switchTab = (next: DrivesTab) => {
    setSearchParams(next === "requests" ? { tab: "requests" } : {})
    setPage(1)
    setFilters(EMPTY_FILTERS)
  }

  const openDrive = (drive: GreenDrive) =>
    navigate(tab === "requests" ? `/green-kerala/requests/${drive._id}` : `/green-kerala/drives/${drive._id}`)

  const downloadReport = async (drive: GreenDrive) => {
    try {
      await greenKeralaService.downloadParticipants(
        drive._id,
        `drive-report-${drive.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`
      )
    } catch (err) {
      showError("Download failed", getErrorMessage(err, "Unable to download report."))
    }
  }

  const handleReview = async (reason?: string) => {
    if (!selected || !reviewMode) return
    try {
      await reviewMutation.mutateAsync({ id: selected._id, action: reviewMode, rejection_reason: reason })
      success(reviewMode === "approve" ? "Drive published" : "Drive rejected", selected.name)
      setReviewMode(null)
      setSelected(null)
    } catch (err) {
      showError("Action failed", getErrorMessage(err, "Unable to review request."))
    }
  }

  const handleCancelDrive = async () => {
    if (!selected) return
    try {
      await updateMutation.mutateAsync({ id: selected._id, data: { status: "cancelled" } })
      success("Drive cancelled", selected.name)
      setIsCancelOpen(false)
      setSelected(null)
    } catch (err) {
      showError("Action failed", getErrorMessage(err, "Unable to cancel drive."))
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
              { label: "Drives", onClick: tab === "requests" ? () => switchTab("drives") : undefined },
              ...(tab === "requests" ? [{ label: "Drive requests" }] : []),
            ]}
          />
          <Button
            onClick={() => navigate("/green-kerala/drives/new")}
            className="flex items-center gap-2 rounded-full bg-black px-5 text-xs text-white hover:bg-gray-800"
          >
            <Plus className="h-4 w-4" />
            Add New Drive
          </Button>
        </div>

        <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatTile label="Upcoming" value={stats?.upcoming ?? 0} />
          <StatTile label="Live now" value={stats?.live ?? 0} />
          <StatTile label="Completed" value={stats?.completed ?? 0} change={stats?.completed_change} />
          <StatTile label="Requests waiting" value={stats?.requests_waiting ?? 0} />
        </div>

        <Panel>
          <div className="px-5 pt-4">
            <UnderlineTabs
              value={tab}
              onChange={switchTab}
              tabs={[
                { value: "drives", label: "Drives" },
                { value: "requests", label: "Drive requests", count: stats?.requests_waiting },
              ]}
            />
          </div>

          <TableToolbar
            search={search}
            onSearchChange={(value) => {
              setSearch(value)
              setPage(1)
            }}
            placeholder={tab === "requests" ? "Search requests" : "Search drives"}
            activeFilters={activeFilterCount}
            onFilterClick={() => {
              setDraftFilters(filters)
              setIsFilterOpen(true)
            }}
          />

          <div className="overflow-x-auto px-2 pt-2">
            <table className="w-full min-w-[980px]">
              <thead>
                {tab === "drives" ? (
                  <tr className="border-b border-[#F1F1F1]">
                    <th className={thClass}>Drive</th>
                    <th className={thClass}>Organised by</th>
                    <th className={thClass}>District</th>
                    <th className={thClass}>Date</th>
                    <th className={thClass}>Volunteers</th>
                    <th className={thClass}>Status</th>
                    <th className={`${thClass} text-right`}>Actions</th>
                  </tr>
                ) : (
                  <tr className="border-b border-[#F1F1F1]">
                    <th className={thClass}>Spot</th>
                    <th className={thClass}>Community</th>
                    <th className={thClass}>District</th>
                    <th className={thClass}>Drive date</th>
                    <th className={thClass}>Expected people</th>
                    <th className={thClass}>Submitted</th>
                    <th className={thClass}>Status</th>
                    <th className={`${thClass} text-right`}>Actions</th>
                  </tr>
                )}
              </thead>
              <tbody>
                {activeQuery.isLoading ? (
                  <EmptyRow colSpan={8}>Loading...</EmptyRow>
                ) : drives.length === 0 ? (
                  <EmptyRow colSpan={8}>{tab === "requests" ? "No drive requests found." : "No drives found."}</EmptyRow>
                ) : (
                  drives.map((drive) => (
                    <tr
                      key={drive._id}
                      onClick={() => openDrive(drive)}
                      className="cursor-pointer border-b border-[#F5F5F5] last:border-0 hover:bg-[#FAFAFA]"
                    >
                      <td className={tdClass}>
                        <div className="flex items-center gap-3">
                          <DriveThumb drive={drive} />
                          <span className="font-medium text-[#161616]">
                            {tab === "requests" ? drive.spot?.name || drive.name : drive.name}
                          </span>
                        </div>
                      </td>
                      <td className={tdClass}>
                        <div className="flex items-center gap-2">
                          <InitialsBadge name={organiserName(drive)} image={drive.community?.logo} size="sm" />
                          <span className="max-w-[180px] truncate">{organiserName(drive)}</span>
                        </div>
                      </td>
                      <td className={tdClass}>{drive.spot?.district?.name || "—"}</td>
                      {tab === "drives" ? (
                        <>
                          <td className={tdClass}>
                            {formatDriveDay(drive.start_at, drive.display_status === "live" ? drive.end_at : undefined)}
                          </td>
                          <td className={tdClass}>{volunteersLabel(drive)}</td>
                          <td className={tdClass}>
                            <DriveStatusPill status={drive.display_status} />
                          </td>
                        </>
                      ) : (
                        <>
                          <td className={tdClass}>{formatDriveDay(drive.start_at)}</td>
                          <td className={tdClass}>{drive.expected_people || "—"}</td>
                          <td className={tdClass}>{formatSubmitted(drive.createdAt)}</td>
                          <td className={tdClass}>
                            <RequestStatusPill status={drive.request_status || "pending"} />
                          </td>
                        </>
                      )}
                      <td className={`${tdClass} text-right`} onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => openDrive(drive)}
                            className="rounded-full p-1.5 text-[#737373] hover:bg-gray-100"
                            title="View"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {(tab === "drives" || drive.request_status === "pending") && (
                            <DropdownMenu
                              trigger={
                                <span className="flex rounded-full p-1.5 text-[#737373] hover:bg-gray-100">
                                  <MoreVertical className="h-4 w-4" />
                                </span>
                              }
                            >
                              {tab === "drives" ? (
                                <>
                                  <DropdownMenuItem className="text-xs" onClick={() => openDrive(drive)}>
                                    <Eye className="h-3.5 w-3.5" /> View drive
                                  </DropdownMenuItem>
                                  <DropdownMenuItem className="text-xs" onClick={() => navigate(`/green-kerala/drives/${drive._id}/edit`)}>
                                    <PenLine className="h-3.5 w-3.5" /> Edit drive
                                  </DropdownMenuItem>
                                  <DropdownMenuItem className="text-xs" onClick={() => downloadReport(drive)}>
                                    <Download className="h-3.5 w-3.5" /> Download report
                                  </DropdownMenuItem>
                                  {drive.status === "scheduled" && (
                                    <DropdownMenuItem
                                      className="text-xs text-red-600"
                                      onClick={() => {
                                        setSelected(drive)
                                        setIsCancelOpen(true)
                                      }}
                                    >
                                      <XCircle className="h-3.5 w-3.5" /> Cancel drive
                                    </DropdownMenuItem>
                                  )}
                                </>
                              ) : (
                                <>
                                  <DropdownMenuItem
                                    className="text-xs"
                                    onClick={() => {
                                      setSelected(drive)
                                      setReviewMode("approve")
                                    }}
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    className="text-xs"
                                    onClick={() => {
                                      setSelected(drive)
                                      setReviewMode("reject")
                                    }}
                                  >
                                    <XCircle className="h-3.5 w-3.5" /> Reject
                                  </DropdownMenuItem>
                                </>
                              )}
                            </DropdownMenu>
                          )}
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
            totalCount={totalCount}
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
            {tab === "drives" ? (
              <>
                <option value="upcoming">Upcoming</option>
                <option value="live">Live</option>
                <option value="needs_results">Needs results</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </>
            ) : (
              <>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </>
            )}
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
        <FilterField label="Community">
          <select
            value={draftFilters.community}
            onChange={(e) => setDraftFilters((f) => ({ ...f, community: e.target.value }))}
            className={selectClass}
          >
            <option value="">Select</option>
            {tab === "drives" && <option value="24connect">24 Connect</option>}
            {communities.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </FilterField>
        <FilterField label="Date">
          <input
            type="date"
            value={draftFilters.date}
            onChange={(e) => setDraftFilters((f) => ({ ...f, date: e.target.value }))}
            className={fieldClass}
          />
        </FilterField>
      </FilterDrawer>

      <ReviewDriveModal
        mode={reviewMode}
        drive={selected}
        isLoading={reviewMutation.isPending}
        onClose={() => {
          setReviewMode(null)
          setSelected(null)
        }}
        onConfirm={handleReview}
      />

      <ConfirmationModal
        isOpen={isCancelOpen}
        onClose={() => {
          setIsCancelOpen(false)
          setSelected(null)
        }}
        onConfirm={handleCancelDrive}
        title="Cancel drive"
        message={`Cancel "${selected?.name}"? Registered volunteers will see it as cancelled.`}
        confirmText={updateMutation.isPending ? "Cancelling..." : "Cancel drive"}
        cancelText="Keep drive"
        disabled={updateMutation.isPending}
      />

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  )
}
