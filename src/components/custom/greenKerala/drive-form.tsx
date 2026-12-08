import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { Loader2, Plus, X } from "lucide-react"
import { TopBar } from "@/components/custom/top-bar"
import { Button } from "@/components/ui/button"
import { ToastContainer } from "@/components/ui/toast"
import {
  BreadcrumbTrail,
  InitialsBadge,
  Panel,
  fieldClass,
  getErrorMessage,
  selectClass,
} from "@/components/custom/shared"
import { useToast } from "@/hooks/useToast"
import { useSimpleDistricts } from "@/hooks/useDistricts"
import { useCommunities } from "@/hooks/useCommunities"
import { useCreateDrive, useGreenDrive, useUpdateDrive } from "@/hooks/useGreenKerala"
import { uploadService } from "@/services/uploadService"
import { userService } from "@/services/userService"
import { cn } from "@/lib/utils"
import {
  DEFAULT_PROVISIONS,
  SPOT_TYPES,
  type DriveFormData,
  type GreenUserRef,
  type SpotType,
} from "@/types/green-kerala"

interface FormState {
  community: string
  name: string
  spot_type: SpotType
  spot_name: string
  spot_address: string
  district: string
  latitude: string
  longitude: string
  date: string
  start_time: string
  end_time: string
  provisions: string[]
  about: string
  bags_collected: string
  area_cleared: string
}

const EMPTY_FORM: FormState = {
  community: "",
  name: "",
  spot_type: "beach",
  spot_name: "",
  spot_address: "",
  district: "",
  latitude: "",
  longitude: "",
  date: "",
  start_time: "07:00",
  end_time: "10:00",
  provisions: [],
  about: "",
  bags_collected: "",
  area_cleared: "",
}

