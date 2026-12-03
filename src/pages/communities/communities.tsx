import { useDeferredValue, useMemo, useState } from "react"
import { Routes, Route, useNavigate, useSearchParams } from "react-router-dom"
import { CheckCircle2, Eye, MoreVertical, PauseCircle, PenLine, PlayCircle, Trash2, XCircle } from "lucide-react"
import { TopBar } from "@/components/custom/top-bar"
import { ConfirmationModal } from "@/components/custom/confirmation-modal"
import { DropdownMenu, DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { ToastContainer } from "@/components/ui/toast"
import {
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
  CommunityRequestView,
  CommunityStatusPill,
  CommunityView,
  EditCommunityForm,
  GreenPartnerPill,
  RejectRegistrationModal,
} from "@/components/custom/communities"
import { useToast } from "@/hooks/useToast"
import { useSimpleDistricts } from "@/hooks/useDistricts"
import {
  useCommunities,
  useCommunityStats,
  useDeleteCommunity,
  useUpdateCommunityStatus,
} from "@/hooks/useCommunities"
import { COMMUNITY_CATEGORIES, type Community } from "@/types/community"

type ListTab = "all" | "requests"

interface Filters {
  category: string
  district: string
  status: string
}

const EMPTY_FILTERS: Filters = { category: "", district: "", status: "" }

function CommunitiesList() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab: ListTab = searchParams.get("tab") === "requests" ? "requests" : "all"

  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS)
  const [draftFilters, setDraftFilters] = useState<Filters>(EMPTY_FILTERS)
  const [isFilterOpen, setIsFilterOpen] = useState(false)

  const [selected, setSelected] = useState<Community | null>(null)
  const [confirmAction, setConfirmAction] = useState<"suspend" | "activate" | "delete" | "approve" | null>(null)
  const [isRejectOpen, setIsRejectOpen] = useState(false)

  const deferredSearch = useDeferredValue(search)
  const { toasts, removeToast, success, error: showError } = useToast()

  const params = useMemo(
    () => ({
      view: tab,
      page_no: page,
      limit: rowsPerPage,
      ...(deferredSearch.trim() ? { search: deferredSearch.trim() } : {}),
      ...(filters.category ? { category: filters.category } : {}),
      ...(filters.district ? { district: filters.district } : {}),
      ...(filters.status ? { status: filters.status } : {}),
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
    setSearchParams(next === "requests" ? { tab: "requests" } : {})
    setPage(1)
    setFilters(EMPTY_FILTERS)
  }

  const openView = (community: Community) => {
    navigate(tab === "requests" ? `/communities/requests/${community._id}` : `/communities/${community._id}`)
  }

  const closeConfirm = () => {
    setConfirmAction(null)
    setSelected(null)
  }

  const handleConfirm = async () => {
    if (!selected || !confirmAction) return
    try {
      if (confirmAction === "delete") {
        await deleteMutation.mutateAsync(selected._id)
        success("Community deleted", `"${selected.name}" has been removed.`)
      } else {
        const status = confirmAction === "suspend" ? "suspended" : "active"
        await statusMutation.mutateAsync({ id: selected._id, payload: { status } })
        success(
          confirmAction === "suspend" ? "Community suspended" : confirmAction === "approve" ? "Registration approved" : "Community activated",
          `"${selected.name}" is now ${status}.`
        )
      }
      closeConfirm()
    } catch (err) {
      showError("Action failed", getErrorMessage(err, "Please try again."))
    }
  }

  const handleReject = async (reason: string, message: string) => {
    if (!selected) return
    try {
      await statusMutation.mutateAsync({
        id: selected._id,
        payload: { status: "rejected", rejection_reason: reason, rejection_message: message },
      })
      success("Registration rejected", `"${selected.name}" has been notified.`)
      setIsRejectOpen(false)
      setSelected(null)
    } catch (err) {
      showError("Action failed", getErrorMessage(err, "Unable to reject registration."))
    }
  }

  const confirmCopy = {
    suspend: { title: "Suspend community", message: `Suspend "${selected?.name}"? Members won't be able to post or join drives until it is activated again.`, cta: "Suspend" },
    activate: { title: "Activate community", message: `Activate "${selected?.name}" again?`, cta: "Activate" },
    delete: { title: "Delete community", message: `Delete "${selected?.name}"? This removes it from the app.`, cta: "Delete" },
    approve: { title: "Approve registration", message: `Approve "${selected?.name}"? It will go live in the app and the registering member becomes its admin.`, cta: "Approve" },
  }

  const isMutating = statusMutation.isPending || deleteMutation.isPending

  return (
    <div className="flex h-screen flex-col">
      <TopBar />
      <div className="flex-1 overflow-y-auto bg-gray-50 pt-[100px] pr-8 pb-8 pl-0">
        <h1 className="mb-5 text-sm font-medium text-[#161616]">Communities</h1>

        <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatTile label="Total communities" value={stats?.total ?? 0} change={stats?.total_change} />
          <StatTile label="New this month" value={stats?.new_this_month ?? 0} change={stats?.new_this_month_change} />
          <StatTile label="Pending registrations" value={stats?.pending ?? 0} />
          <StatTile
            label="Clean Green Keralam partners"
            value={stats?.green_partners ?? 0}
            change={stats?.green_partners_change}
          />
        </div>

        <UnderlineTabs
          className="mb-4"
          value={tab}
          onChange={switchTab}
          tabs={[
            { value: "all", label: "All communities" },
            { value: "requests", label: "Registration requests", count: stats?.pending },
          ]}
        />

        <Panel>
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
            <table className="w-full min-w-[960px]">
              <thead>
                {tab === "all" ? (
                  <tr className="border-b border-[#F1F1F1]">
                    <th className={thClass}>Community</th>
                    <th className={thClass}>Category</th>
                    <th className={thClass}>District</th>
                    <th className={thClass}>Members</th>
                    <th className={thClass}>Admin</th>
                    <th className={thClass}>Clean Green Keralam</th>
                    <th className={thClass}>Status</th>
                    <th className={`${thClass} text-right`}>Actions</th>
                  </tr>
                ) : (
                  <tr className="border-b border-[#F1F1F1]">
                    <th className={thClass}>Community</th>
                    <th className={thClass}>Category</th>
                    <th className={thClass}>District</th>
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
                          <span className="font-medium text-[#161616]">{community.name}</span>
                        </div>
                      </td>
                      <td className={tdClass}>{community.category}</td>
                      <td className={tdClass}>{community.district?.name || "—"}</td>

                      {tab === "all" ? (
                        <>
                          <td className={tdClass}>{(community.member_count ?? 0).toLocaleString("en-IN")}</td>
                          <td className={tdClass}>{community.admins?.[0]?.name || "—"}</td>
                          <td className={tdClass}>{community.is_green_partner ? <GreenPartnerPill /> : "—"}</td>
                          <td className={tdClass}>
                            <CommunityStatusPill status={community.status} />
                          </td>
                        </>
                      ) : (
                        <>
                          <td className={tdClass}>{community.registered_by?.name || "—"}</td>
                          <td className={tdClass}>{formatSubmitted(community.createdAt)}</td>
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
                          {(tab === "all" || community.status === "pending") && (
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
                                  {community.status === "suspended" ? (
                                    <DropdownMenuItem
                                      className="text-xs"
                                      onClick={() => {
                                        setSelected(community)
                                        setConfirmAction("activate")
                                      }}
                                    >
                                      <PlayCircle className="h-3.5 w-3.5" /> Activate community
                                    </DropdownMenuItem>
                                  ) : (
                                    <DropdownMenuItem
                                      className="text-xs"
                                      onClick={() => {
                                        setSelected(community)
                                        setConfirmAction("suspend")
                                      }}
                                    >
                                      <PauseCircle className="h-3.5 w-3.5" /> Suspend community
                                    </DropdownMenuItem>
                                  )}
                                  <DropdownMenuItem
                                    className="text-xs text-red-600"
                                    onClick={() => {
                                      setSelected(community)
                                      setConfirmAction("delete")
                                    }}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" /> Delete community
                                  </DropdownMenuItem>
                                </>
                              ) : (
                                <>
                                  <DropdownMenuItem
                                    className="text-xs"
                                    onClick={() => {
                                      setSelected(community)
                                      setConfirmAction("approve")
                                    }}
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    className="text-xs"
                                    onClick={() => {
                                      setSelected(community)
                                      setIsRejectOpen(true)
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
        {tab === "requests" && (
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
              <option value="">Select</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
          </FilterField>
        )}
      </FilterDrawer>

      {confirmAction && (
        <ConfirmationModal
          isOpen
          onClose={closeConfirm}
          onConfirm={handleConfirm}
          title={confirmCopy[confirmAction].title}
          message={confirmCopy[confirmAction].message}
          confirmText={isMutating ? "Please wait..." : confirmCopy[confirmAction].cta}
          disabled={isMutating}
        />
      )}

      <RejectRegistrationModal
        isOpen={isRejectOpen}
        communityName={selected?.name || ""}
        isLoading={statusMutation.isPending}
        onClose={() => {
          setIsRejectOpen(false)
          setSelected(null)
        }}
        onConfirm={handleReject}
      />

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  )
}

export function CommunitiesPage() {
  return (
    <Routes>
      <Route path="/" element={<CommunitiesList />} />
      <Route path="/requests/:communityId" element={<CommunityRequestView />} />
      <Route path="/:communityId" element={<CommunityView />} />
      <Route path="/:communityId/edit" element={<EditCommunityForm />} />
    </Routes>
  )
}
