import { useNavigate } from "react-router-dom"
import { ChevronRight, ImageIcon, Plus } from "lucide-react"
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { TopBar } from "@/components/custom/top-bar"
import { Button } from "@/components/ui/button"
import { BreadcrumbTrail, Panel, StatTile } from "@/components/custom/shared"
import { organiserName } from "@/components/custom/greenKerala/drive-status"
import { useGreenOverview } from "@/hooks/useGreenKerala"

export function GreenKeralaOverviewPage() {
  const navigate = useNavigate()
  const { data, isLoading } = useGreenOverview()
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
          <Button
            onClick={() => navigate("/green-kerala/drives/new")}
            className="flex items-center gap-2 rounded-full bg-black px-5 text-xs text-white hover:bg-gray-800"
          >
            <Plus className="h-4 w-4" />
            Add New Drive
          </Button>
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
    </div>
  )
}
