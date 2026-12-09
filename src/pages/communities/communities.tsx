import { useDeferredValue, useMemo, useState } from "react"
import { Routes, Route, useNavigate, useSearchParams } from "react-router-dom"
import {
  CheckCircle2,
  Eye,
  EyeOff,
  MessageSquareWarning,
  MoreVertical,
  PauseCircle,
  PenLine,
  PlayCircle,
  Plus,
  Trash2,
  XCircle,
} from "lucide-react"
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
  formatSubmitted,
  getErrorMessage,
  selectClass,
  tdClass,
  thClass,
} from "@/components/custom/shared"
import {
  AskForChangesModal,
  CommunityReportsTab,
  CommunityRequestView,
  CommunityStatusPill,
  CommunityTypeBadge,
  CommunityView,
  CreateCommunityForm,
  EditCommunityForm,
  RejectCommunityModal,
  SuspendCommunityModal,
} from "@/components/custom/communities"
import { useToast } from "@/hooks/useToast"
import { useSimpleDistricts } from "@/hooks/useDistricts"
import {
  useCommunities,
  useCommunityStats,
  useDeleteCommunity,
  useUpdateCommunityStatus,
} from "@/hooks/useCommunities"
import { COMMUNITY_CATEGORIES, COUNTRIES, type Community, type CommunityStatusPayload } from "@/types/community"

type ListTab = "all" | "requests" | "reports"

interface Filters {
  category: string
  district: string
  status: string
  type: string
  country: string
}

const EMPTY_FILTERS: Filters = { category: "", district: "", status: "", type: "", country: "" }

const communityLocation = (c: Community) => {
  const place = c.district?.name || c.region
  return [c.country || "India", place].filter(Boolean).join(" · ")
}

type ConfirmKind = "activate" | "remove" | "approve"