const pad = (n: number) => String(n).padStart(2, "0")
const toDateInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const toTimeInput = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`

function Field({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-xs font-medium text-[#161616]">
        {label}
        {hint && <span className="ml-1 font-normal text-[#8FA3C7]">{hint}</span>}
      </label>
      {children}
    </div>
  )
}

function Chip({ active, onClick, children, onRemove }: { active: boolean; onClick: () => void; children: React.ReactNode; onRemove?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs transition-colors",
        active ? "bg-black text-white" : "bg-gray-100 text-[#303030] hover:bg-gray-200"
      )}
    >
      {children}
      {active && onRemove && (
        <X
          className="h-3 w-3"
          onClick={(e) => {
            e.stopPropagation()
            onRemove()
          }}
        />
      )}
    </button>
  )
}

export function DriveForm() {
  const { driveId = "" } = useParams<{ driveId: string }>()
  const isEdit = Boolean(driveId)
  const navigate = useNavigate()
  const { toasts, removeToast, success, error: showError } = useToast()

  const { data: driveResponse, isLoading } = useGreenDrive(driveId)
  const { data: districtsResponse } = useSimpleDistricts()
  const { data: communitiesResponse } = useCommunities({ view: "all", status: "active", limit: 100 })
  const createMutation = useCreateDrive()
  const updateMutation = useUpdateDrive()

  const drive = driveResponse?.data
  const districts: { _id: string; name: string }[] = districtsResponse?.data || []
  const communities = communitiesResponse?.data || []
  const partnerCommunities = communities.filter((c) => c.is_green_partner)
  const otherCommunities = communities.filter((c) => !c.is_green_partner)

  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [photos, setPhotos] = useState<string[]>([])
  const [coordinators, setCoordinators] = useState<GreenUserRef[]>([])
  const [customItem, setCustomItem] = useState("")
  const [showMapFields, setShowMapFields] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [coordinatorSearch, setCoordinatorSearch] = useState("")
  const photoInput = useRef<HTMLInputElement>(null)
  const deferredCoordinatorSearch = useDeferredValue(coordinatorSearch.trim())

  const { data: userResults } = useQuery({
    queryKey: ["users", "coordinator-search", deferredCoordinatorSearch],
    queryFn: () => userService.getUsers({ search: deferredCoordinatorSearch, limit: 6, status: "active" }),
    enabled: deferredCoordinatorSearch.length > 1,
  })

  useEffect(() => {
    if (!drive) return
    const start = new Date(drive.start_at)
    const end = new Date(drive.end_at)
    setForm({
      community: drive.community?._id || "",
      name: drive.name,
      spot_type: drive.spot_type,
      spot_name: drive.spot?.name || "",
      spot_address: drive.spot?.address || "",
      district: drive.spot?.district?._id || "",
      latitude: drive.spot?.latitude != null ? String(drive.spot.latitude) : "",
      longitude: drive.spot?.longitude != null ? String(drive.spot.longitude) : "",
      date: toDateInput(start),
      start_time: toTimeInput(start),
      end_time: toTimeInput(end),
      provisions: drive.provisions || [],
      about: drive.about || "",
      bags_collected: drive.results?.bags_collected != null ? String(drive.results.bags_collected) : "",
      area_cleared: drive.results?.area_cleared || "",
    })
    setPhotos(drive.photos.filter((p) => p.type === "spot").map((p) => p.url))
    setCoordinators(drive.coordinators || [])
    setShowMapFields(drive.spot?.latitude != null)
  }, [drive])

  const parseMapsInput = (raw: string) => {
    const text = raw.trim()
    if (!text) return null
    const patterns = [
      /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
      /[?&](?:q|query|ll|destination)=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
      /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
      /^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/,
    ]
    for (const pattern of patterns) {
      const match = text.match(pattern)
      if (match) {
        return { lat: match[1], lng: match[2] }
      }
    }
    return null
  }

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const provisionOptions = useMemo(
    () => Array.from(new Set([...DEFAULT_PROVISIONS, ...form.provisions])),
    [form.provisions]
  )

  const toggleProvision = (item: string) =>
    update(
      "provisions",
      form.provisions.includes(item) ? form.provisions.filter((p) => p !== item) : [...form.provisions, item]
    )

  const addCustomItem = () => {
    const item = customItem.trim()
    if (item && !form.provisions.includes(item)) update("provisions", [...form.provisions, item])
    setCustomItem("")
  }

  const handlePhotos = async (files: FileList | null) => {
    if (!files?.length) return
    setIsUploading(true)
    try {
      const uploads = await Promise.all(Array.from(files).map((f) => uploadService.uploadFile(f, "green-kerala")))
      setPhotos((prev) => [...prev, ...uploads.map((u) => u.data.url)])
    } catch (err) {
      showError("Upload failed", getErrorMessage(err, "Unable to upload photos."))
    } finally {
      setIsUploading(false)
      if (photoInput.current) photoInput.current.value = ""
    }
  }

  const validate = () => {
    if (!form.name.trim()) return "Drive name is required"
    if (!form.spot_name.trim()) return "Spot is required"
    if (!form.date) return "Date is required"
    if (!form.start_time || !form.end_time) return "Start and end time are required"
    if (form.end_time <= form.start_time) return "End time must be after start time"
    return null
  }

  const handleSave = async () => {
    const validationError = validate()
    if (validationError) {
      showError(validationError)
      return
    }

    const payload: DriveFormData = {
      name: form.name.trim(),
      community: form.community || null,
      spot_type: form.spot_type,
      spot: {
        name: form.spot_name.trim(),
        address: form.spot_address.trim(),
        district: form.district || null,
        latitude: form.latitude ? Number(form.latitude) : null,
        longitude: form.longitude ? Number(form.longitude) : null,
      },
      start_at: new Date(`${form.date}T${form.start_time}`).toISOString(),
      end_at: new Date(`${form.date}T${form.end_time}`).toISOString(),
      provisions: form.provisions,
      about: form.about.trim(),
      coordinators: coordinators.map((c) => c._id),
      photos: photos.map((url) => ({ url, type: "spot" as const })),
    }

    try {
      if (isEdit) {
        const hasResultsInput =
          form.bags_collected.trim() !== "" ||
          form.area_cleared.trim() !== "" ||
          Boolean(drive?.results?.published_at)
        const parsedBags = form.bags_collected.trim() === "" ? 0 : Number(form.bags_collected.trim())
        if (hasResultsInput && (!Number.isFinite(parsedBags) || parsedBags < 0 || !Number.isInteger(parsedBags))) {
          showError("Bags of waste must be a whole number (0 or more)")
          return
        }
        await updateMutation.mutateAsync({
          id: driveId,
          data: {
            ...payload,
            ...(hasResultsInput
              ? {
                  results: {
                    bags_collected: parsedBags,
                    area_cleared: form.area_cleared.trim(),
                  },
                }
              : {}),
          },
        })
        success("Drive updated")
        setTimeout(() => navigate(`/green-kerala/drives/${driveId}`), 600)
      } else {
        const result = await createMutation.mutateAsync(payload)
        success("Drive created")
        setTimeout(() => navigate(`/green-kerala/drives/${result.data._id}`), 600)
      }
    } catch (err) {
      showError("Save failed", getErrorMessage(err, "Unable to save drive."))
    }
  }

  const isSaving = createMutation.isPending || updateMutation.isPending
  const coordinatorSuggestions = (userResults?.data || []).filter(
    (u) => !coordinators.some((c) => c._id === u._id)
  )

  return (
    <div className="flex h-screen flex-col">
      <TopBar />
      <div className="flex-1 overflow-y-auto bg-gray-50 pt-[100px] pr-8 pb-8 pl-0">
        <div className="mb-5">
          <BreadcrumbTrail
            items={[
              { label: "Clean Green Keralam", onClick: () => navigate("/green-kerala/overview") },
              { label: "Drives", onClick: () => navigate("/green-kerala/drives") },
              { label: isEdit ? "Edit Drive" : "Create Drive" },
            ]}
          />
        </div>

        {isEdit && isLoading ? (
          <Panel className="p-12 text-center text-sm text-[#9C9C9C]">Loading drive...</Panel>
        ) : (
          <Panel className="px-6 py-6">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Field label="Organising community">
                <select className={selectClass} value={form.community} onChange={(e) => update("community", e.target.value)}>
                  <option value="">24 Connect</option>
                  {partnerCommunities.length > 0 && (
                    <optgroup label="PARTNER COMMUNITIES">
                      {partnerCommunities.map((c) => (
                        <option key={c._id} value={c._id}>{c.name}</option>
                      ))}
                    </optgroup>
                  )}
                  {otherCommunities.length > 0 && (
                    <optgroup label="OTHER COMMUNITIES">
                      {otherCommunities.map((c) => (
                        <option key={c._id} value={c._id}>{c.name}</option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </Field>

              <Field label="Drive name">
                <input className={fieldClass} placeholder="Enter drive name" value={form.name} onChange={(e) => update("name", e.target.value)} />
              </Field>

              <Field label="Type of spot" className="md:col-span-2">
                <div className="flex flex-wrap gap-2">
                  {SPOT_TYPES.map((type) => (
                    <Chip key={type.value} active={form.spot_type === type.value} onClick={() => update("spot_type", type.value)}>
                      {type.label}
                    </Chip>
                  ))}
                </div>
              </Field>

              <Field label="Spot" className="md:col-span-2">
                <div className="relative">
                  <input
                    className={`${fieldClass} pr-24`}
                    placeholder="Search a place or pick on map"
                    value={form.spot_name}
                    onChange={(e) => update("spot_name", e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowMapFields((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#8FA3C7] hover:text-[#3B82C4]"
                  >
                    Pick on map
                  </button>
                </div>
                {showMapFields && (
                  <div className="mt-2 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        className={`${fieldClass} flex-1`}
                        placeholder="Paste Google Maps link or lat, lng to auto-fill"
                        onChange={(e) => {
                          const parsed = parseMapsInput(e.target.value)
                          if (parsed) {
                            setForm((prev) => ({
                              ...prev,
                              latitude: parsed.lat,
                              longitude: parsed.lng,
                            }))
                            success("Coordinates extracted", `${parsed.lat}, ${parsed.lng}`)
                          }
                        }}
                      />
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(form.spot_name || form.spot_address || "Kerala")}`}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-lg border border-gray-200 px-3 py-2 text-xs text-[#3B82C4] hover:bg-gray-50"
                      >
                        Open Google Maps
                      </a>
                    </div>
                    <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
                      <input className={fieldClass} placeholder="Address / landmark" value={form.spot_address} onChange={(e) => update("spot_address", e.target.value)} />
                      <input className={fieldClass} placeholder="Latitude" inputMode="decimal" value={form.latitude} onChange={(e) => update("latitude", e.target.value)} />
                      <input className={fieldClass} placeholder="Longitude" inputMode="decimal" value={form.longitude} onChange={(e) => update("longitude", e.target.value)} />
                    </div>
                  </div>
                )}
              </Field>

              <Field label="District">
                <select className={selectClass} value={form.district} onChange={(e) => update("district", e.target.value)}>
                  <option value="">Select district</option>
                  {districts.map((d) => (
                    <option key={d._id} value={d._id}>{d.name}</option>
                  ))}
                </select>
              </Field>

              <Field label="Date">
                <input type="date" className={fieldClass} value={form.date} onChange={(e) => update("date", e.target.value)} />
              </Field>

              <Field label="Time">
                <div className="flex items-center gap-2">
                  <input type="time" className={fieldClass} value={form.start_time} onChange={(e) => update("start_time", e.target.value)} />
                  <span className="text-xs text-[#9C9C9C]">–</span>
                  <input type="time" className={fieldClass} value={form.end_time} onChange={(e) => update("end_time", e.target.value)} />
                </div>
              </Field>

              <Field label="What the organiser provides" className="md:col-span-2">
                <div className="flex flex-wrap items-center gap-2">
                  {provisionOptions.map((item) => (
                    <Chip
                      key={item}
                      active={form.provisions.includes(item)}
                      onClick={() => toggleProvision(item)}
                      onRemove={DEFAULT_PROVISIONS.includes(item) ? undefined : () => toggleProvision(item)}
                    >
                      {item}
                    </Chip>
                  ))}
                  <input
                    value={customItem}
                    onChange={(e) => setCustomItem(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault()
                        addCustomItem()
                      }
                    }}
                    placeholder="Type an item and press Enter"
                    className="min-w-[180px] bg-transparent px-2 py-1.5 text-xs outline-none placeholder:text-[#8FA3C7]"
                  />
                </div>
              </Field>

              <Field label="Current condition of the spot" hint="· photos of how it looks now" className="md:col-span-2">
                <div className="flex flex-wrap gap-3">
                  {photos.map((url) => (
                    <div key={url} className="relative h-24 w-28 overflow-hidden rounded-xl">
                      <img src={url} alt="" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setPhotos((prev) => prev.filter((p) => p !== url))}
                        className="absolute right-1 top-1 rounded-full bg-white/90 p-0.5"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => photoInput.current?.click()}
                    disabled={isUploading}
                    className="flex h-24 w-28 items-center justify-center gap-1 rounded-xl border border-[#E0E0E0] text-xs text-[#8FA3C7] hover:bg-gray-50"
                  >
                    {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Plus className="h-3.5 w-3.5" /> Add</>}
                  </button>
                  <input ref={photoInput} type="file" accept="image/png,image/jpeg" multiple className="hidden" onChange={(e) => handlePhotos(e.target.files)} />
                </div>
              </Field>

              <Field label="About the drive" className="md:col-span-2">
                <textarea
                  rows={3}
                  className={fieldClass}
                  placeholder="Write about the spot and what volunteers will do"
                  value={form.about}
                  onChange={(e) => update("about", e.target.value)}
                />
              </Field>

              {isEdit && (
                <>
                  <Field label="Bags of waste" hint="· drive results">
                    <input
                      type="number"
                      min={0}
                      step={1}
                      className={fieldClass}
                      placeholder="e.g. 86"
                      value={form.bags_collected}
                      onChange={(e) => update("bags_collected", e.target.value)}
                    />
                  </Field>
                  <Field label="Area cleared" hint="· drive results">
                    <input
                      type="text"
                      className={fieldClass}
                      placeholder="e.g. 600 m"
                      value={form.area_cleared}
                      onChange={(e) => update("area_cleared", e.target.value)}
                    />
                  </Field>
                </>
              )}

              <Field label="Coordinators on the day" className="md:col-span-2">
                <div className="relative">
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 px-3 py-2">
                    {coordinators.map((c) => (
                      <span key={c._id} className="flex items-center gap-1.5 rounded-full bg-gray-100 py-1 pl-1 pr-2 text-xs">
                        <InitialsBadge name={c.name} image={c.image} size="sm" rounded="circle" soft />
                        {c.name}
                        <button type="button" onClick={() => setCoordinators((prev) => prev.filter((p) => p._id !== c._id))}>
                          <X className="h-3 w-3 text-gray-500" />
                        </button>
                      </span>
                    ))}
                    <input
                      value={coordinatorSearch}
                      onChange={(e) => setCoordinatorSearch(e.target.value)}
                      placeholder="Select one or more members"
                      className="min-w-[180px] flex-1 bg-transparent py-1 text-xs outline-none placeholder:text-[#8FA3C7]"
                    />
                  </div>
                  {coordinatorSearch.trim().length > 1 && coordinatorSuggestions.length > 0 && (
                    <div className="absolute z-10 mt-1 w-full rounded-xl border border-gray-200 bg-white py-1 shadow-lg">
                      {coordinatorSuggestions.map((user) => (
                        <button
                          key={user._id}
                          type="button"
                          onClick={() => {
                            setCoordinators((prev) => [...prev, { _id: user._id, name: user.name, phone: user.phone, image: user.image }])
                            setCoordinatorSearch("")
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
              </Field>
            </div>

            <div className="mt-8 flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => navigate(isEdit ? `/green-kerala/drives/${driveId}` : "/green-kerala/drives")}
                className="rounded-full border-gray-200 bg-gray-100 px-8 text-xs text-gray-700 hover:bg-gray-200"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                disabled={isSaving || isUploading}
                className="flex items-center gap-2 rounded-full bg-black px-8 text-xs text-white hover:bg-gray-800"
              >
                {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save
              </Button>
            </div>
          </Panel>
        )}
      </div>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  )
}
