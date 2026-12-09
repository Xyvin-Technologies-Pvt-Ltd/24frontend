import type { ReactNode } from "react"
import { ArrowDownRight, ArrowUpRight, ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

// -----------------------------------------------------------------------------
// Stat tile — light blue summary card used on Communities and Clean Green Keralam
// -----------------------------------------------------------------------------

interface StatTileProps {
  label: string
  value: number | string
  change?: number
}

export function StatTile({ label, value, change }: StatTileProps) {
  const isUp = (change ?? 0) >= 0
  return (
    <div className="rounded-2xl bg-[#EDF1FD] px-5 py-4">
      <p className="mb-2 text-xs text-[#4F4F4F]">{label}</p>
      <div className="flex items-end justify-between gap-3">
        <p className="text-[26px] font-semibold leading-none text-[#161616]">
          {typeof value === "number" ? value.toLocaleString("en-IN") : value}
        </p>
        {change !== undefined && (
          <span className="flex items-center gap-0.5 text-[11px] text-[#4F4F4F]">
            {isUp ? "+" : ""}
            {change}%
            {isUp ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
          </span>
        )}
      </div>
    </div>
  )
}

// -----------------------------------------------------------------------------
// Status pill
// -----------------------------------------------------------------------------

const PILL_STYLES: Record<string, string> = {
  green: "bg-[#E6F8ED] text-[#2AA65A]",
  orange: "bg-[#FFF5E8] text-[#C98A2E]",
  red: "bg-red-50 text-red-600",
  blue: "bg-[#E6F1FD] text-[#2F6FD6]",
  gray: "bg-gray-100 text-gray-500",
  purple: "bg-purple-50 text-purple-600",
}

export type PillTone = keyof typeof PILL_STYLES

export function StatusPill({ tone, children, dot }: { tone: PillTone; children: ReactNode; dot?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium whitespace-nowrap",
        PILL_STYLES[tone]
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}

// -----------------------------------------------------------------------------
// Initials badge — square coloured monogram for communities / avatar circle for people
// -----------------------------------------------------------------------------

const BADGE_COLOURS = ["#1A78A3", "#2AA65A", "#D9822B", "#6B5BD6", "#C2417A", "#1F8A70", "#3B6FD8", "#8A6D3B"]

export const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] || "")
    .join("")
    .toUpperCase() || "?"

const colourFor = (name = "") => {
  let hash = 0
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) >>> 0
  return BADGE_COLOURS[hash % BADGE_COLOURS.length]
}

interface InitialsBadgeProps {
  name: string
  image?: string
  size?: "sm" | "md" | "lg" | "xl"
  rounded?: "square" | "circle"
  soft?: boolean
}

const BADGE_SIZES = {
  sm: "h-7 w-7 text-[10px]",
  md: "h-8 w-8 text-[11px]",
  lg: "h-12 w-12 text-sm",
  xl: "h-16 w-16 text-lg",
}

export function InitialsBadge({ name, image, size = "md", rounded = "square", soft = false }: InitialsBadgeProps) {
  const shape = rounded === "circle" ? "rounded-full" : "rounded-lg"
  if (image) {
    return <img src={image} alt={name} className={cn(BADGE_SIZES[size], shape, "object-cover shrink-0")} />
  }
  const colour = colourFor(name)
  return (
    <div
      className={cn(BADGE_SIZES[size], shape, "flex shrink-0 items-center justify-center font-semibold")}
      style={soft ? { backgroundColor: `${colour}1A`, color: colour } : { backgroundColor: colour, color: "#fff" }}
    >
      {getInitials(name)}
    </div>
  )
}

// -----------------------------------------------------------------------------
// Underline tabs
// -----------------------------------------------------------------------------

interface UnderlineTabsProps<T extends string> {
  tabs: { value: T; label: string; count?: number }[]
  value: T
  onChange: (value: T) => void
  className?: string
}

