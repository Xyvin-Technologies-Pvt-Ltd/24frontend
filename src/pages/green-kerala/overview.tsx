import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Award, ChevronRight, ImageIcon, Loader2, Plus, Trash2, X } from "lucide-react"
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { TopBar } from "@/components/custom/top-bar"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { ToastContainer } from "@/components/ui/toast"
import { BreadcrumbTrail, Panel, StatTile, fieldClass, getErrorMessage } from "@/components/custom/shared"
import { organiserName } from "@/components/custom/greenKerala/drive-status"
import { useToast } from "@/hooks/useToast"
import {
  useBadgeTiers,
  useGreenOverview,
  useGreenProgramStatus,
  useUpdateBadgeTiers,
  useUpdateGreenProgramStatus,
} from "@/hooks/useGreenKerala"
import type { BadgeTier } from "@/types/green-kerala"

export function GreenKeralaOverviewPage() {
  const navigate = useNavigate()
  const { toasts, removeToast, success, error: showError } = useToast()
  const { data, isLoading } = useGreenOverview()
  const { data: tiersResponse } = useBadgeTiers()
  const updateTiersMutation = useUpdateBadgeTiers()
  const { data: statusResponse, isLoading: isStatusLoading } = useGreenProgramStatus()
  const updateStatusMutation = useUpdateGreenProgramStatus()
  const programEnabled = statusResponse?.data?.enabled ?? true

  const [isTiersOpen, setIsTiersOpen] = useState(false)
  const [tierDrafts, setTierDrafts] = useState<BadgeTier[]>([])

  useEffect(() => {
    if (isTiersOpen && tiersResponse?.data) {
      setTierDrafts(tiersResponse.data.map((t) => ({ name: t.name, min: t.min })))
    }
  }, [isTiersOpen, tiersResponse])

  const handleSaveTiers = async () => {
    const cleaned = tierDrafts
      .map((t) => ({ name: t.name.trim(), min: Math.max(0, Number(t.min) || 0) }))
      .filter((t) => t.name.length > 0)
    if (cleaned.length === 0) {
      showError("Add at least one badge tier")
      return
    }
    try {
      await updateTiersMutation.mutateAsync(cleaned)
      success("Badge tiers updated")
      setIsTiersOpen(false)
    } catch (err) {
      showError("Save failed", getErrorMessage(err, "Unable to update badge tiers."))
    }
  }

  const handleToggleProgram = async (checked: boolean) => {
    try {
      await updateStatusMutation.mutateAsync(checked)
      success(checked ? "Clean Green Keralam enabled" : "Clean Green Keralam disabled")
    } catch (err) {
      showError("Update failed", getErrorMessage(err, "Unable to update program status."))
    }
  }
  const overview = data?.data
  const months = overview?.drives_per_month || []
  const current = months[months.length - 1]
  const isBest = current && overview?.best_month && current.key === overview.best_month.key && current.count > 0

  return (
    <div className="flex h-screen flex-col">
      <TopBar />
      <div className="flex-1 overflow-y-auto bg-gray-50 pt-[100px] pr-8 pb-8 pl-0">
        <div className="mb-5 flex items-center justify-between">
          <BreadcrumbTrail items={[{ label: "Clean Green Keralam" }, { label: "Overview" }]} />
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2.5 rounded-full border border-gray-200 bg-white px-3.5 py-1.5">
              <span className="text-xs font-medium text-[#161616]">
                {programEnabled ? "Program On" : "Program Off"}
              </span>
              <Switch
                checked={programEnabled}
                disabled={isStatusLoading || updateStatusMutation.isPending}
                onCheckedChange={handleToggleProgram}
                aria-label="Toggle Clean Green Keralam program"
              />
            </div>
            <Button
              variant="outline"
              onClick={() => setIsTiersOpen(true)}
              className="flex items-center gap-2 rounded-full border-gray-200 bg-white px-4 text-xs text-[#161616] hover:bg-gray-100"
            >
              <Award className="h-3.5 w-3.5" />
              Badge Tiers
            </Button>
            <Button
              onClick={() => navigate("/green-kerala/drives/new")}
              className="flex items-center gap-2 rounded-full bg-black px-5 text-xs text-white hover:bg-gray-800"
            >
              <Plus className="h-4 w-4" />
              Add New Drive
            </Button>
          </div>
        </div>

        <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          <StatTile label="Drives done" value={overview?.drives_done ?? 0} change={overview?.drives_done_change} />
          <StatTile label="Volunteers" value={overview?.volunteers ?? 0} change={overview?.volunteers_change} />
          <StatTile
            label="Partner communities"
            value={overview?.partner_communities ?? 0}
            change={overview?.partner_communities_change}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <Panel className="p-5 xl:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-medium text-[#161616]">Drives completed per month</h3>
              {current && (
                <span className="text-xs text-[#9C9C9C]">
                  {current.count} in {current.month}
                  {isBest ? " · best month so far" : ""}
                </span>
              )}
            </div>
            <div className="h-[240px]">
              {isLoading ? (
                <div className="flex h-full items-center justify-center text-sm text-[#9C9C9C]">Loading...</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={months} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="drivesFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#2AA65A" stopOpacity={0.25} />
                        <stop offset="100%" stopColor="#2AA65A" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#F1F1F1" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#9C9C9C" }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#9C9C9C" }} axisLine={false} tickLine={false} />
                    <Tooltip
                      formatter={(value) => [value, "Drives"]}
                      contentStyle={{ borderRadius: 12, fontSize: 12, border: "1px solid #ECECEC" }}
                    />
                    <Area
                      type="linear"
                      dataKey="count"
                      stroke="#2AA65A"
                      strokeWidth={2}
                      fill="url(#drivesFill)"
                      dot={false}
                      activeDot={{ r: 4 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </Panel>

          <div className="flex flex-col gap-5">
            <Panel className="p-5">
              <h3 className="mb-3 text-sm font-medium text-[#161616]">Needs your attention</h3>
              <button
                onClick={() => navigate("/green-kerala/drives?tab=requests")}
                className="mb-2 flex w-full items-center justify-between rounded-xl bg-[#FAFAFA] px-3 py-3 text-xs text-[#303030] hover:bg-gray-100"
              >
                Drive requests waiting
                <span className="flex items-center gap-2">
                  <span className="rounded-full bg-[#FFF5E8] px-2 py-0.5 text-[11px] text-[#C98A2E]">
                    {overview?.attention.pending_requests ?? 0}
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-[#9C9C9C]" />
                </span>
              </button>
              <button
                onClick={() => navigate("/green-kerala/spot-reports")}
                className="flex w-full items-center justify-between rounded-xl bg-[#FAFAFA] px-3 py-3 text-xs text-[#303030] hover:bg-gray-100"
              >
                New spot reports
                <span className="flex items-center gap-2">
                  <span className="rounded-full bg-[#E6F1FD] px-2 py-0.5 text-[11px] text-[#2F6FD6]">
                    {overview?.attention.new_spot_reports ?? 0}
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-[#9C9C9C]" />
                </span>
              </button>
            </Panel>

            <Panel className="p-5">
              <h3 className="mb-3 text-sm font-medium text-[#161616]">Live today</h3>
              {overview?.live_today?.length ? (
                <div className="space-y-3">
                  {overview.live_today.map((drive) => {
                    const photo = drive.photos?.find((p) => p.type !== "spot")?.url || drive.photos?.[0]?.url
                    return (
                      <button
                        key={drive._id}
                        onClick={() => navigate(`/green-kerala/drives/${drive._id}`)}
                        className="flex w-full items-center gap-3 text-left"
                      >
                        {photo ? (
                          <img src={photo} alt="" className="h-9 w-9 rounded-lg object-cover" />
                        ) : (
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E8EEF7]">
                            <ImageIcon className="h-4 w-4 text-[#8FA3C7]" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium text-[#161616]">{drive.name}</p>
                          <p className="truncate text-[11px] text-[#9C9C9C]">{organiserName(drive)}</p>
                        </div>
                        <span className="flex items-center gap-1 whitespace-nowrap rounded-full bg-red-50 px-2 py-1 text-[11px] text-red-600">
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                          Live · {drive.checked_in_count}/{drive.registered_count}
                        </span>
                      </button>
                    )
                  })}
                </div>
              ) : (
                <p className="text-xs text-[#9C9C9C]">No drives are live right now.</p>
              )}
            </Panel>
          </div>
        </div>
      </div>

      {isTiersOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-[#161616]">Badge Tiers</h3>
                <p className="text-xs text-[#9C9C9C]">Set the badge names and minimum drives attended.</p>
              </div>
              <button
                type="button"
                onClick={() => setIsTiersOpen(false)}
                className="rounded-full p-1 text-gray-500 hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[320px] space-y-2.5 overflow-y-auto pr-1">
              {tierDrafts.map((tier, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    className={`${fieldClass} flex-1`}
                    placeholder="Tier name (e.g. Sprout)"
                    value={tier.name}
                    onChange={(e) =>
                      setTierDrafts((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item))
                      )
                    }
                  />
                  <input
                    type="number"
                    min={0}
                    className={`${fieldClass} w-28`}
                    placeholder="Min drives"
                    value={tier.min}
                    onChange={(e) =>
                      setTierDrafts((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, min: Math.max(0, Number(e.target.value) || 0) } : item
                        )
                      )
                    }
                  />
                  <button
                    type="button"
                    onClick={() => setTierDrafts((prev) => prev.filter((_, i) => i !== idx))}
                    disabled={tierDrafts.length <= 1}
                    className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between">
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setTierDrafts((prev) => [
                    ...prev,
                    { name: "", min: (prev[prev.length - 1]?.min ?? 0) + 3 },
                  ])
                }
                disabled={tierDrafts.length >= 8}
                className="rounded-full border-gray-200 px-4 text-xs"
              >
                <Plus className="mr-1 h-3.5 w-3.5" />
                Add tier
              </Button>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsTiersOpen(false)}
                  className="rounded-full border-gray-200 px-5 text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={handleSaveTiers}
                  disabled={updateTiersMutation.isPending}
                  className="flex items-center gap-1.5 rounded-full bg-black px-5 text-xs text-white hover:bg-gray-800"
                >
                  {updateTiersMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Save
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  )
}