function CommunitiesList() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const tabParam = searchParams.get("tab")
  const tab: ListTab = tabParam === "requests" || tabParam === "reports" ? tabParam : "all"

  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS)
  const [draftFilters, setDraftFilters] = useState<Filters>(EMPTY_FILTERS)
  const [isFilterOpen, setIsFilterOpen] = useState(false)

  const [selected, setSelected] = useState<Community | null>(null)
  const [confirmKind, setConfirmKind] = useState<ConfirmKind | null>(null)
  const [moderation, setModeration] = useState<"suspended" | "hidden" | null>(null)
  const [isRejectOpen, setIsRejectOpen] = useState(false)
  const [isChangesOpen, setIsChangesOpen] = useState(false)

  const deferredSearch = useDeferredValue(search)
  const { toasts, removeToast, success, error: showError } = useToast()

  const params = useMemo(
    () => ({
      view: tab === "requests" ? ("requests" as const) : ("all" as const),
      page_no: page,
      limit: rowsPerPage,
      ...(deferredSearch.trim() ? { search: deferredSearch.trim() } : {}),
      ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
    }),
    [tab, page, rowsPerPage, deferredSearch, filters]
  )

  const { data: listResponse, isLoading } = useCommunities(params)
  const { data: statsResponse } = useCommunityStats()
  const { data: districtsResponse } = useSimpleDistricts()
  const statusMutation = useUpdateCommunityStatus()
  const deleteMutation = useDeleteCommunity()

  const communities = listResponse?.data || []
  const totalCount = listResponse?.total_count || 0
  const stats = statsResponse?.data
  const districts: { _id: string; name: string }[] = districtsResponse?.data || []
  const activeFilterCount = Object.values(filters).filter(Boolean).length

  const switchTab = (next: ListTab) => {
    setSearchParams(next === "all" ? {} : { tab: next })
    setPage(1)
    setSearch("")
    setFilters(EMPTY_FILTERS)
  }

  const openView = (community: Community) => {
    navigate(tab === "requests" ? `/communities/requests/${community._id}` : `/communities/${community._id}`)
  }

  const closeAll = () => {
    setConfirmKind(null)
    setModeration(null)
    setIsRejectOpen(false)
    setIsChangesOpen(false)
    setSelected(null)
  }

  const updateStatus = async (payload: CommunityStatusPayload, done: string) => {
    if (!selected) return
    try {
      await statusMutation.mutateAsync({ id: selected._id, payload })
      success(done, selected.name)
      closeAll()
    } catch (err) {
      showError("Action failed", getErrorMessage(err, "Please try again."))
    }
  }

  const handleConfirm = async () => {
    if (!selected || !confirmKind) return
    if (confirmKind === "remove") {
      try {
        await deleteMutation.mutateAsync(selected._id)
        success("Community removed", selected.name)
        closeAll()
      } catch (err) {
        showError("Action failed", getErrorMessage(err, "Please try again."))
      }
      return
    }
    await updateStatus({ status: "active" }, confirmKind === "approve" ? "Registration approved" : "Community restored")
  }

  const confirmCopy: Record<ConfirmKind, { title: string; message: string; cta: string }> = {
    activate: { title: "Restore community", message: `Make "${selected?.name}" active and visible again?`, cta: "Restore" },
    remove: { title: "Remove community", message: `Remove "${selected?.name}"? It will disappear for all members.`, cta: "Remove" },
    approve: {
      title: "Approve registration",
      message: `Approve "${selected?.name}"? It will go live in the app and the creator becomes its admin.`,
      cta: "Approve",
    },
  }

  const isMutating = statusMutation.isPending || deleteMutation.isPending
  const pick = (community: Community) => setSelected(community)

  return (
    <div className="flex h-screen flex-col">
      <TopBar />
      <div className="flex-1 overflow-y-auto bg-gray-50 pt-[100px] pr-8 pb-8 pl-0">
        <div className="mb-5 flex items-center justify-between gap-4">
          <BreadcrumbTrail
            items={[
              { label: "Communities", onClick: tab === "all" ? undefined : () => switchTab("all") },
              ...(tab === "requests" ? [{ label: "Registration requests" }] : []),
              ...(tab === "reports" ? [{ label: "Reports" }] : []),
            ]}
          />
          <Button
            onClick={() => navigate("/communities/new")}
            className="flex items-center gap-2 rounded-full bg-black px-5 text-xs text-white hover:bg-gray-800"
          >
            <Plus className="h-4 w-4" />
            Create Community
          </Button>
        </div>

        <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatTile label="Communities created" value={stats?.created ?? 0} change={stats?.created_change} />
          <StatTile label="Approved" value={stats?.approved ?? 0} change={stats?.approved_change} />
          <StatTile label="Active members" value={stats?.active_members ?? 0} change={stats?.active_members_change} />
          <StatTile label="Posts per week" value={stats?.posts_per_week ?? 0} change={stats?.posts_per_week_change} />
        </div>

        <UnderlineTabs
          className="mb-4"
          value={tab}
          onChange={switchTab}
          tabs={[
            { value: "all", label: "All communities" },
            { value: "requests", label: "Registration requests", count: stats?.pending || undefined },
            { value: "reports", label: "Reports", count: stats?.open_reports || undefined },
          ]}
        />

        <Panel>
          {tab === "reports" ? (
            <CommunityReportsTab success={success} showError={showError} />
          ) : (
            <>
              <TableToolbar
                search={search}
                onSearchChange={(value) => {
                  setSearch(value)
                  setPage(1)
                }}
                placeholder={tab === "requests" ? "Search requests" : "Search communities"}
                activeFilters={activeFilterCount}
                onFilterClick={() => {
                  setDraftFilters(filters)
                  setIsFilterOpen(true)
                }}
              />

              <div className="overflow-x-auto px-2 pt-2">
                <table className="w-full min-w-[1000px]">
                  <thead>
                    {tab === "all" ? (
                      <tr className="border-b border-[#F1F1F1]">
                        <th className={thClass}>Community</th>
                        <th className={thClass}>Category</th>
                        <th className={thClass}>Type</th>
                        <th className={thClass}>Country / Region</th>
                        <th className={thClass}>Members</th>
                        <th className={thClass}>Creator</th>
                        <th className={thClass}>Status</th>
                        <th className={`${thClass} text-right`}>Actions</th>
                      </tr>
                    ) : (
                      <tr className="border-b border-[#F1F1F1]">
                        <th className={thClass}>Community</th>
                        <th className={thClass}>Category</th>
                        <th className={thClass}>Country / Region</th>
                        <th className={thClass}>Registered by</th>
                        <th className={thClass}>Submitted</th>
                        <th className={thClass}>Status</th>
                        <th className={`${thClass} text-right`}>Actions</th>
                      </tr>
                    )}
                  </thead>
                  <tbody>
                    {isLoading ? (
                      <EmptyRow colSpan={8}>Loading communities...</EmptyRow>
                    ) : communities.length === 0 ? (
                      <EmptyRow colSpan={8}>
                        {tab === "requests" ? "No registration requests found." : "No communities found."}
                      </EmptyRow>
                    ) : (
                      communities.map((community) => (
                        <tr
                          key={community._id}
                          onClick={() => openView(community)}
                          className="cursor-pointer border-b border-[#F5F5F5] last:border-0 hover:bg-[#FAFAFA]"
                        >
                          <td className={tdClass}>
                            <div className="flex items-center gap-3">
                              <InitialsBadge name={community.name} image={community.logo} />
                              <span className="max-w-[220px] truncate font-medium text-[#161616]" title={community.name}>
                                {community.name}
                              </span>
                            </div>
                          </td>
                          <td className={`${tdClass} whitespace-nowrap`}>{community.category}</td>

                          {tab === "all" ? (
                            <>
                              <td className={tdClass}>
                                <CommunityTypeBadge rule={community.who_can_join} />
                              </td>
                              <td className={`${tdClass} whitespace-nowrap`}>{communityLocation(community)}</td>
                              <td className={tdClass}>{(community.member_count ?? 0).toLocaleString("en-IN")}</td>
                              <td className={`${tdClass} whitespace-nowrap`}>{community.creator?.name || "—"}</td>
                              <td className={tdClass}>
                                <CommunityStatusPill status={community.status} />
                              </td>
                            </>
                          ) : (
                            <>
                              <td className={`${tdClass} whitespace-nowrap`}>{communityLocation(community)}</td>
                              <td className={tdClass}>{community.registered_by?.name || "—"}</td>
                              <td className={`${tdClass} whitespace-nowrap`}>{formatSubmitted(community.createdAt)}</td>
                              <td className={tdClass}>
                                <CommunityStatusPill status={community.status} requestView />
                              </td>
                            </>
                          )}

                          <td className={`${tdClass} text-right`} onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => openView(community)}
                                className="rounded-full p-1.5 text-[#737373] hover:bg-gray-100"
                                title="View"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              {(tab === "all" || ["pending", "changes_requested", "rejected"].includes(community.status)) && (
                                <DropdownMenu
                                  trigger={
                                    <span className="flex rounded-full p-1.5 text-[#737373] hover:bg-gray-100">
                                      <MoreVertical className="h-4 w-4" />
                                    </span>
                                  }
                                >
                                  {tab === "all" ? (
                                    <>
                                      <DropdownMenuItem className="text-xs" onClick={() => openView(community)}>
                                        <Eye className="h-3.5 w-3.5" /> View details
                                      </DropdownMenuItem>
                                      <DropdownMenuItem className="text-xs" onClick={() => navigate(`/communities/${community._id}/edit`)}>
                                        <PenLine className="h-3.5 w-3.5" /> Edit details
                                      </DropdownMenuItem>
                                      {community.status === "active" ? (
                                        <>
                                          <DropdownMenuItem
                                            className="text-xs"
                                            onClick={() => {
                                              pick(community)
                                              setModeration("hidden")
                                            }}
                                          >
                                            <EyeOff className="h-3.5 w-3.5" /> Hide community
                                          </DropdownMenuItem>
                                          <DropdownMenuItem
                                            className="text-xs"
                                            onClick={() => {
                                              pick(community)
                                              setModeration("suspended")
                                            }}
                                          >
                                            <PauseCircle className="h-3.5 w-3.5" /> Suspend community
                                          </DropdownMenuItem>
                                        </>
                                      ) : (
                                        <DropdownMenuItem
                                          className="text-xs"
                                          onClick={() => {
                                            pick(community)
                                            setConfirmKind("activate")
                                          }}
                                        >
                                          <PlayCircle className="h-3.5 w-3.5" />
                                          {community.status === "hidden" ? "Unhide community" : "Restore community"}
                                        </DropdownMenuItem>
                                      )}
                                      <DropdownMenuItem
                                        className="text-xs text-red-600"
                                        onClick={() => {
                                          pick(community)
                                          setConfirmKind("remove")
                                        }}
                                      >
                                        <Trash2 className="h-3.5 w-3.5" /> Remove community
                                      </DropdownMenuItem>
                                    </>
                                  ) : (
                                    <>
                                      <DropdownMenuItem className="text-xs" onClick={() => openView(community)}>
                                        <Eye className="h-3.5 w-3.5" /> View request
                                      </DropdownMenuItem>
                                      {["pending", "changes_requested"].includes(community.status) && (
                                        <>
                                          <DropdownMenuItem
                                            className="text-xs"
                                            onClick={() => {
                                              pick(community)
                                              setConfirmKind("approve")
                                            }}
                                          >
                                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                                          </DropdownMenuItem>
                                          <DropdownMenuItem
                                            className="text-xs"
                                            onClick={() => {
                                              pick(community)
                                              setIsChangesOpen(true)
                                            }}
                                          >
                                            <MessageSquareWarning className="h-3.5 w-3.5" /> Ask for changes
                                          </DropdownMenuItem>
                                          <DropdownMenuItem
                                            className="text-xs text-red-600"
                                            onClick={() => {
                                              pick(community)
                                              setIsRejectOpen(true)
                                            }}
                                          >
                                            <XCircle className="h-3.5 w-3.5" /> Reject
                                          </DropdownMenuItem>
                                        </>
                                      )}
                                      {community.status === "rejected" && (
                                        <DropdownMenuItem
                                          className="text-xs text-red-600"
                                          onClick={() => {
                                            pick(community)
                                            setConfirmKind("remove")
                                          }}
                                        >
                                          <Trash2 className="h-3.5 w-3.5" /> Remove community
                                        </DropdownMenuItem>
                                      )}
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
            </>
          )}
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
        {tab === "requests" && (
          <FilterField label="Status">
            <select
              value={draftFilters.status}
              onChange={(e) => setDraftFilters((f) => ({ ...f, status: e.target.value }))}
              className={selectClass}
            >
              <option value="">Select</option>
              <option value="pending">Pending</option>
              <option value="need_change">Need change</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </FilterField>
        )}
        <FilterField label="Category">
          <select
            value={draftFilters.category}
            onChange={(e) => setDraftFilters((f) => ({ ...f, category: e.target.value }))}
            className={selectClass}
          >
            <option value="">Select</option>
            {COMMUNITY_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </FilterField>
        {tab === "all" && (
          <>
            <FilterField label="Type">
              <select
                value={draftFilters.type}
                onChange={(e) => setDraftFilters((f) => ({ ...f, type: e.target.value }))}
                className={selectClass}
              >
                <option value="">Public / Private</option>
                <option value="public">Public</option>
                <option value="private">Private</option>
              </select>
            </FilterField>
            <FilterField label="Country / Region">
              <select
                value={draftFilters.country}
                onChange={(e) => setDraftFilters((f) => ({ ...f, country: e.target.value }))}
                className={selectClass}
              >
                <option value="">Select</option>
                {COUNTRIES.filter((c) => c !== "Other").map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </FilterField>
          </>
        )}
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
        {tab === "all" && (
          <FilterField label="Status">
            <select
              value={draftFilters.status}
              onChange={(e) => setDraftFilters((f) => ({ ...f, status: e.target.value }))}
              className={selectClass}
            >
              <option value="">Active, Hidden, Suspended</option>
              <option value="active">Active</option>
              <option value="hidden">Hidden</option>
              <option value="suspended">Suspended</option>
            </select>
          </FilterField>
        )}
      </FilterDrawer>

      {confirmKind && (
        <ConfirmationModal
          isOpen
          onClose={closeAll}
          onConfirm={handleConfirm}
          title={confirmCopy[confirmKind].title}
          message={confirmCopy[confirmKind].message}
          confirmText={isMutating ? "Please wait..." : confirmCopy[confirmKind].cta}
          disabled={isMutating}
        />
      )}

      <SuspendCommunityModal
        isOpen={Boolean(moderation)}
        defaultAction={moderation || "suspended"}
        isLoading={statusMutation.isPending}
        onClose={closeAll}
        onConfirm={({ action, reason, message }) =>
          updateStatus(
            action === "suspended"
              ? { status: "suspended", suspend_reason: reason, suspend_message: message }
              : { status: "hidden" },
            action === "suspended" ? "Community suspended" : "Community hidden"
          )
        }
      />

      <RejectCommunityModal
        isOpen={isRejectOpen}
        creatorName={selected?.registered_by?.name}
        isLoading={statusMutation.isPending}
        onClose={closeAll}
        onConfirm={(reason, message) =>
          updateStatus({ status: "rejected", rejection_reason: reason, rejection_message: message }, "Registration rejected")
        }
      />

      <AskForChangesModal
        isOpen={isChangesOpen}
        creatorName={selected?.registered_by?.name}
        isLoading={statusMutation.isPending}
        onClose={closeAll}
        onConfirm={(fields, note) =>
          updateStatus({ status: "changes_requested", change_fields: fields, change_note: note }, "Changes requested")
        }
      />

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  )
}

export function CommunitiesPage() {
  return (
    <Routes>
      <Route path="/" element={<CommunitiesList />} />
      <Route path="/new" element={<CreateCommunityForm />} />
      <Route path="/requests/:communityId" element={<CommunityRequestView />} />
      <Route path="/:communityId" element={<CommunityView />} />
      <Route path="/:communityId/edit" element={<EditCommunityForm />} />
    </Routes>
  )
}