export function UnderlineTabs<T extends string>({ tabs, value, onChange, className }: UnderlineTabsProps<T>) {
  return (
    <div className={cn("flex items-center gap-6 border-b border-[#ECECEC]", className)}>
      {tabs.map((tab) => {
        const active = tab.value === value
        return (
          <button
            key={tab.value}
            onClick={() => onChange(tab.value)}
            className={cn(
              "-mb-px flex items-center gap-1.5 border-b-2 px-1 pb-2.5 pt-1 text-sm transition-colors",
              active ? "border-[#3B82C4] text-[#3B82C4]" : "border-transparent text-[#9C9C9C] hover:text-[#4F4F4F]"
            )}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px]",
                  active ? "bg-[#E6F1FD] text-[#3B82C4]" : "bg-gray-100 text-gray-500"
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

// -----------------------------------------------------------------------------
// Table toolbar (search + filter button)
// -----------------------------------------------------------------------------

interface TableToolbarProps {
  search: string
  onSearchChange: (value: string) => void
  placeholder?: string
  onFilterClick?: () => void
  activeFilters?: number
  children?: ReactNode
}

export function TableToolbar({ search, onSearchChange, placeholder = "Search", onFilterClick, activeFilters = 0, children }: TableToolbarProps) {
  return (
    <div className="flex items-center justify-end gap-3 px-5 pt-5">
      <div className="relative w-64">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <Input
          placeholder={placeholder}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="h-10 rounded-full border-[#E0E0E0] pl-9 text-xs focus:border-black"
        />
      </div>
      {onFilterClick && (
        <button
          onClick={onFilterClick}
          className="relative flex h-10 w-10 items-center justify-center rounded-lg text-[#9C9C9C] hover:bg-gray-100"
          title="Filter"
        >
          <SlidersHorizontal className="h-4 w-4" />
          {activeFilters > 0 && (
            <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-black text-[9px] text-white">
              {activeFilters}
            </span>
          )}
        </button>
      )}
      {children}
    </div>
  )
}

// -----------------------------------------------------------------------------
// Pagination footer
// -----------------------------------------------------------------------------

interface TablePaginationProps {
  page: number
  rowsPerPage: number
  totalCount: number
  onPageChange: (page: number) => void
  onRowsPerPageChange: (rows: number) => void
}

export function TablePagination({ page, rowsPerPage, totalCount, onPageChange, onRowsPerPageChange }: TablePaginationProps) {
  const start = totalCount === 0 ? 0 : (page - 1) * rowsPerPage + 1
  const end = Math.min(page * rowsPerPage, totalCount)
  return (
    <div className="flex items-center gap-4 px-5 py-4 text-xs text-[#6B6B6B]">
      <div className="flex items-center gap-2">
        <span>Rows per page:</span>
        <select
          value={rowsPerPage}
          onChange={(e) => {
            onRowsPerPageChange(Number(e.target.value))
            onPageChange(1)
          }}
          className="rounded-md border border-[#E5E5E5] px-1.5 py-1 text-xs text-[#303030] outline-none"
        >
          {[10, 25, 50].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </div>
      <span>
        {start}-{end} of {totalCount}
      </span>
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          className="h-7 w-7 rounded-full p-0"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 w-7 rounded-full p-0"
          onClick={() => onPageChange(page + 1)}
          disabled={end >= totalCount}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}

// -----------------------------------------------------------------------------
// Table shell
// -----------------------------------------------------------------------------

export const thClass = "px-4 py-3 text-left text-xs font-normal text-[#9C9C9C]"
export const tdClass = "px-4 py-3 text-xs text-[#303030]"

export function EmptyRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-12 text-center text-sm text-[#9C9C9C]">
        {children}
      </td>
    </tr>
  )
}

// -----------------------------------------------------------------------------
// Right-side filter drawer
// -----------------------------------------------------------------------------

interface FilterDrawerProps {
  isOpen: boolean
  onClose: () => void
  onReset: () => void
  onApply: () => void
  children: ReactNode
}

export function FilterDrawer({ isOpen, onClose, onReset, onApply, children }: FilterDrawerProps) {
  if (!isOpen) return null
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={onClose}>
      <div
        className="m-3 flex h-[calc(100%-24px)] w-80 flex-col rounded-2xl bg-white shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex-1 overflow-y-auto p-6">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-base font-medium text-gray-900">Filter by</h2>
            <button onClick={onClose} className="rounded-full p-1 text-gray-500 hover:bg-gray-100">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="space-y-5">{children}</div>
        </div>
        <div className="flex gap-3 p-6">
          <Button
            variant="outline"
            onClick={onReset}
            className="flex-1 rounded-full border-gray-200 bg-gray-100 text-gray-700 hover:bg-gray-200"
          >
            Reset
          </Button>
          <Button onClick={onApply} className="flex-1 rounded-full bg-black text-white hover:bg-gray-800">
            Apply
          </Button>
        </div>
      </div>
    </div>
  )
}

export function FilterField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className="mb-2 block text-xs font-medium text-gray-700">{label}</label>
      {children}
    </div>
  )
}

export const selectClass =
  "w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-xs text-gray-900 outline-none focus:border-black"

export const fieldClass =
  "w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-xs text-gray-900 outline-none placeholder:text-[#8FA3C7] focus:border-black"

// -----------------------------------------------------------------------------
// Breadcrumb trail
// -----------------------------------------------------------------------------

export function BreadcrumbTrail({ items }: { items: { label: string; onClick?: () => void }[] }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      {items.map((item, index) => {
        const last = index === items.length - 1
        return (
          <span key={`${item.label}-${index}`} className="flex items-center gap-2">
            {item.onClick && !last ? (
              <button onClick={item.onClick} className="text-[#9C9C9C] hover:text-[#4F4F4F]">
                {item.label}
              </button>
            ) : (
              <span className={last ? "font-medium text-[#161616]" : "text-[#9C9C9C]"}>{item.label}</span>
            )}
            {!last && <span className="text-[#C4C4C4]">/</span>}
          </span>
        )
      })}
    </div>
  )
}

// -----------------------------------------------------------------------------
// Card
// -----------------------------------------------------------------------------

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-2xl border border-[#ECECEC] bg-white", className)}>{children}</div>
}

export function InfoLine({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-xs text-[#303030]">
      <span className="text-[#9C9C9C]">{icon}</span>
      <span className="truncate">{children}</span>
    </div>
  )
}

//* Labelled detail; shows "Not provided" when the value is empty
export function DetailItem({ icon, label, value }: { icon: ReactNode; label: string; value?: ReactNode }) {
  const empty = value === undefined || value === null || value === ""
  return (
    <div className="flex items-start gap-2 text-xs">
      <span className="mt-0.5 text-[#9C9C9C]">{icon}</span>
      <div className="min-w-0">
        <p className="text-[11px] text-[#9C9C9C]">{label}</p>
        <p className={empty ? "text-[#B8B8B8]" : "break-words text-[#303030]"}>{empty ? "Not provided" : value}</p>
      </div>
    </div>
  )
}

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

export const getErrorMessage = (err: unknown, fallback: string) => {
  const error = err as { response?: { data?: { message?: string } } }
  return error?.response?.data?.message || fallback
}

export const formatSubmitted = (value?: string) => {
  if (!value) return "—"
  const date = new Date(value)
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const startOfYesterday = new Date(startOfToday.getTime() - 86400000)
  const time = date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }).toUpperCase()
  if (date >= startOfToday) return `Today, ${time}`
  if (date >= startOfYesterday) return "Yesterday"
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" })
}

export const formatMonthYear = (value?: string) =>
  value ? new Date(value).toLocaleDateString("en-IN", { month: "short", year: "numeric" }) : "—"
