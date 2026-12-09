import { useDeferredValue, useRef, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { FileText, ImagePlus, Loader2, Upload, X } from "lucide-react"
import { InitialsBadge, getErrorMessage } from "@/components/custom/shared"
import { uploadService } from "@/services/uploadService"
import { cn } from "@/lib/utils"
import type { CommunityUserRef } from "@/types/community"

export function FormField({
  label,
  required,
  hint,
  className,
  children,
}: {
  label: string
  required?: boolean
  hint?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-xs font-medium text-[#161616]">
        {label}
        {required && <span className="text-red-500"> *</span>}
        {hint && <span className="ml-1 font-normal text-[#9C9C9C]">· {hint}</span>}
      </label>
      {children}
    </div>
  )
}

// -----------------------------------------------------------------------------
// Logo (circle) and cover (wide) image pickers
// -----------------------------------------------------------------------------

interface ImagePickerProps {
  value: string
  onChange: (url: string) => void
  onError: (title: string, message?: string) => void
  name?: string
}

export function LogoPicker({ value, onChange, onError, name = "C", layout = "inline" }: ImagePickerProps & { layout?: "inline" | "tile" }) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const upload = async (file?: File) => {
    if (!file) return
    setBusy(true)
    try {
      const result = await uploadService.uploadFile(file, "communities")
      onChange(result.data.url)
    } catch (err) {
      onError("Upload failed", getErrorMessage(err, "Unable to upload image."))
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ""
    }
  }

  return (
    <>
      {layout === "tile" ? (
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="flex h-[72px] w-[72px] shrink-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-full border border-dashed border-[#D0D7E5] text-[10px] text-[#8FA3C7]"
        >
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : value ? (
            <img src={value} alt="Logo" className="h-full w-full object-cover" />
          ) : (
            <>
              <ImagePlus className="h-4 w-4" />
              Logo
            </>
          )}
        </button>
      ) : (
        <div className="flex items-center gap-3">
          <InitialsBadge name={name} image={value} size="lg" rounded="circle" />
          <button type="button" onClick={() => input.current?.click()} disabled={busy} className="flex items-center gap-1.5 text-xs text-[#3B82C4]">
            {busy && <Loader2 className="h-3 w-3 animate-spin" />}
            Change logo
          </button>
        </div>
      )}
      <input ref={input} type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
    </>
  )
}

export function CoverPicker({ value, onChange, onError, label = "Upload cover photo", tall = false }: ImagePickerProps & { label?: string; tall?: boolean }) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const upload = async (file?: File) => {
    if (!file) return
    setBusy(true)
    try {
      const result = await uploadService.uploadFile(file, "communities")
      onChange(result.data.url)
    } catch (err) {
      onError("Upload failed", getErrorMessage(err, "Unable to upload image."))
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ""
    }
  }
  return (
    <>
      <button
        type="button"
        onClick={() => input.current?.click()}
        className={cn(
          "relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl border border-dashed border-[#D0D7E5] text-xs text-[#8FA3C7]",
          tall ? "h-[72px]" : "h-[46px]"
        )}
      >
        {value ? (
          <img src={value} alt="Cover" className="absolute inset-0 h-full w-full object-cover" />
        ) : busy ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <>
            <ImagePlus className="h-4 w-4" />
            {label}
          </>
        )}
      </button>
      <input ref={input} type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
    </>
  )
}

// -----------------------------------------------------------------------------
// Registration certificate
// -----------------------------------------------------------------------------

export interface CertificateValue {
  name?: string
  url?: string
  size?: number
}

export function CertificatePicker({
  value,
  onChange,
  onError,
}: {
  value: CertificateValue
  onChange: (value: CertificateValue) => void
  onError: (title: string, message?: string) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const upload = async (file?: File) => {
    if (!file) return
    setBusy(true)
    try {
      const result = await uploadService.uploadFile(file, "communities")
      onChange({ name: file.name, url: result.data.url, size: file.size })
    } catch (err) {
      onError("Upload failed", getErrorMessage(err, "Unable to upload the certificate."))
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ""
    }
  }
  return (
    <>
      {value.url ? (
        <div className="flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2.5 text-xs">
          <FileText className="h-3.5 w-3.5 shrink-0 text-[#9C9C9C]" />
          <a href={value.url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate text-[#303030] hover:underline">
            {value.name || "Registration certificate"}
          </a>
          <span className="text-[#C4C4C4]">·</span>
          <button type="button" onClick={() => input.current?.click()} disabled={busy} className="flex items-center gap-1 text-[#3B82C4]">
            {busy && <Loader2 className="h-3 w-3 animate-spin" />}
            Replace
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="flex h-[60px] w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[#D0D7E5] text-xs text-[#8FA3C7]"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          Upload PDF or photo
        </button>
      )}
      <input ref={input} type="file" accept="application/pdf,image/png,image/jpeg" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
    </>
  )
}

// -----------------------------------------------------------------------------
// People picker (chips + search)
// -----------------------------------------------------------------------------

interface PeoplePickerProps {
  value: CommunityUserRef[]
  onChange: (value: CommunityUserRef[]) => void
  //* returns matching people for a search term (min 2 characters)
  search: (term: string) => Promise<CommunityUserRef[]>
  queryKey: string
  placeholder?: string
  locked?: string[]
}

export function PeoplePicker({ value, onChange, search, queryKey, placeholder = "Search members to add", locked = [] }: PeoplePickerProps) {
  const [term, setTerm] = useState("")
  const deferred = useDeferredValue(term.trim())
  const { data: results = [], isFetching } = useQuery({
    queryKey: ["people-picker", queryKey, deferred],
    queryFn: () => search(deferred),
    enabled: deferred.length > 1,
  })
  const suggestions = results.filter((u) => !value.some((v) => v._id === u._id))

  return (
    <div className="relative">
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 px-3 py-2">
        {value.map((person) => (
          <span key={person._id} className="flex items-center gap-1.5 rounded-full bg-gray-100 py-1 pl-1 pr-2 text-xs">
            <InitialsBadge name={person.name} image={person.image} size="sm" rounded="circle" soft />
            {person.name}
            {!locked.includes(person._id) && (
              <button type="button" onClick={() => onChange(value.filter((p) => p._id !== person._id))} aria-label={`Remove ${person.name}`}>
                <X className="h-3 w-3 text-gray-500" />
              </button>
            )}
          </span>
        ))}
        <input
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder={placeholder}
          className="min-w-[160px] flex-1 bg-transparent py-1 text-xs outline-none placeholder:text-[#8FA3C7]"
        />
        {isFetching && <Loader2 className="h-3.5 w-3.5 animate-spin text-gray-400" />}
      </div>
      {term.trim().length > 1 && suggestions.length > 0 && (
        <div className="absolute z-10 mt-1 w-full rounded-xl border border-gray-200 bg-white py-1 shadow-lg">
          {suggestions.slice(0, 6).map((user) => (
            <button
              key={user._id}
              type="button"
              onClick={() => {
                onChange([...value, user])
                setTerm("")
              }}
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs hover:bg-gray-50"
            >
              <InitialsBadge name={user.name || "?"} image={user.image} size="sm" rounded="circle" soft />
              {user.name}
              {user.phone && <span className="text-[#9C9C9C]">· {user.phone}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
