import { useDeferredValue, useState } from "react"
import { useNavigate } from "react-router-dom"
import { CheckCircle2, Eye, EyeOff, MoreVertical, PauseCircle, Trash2 } from "lucide-react"
import { DropdownMenu, DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { ConfirmationModal } from "@/components/custom/confirmation-modal"
import {
  EmptyRow,
  FilterDrawer,
  FilterField,
  TablePagination,
  TableToolbar,
  getErrorMessage,
  selectClass,
  tdClass,
  thClass,
} from "@/components/custom/shared"
import { ReportStatusPill, ReportTypeChip } from "./community-status"
import { SuspendCommunityModal, ViewPostModal } from "./moderation-modals"
import { useCommunityReports, useResolveReport } from "@/hooks/useCommunities"
import type { CommunityReport, ReportAction } from "@/types/community"

interface ToastFns {
  success: (title: string, message?: string) => void
  showError: (title: string, message?: string) => void
}

const ACTION_COPY: Record<Exclude<ReportAction, "suspend_community">, { title: string; message: (r: CommunityReport) => string; cta: string; done: string }> = {
  keep: {
    title: "Keep it",
    message: () => "Close this report without taking action? A new report will open it again.",
    cta: "Keep",
    done: "Report closed",
  },
  remove: {
    title: "Remove",
    message: (r) =>
      r.target_type === "community"
        ? `Remove "${r.community?.name}"? It will disappear for all members.`
        : `Remove this ${r.target_type}? Members will no longer see it.`,
    cta: "Remove",
    done: "Removed",
  },
  hide_community: {
    title: "Hide community",
    message: (r) => `Hide "${r.community?.name}" from search? Members can still open it.`,
    cta: "Hide",
    done: "Community hidden",
  },
}

export function CommunityReportsTab({ success, showError }: ToastFns) {
  const navigate = useNavigate()
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [filters, setFilters] = useState({ status: "", type: "" })
  const [draft, setDraft] = useState(filters)
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [pending, setPending] = useState<{ report: CommunityReport; action: Exclude<ReportAction, "suspend_community"> } | null>(null)
  const [suspending, setSuspending] = useState<CommunityReport | null>(null)
  const [viewing, setViewing] = useState<CommunityReport | null>(null)
  const deferredSearch = useDeferredValue(search)

  const { data, isLoading } = useCommunityReports({
    page_no: page,
    limit: rowsPerPage,
    ...(deferredSearch.trim() ? { search: deferredSearch.trim() } : {}),
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.type ? { type: filters.type } : {}),
  })
  const resolveMutation = useResolveReport()
  const reports = data?.data || []

  const resolve = async (report: CommunityReport, action: ReportAction, extra: { suspend_reason?: string; suspend_message?: string } = {}) => {
    try {
      await resolveMutation.mutateAsync({ reportId: report._id, action, ...extra })
      success(action === "suspend_community" ? "Community suspended" : ACTION_COPY[action].done)
      setPending(null)
      setSuspending(null)
    } catch (err) {
      showError("Action failed", getErrorMessage(err, "Unable to resolve report."))
    }
  }

  const view = (report: CommunityReport) => {
    if (report.target_type === "community") {
      if (report.community?._id) navigate(`/communities/${report.community._id}`)
    } else {
      setViewing(report)
    }
  }

  return (
    <>
      <TableToolbar
        search={search}
        onSearchChange={(v) => {
          setSearch(v)
          setPage(1)
        }}
        placeholder="Search content"
        activeFilters={Object.values(filters).filter(Boolean).length}
        onFilterClick={() => {
          setDraft(filters)
          setIsFilterOpen(true)
        }}
      />
      <div className="overflow-x-auto px-2 pt-2">
        <table className="w-full min-w-[900px]">
          <thead>
            <tr className="border-b border-[#F1F1F1]">
              <th className={thClass}>Type</th>
              <th className={thClass}>Reported content</th>
              <th className={thClass}>Community</th>
              <th className={thClass}>Top reason</th>
              <th className={thClass}>Reports</th>
              <th className={thClass}>Status</th>
              <th className={`${thClass} text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <EmptyRow colSpan={7}>Loading reports...</EmptyRow>
            ) : reports.length === 0 ? (
              <EmptyRow colSpan={7}>No reports. Members haven't flagged anything.</EmptyRow>
            ) : (
              reports.map((report) => (
                <tr key={report._id} className="border-b border-[#F5F5F5] last:border-0">
                  <td className={tdClass}>
                    <ReportTypeChip type={report.target_type} />
                  </td>
                  <td className={`${tdClass} max-w-[240px]`}>
                    <span className="block truncate" title={report.content_preview}>
                      {report.target_type === "community" ? report.content_preview : `“${report.content_preview}”`}
                    </span>
                  </td>
                  <td className={tdClass}>{report.target_type === "community" ? "—" : report.community?.name || "—"}</td>
                  <td className={tdClass}>{report.top_reason}</td>
                  <td className={tdClass}>{report.report_count}</td>
                  <td className={tdClass}>
                    <ReportStatusPill status={report.status} />
                  </td>
                  <td className={`${tdClass} text-right`}>
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => view(report)} className="rounded-full p-1.5 text-[#737373] hover:bg-gray-100" title="View">
                        <Eye className="h-4 w-4" />
                      </button>
                      {report.status === "open" && (
                        <DropdownMenu
                          className="w-52"
                          trigger={
                            <span className="flex rounded-full p-1.5 text-[#737373] hover:bg-gray-100">
                              <MoreVertical className="h-4 w-4" />
                            </span>
                          }
                        >
                          <DropdownMenuItem className="text-xs" onClick={() => view(report)}>
                            <Eye className="h-3.5 w-3.5" />
                            {report.target_type === "post" ? "View post" : report.target_type === "comment" ? "View comment in post" : "View community"}
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-xs" onClick={() => setPending({ report, action: "keep" })}>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Keep {report.target_type === "community" ? "" : report.target_type} (no action)
                          </DropdownMenuItem>
                          {report.target_type === "community" && (
                            <DropdownMenuItem className="text-xs" onClick={() => setPending({ report, action: "hide_community" })}>
                              <EyeOff className="h-3.5 w-3.5" /> Hide community
                            </DropdownMenuItem>
                          )}
                          {report.target_type !== "community" && (
                            <DropdownMenuItem className="text-xs text-red-600" onClick={() => setPending({ report, action: "remove" })}>
                              <Trash2 className="h-3.5 w-3.5" /> Remove {report.target_type}
                            </DropdownMenuItem>
                          )}
                          {report.target_type !== "comment" && (
                            <DropdownMenuItem className="text-xs text-red-600" onClick={() => setSuspending(report)}>
                              <PauseCircle className="h-3.5 w-3.5" /> Suspend community
                            </DropdownMenuItem>
                          )}
                          {report.target_type === "community" && (
                            <DropdownMenuItem className="text-xs text-red-600" onClick={() => setPending({ report, action: "remove" })}>
                              <Trash2 className="h-3.5 w-3.5" /> Remove community
                            </DropdownMenuItem>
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
        totalCount={data?.total_count || 0}
        onPageChange={setPage}
        onRowsPerPageChange={setRowsPerPage}
      />

      <FilterDrawer
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        onReset={() => {
          setFilters({ status: "", type: "" })
          setPage(1)
          setIsFilterOpen(false)
        }}
        onApply={() => {
          setFilters(draft)
          setPage(1)
          setIsFilterOpen(false)
        }}
      >
        <FilterField label="Type">
          <select value={draft.type} onChange={(e) => setDraft((d) => ({ ...d, type: e.target.value }))} className={selectClass}>
            <option value="">Select</option>
            <option value="post">Post</option>
            <option value="comment">Comment</option>
            <option value="community">Community</option>
          </select>
        </FilterField>
        <FilterField label="Status">
          <select value={draft.status} onChange={(e) => setDraft((d) => ({ ...d, status: e.target.value }))} className={selectClass}>
            <option value="">Select</option>
            <option value="open">Open</option>
            <option value="kept">Kept</option>
            <option value="removed">Removed</option>
            <option value="actioned">Actioned</option>
          </select>
        </FilterField>
      </FilterDrawer>

      {pending && (
        <ConfirmationModal
          isOpen
          onClose={() => setPending(null)}
          onConfirm={() => resolve(pending.report, pending.action)}
          title={ACTION_COPY[pending.action].title}
          message={ACTION_COPY[pending.action].message(pending.report)}
          confirmText={resolveMutation.isPending ? "Please wait..." : ACTION_COPY[pending.action].cta}
          disabled={resolveMutation.isPending}
        />
      )}

      <SuspendCommunityModal
        isOpen={Boolean(suspending)}
        isLoading={resolveMutation.isPending}
        onClose={() => setSuspending(null)}
        onConfirm={({ action, reason, message }) =>
          suspending &&
          resolve(suspending, action === "hidden" ? "hide_community" : "suspend_community", {
            ...(action === "suspended" && { suspend_reason: reason, suspend_message: message }),
          })
        }
      />

      <ViewPostModal
        postId={viewing?.post || null}
        highlightCommentId={viewing?.target_type === "comment" ? viewing.comment_id : null}
        onClose={() => setViewing(null)}
      />
    </>
  )
}
