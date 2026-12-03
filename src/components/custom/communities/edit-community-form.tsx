import { useDeferredValue, useEffect, useRef, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { ImagePlus, Loader2, X } from "lucide-react"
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
import { useCommunity, useCommunityMembers, useUpdateCommunity } from "@/hooks/useCommunities"
import { uploadService } from "@/services/uploadService"
import {
  COMMUNITY_CATEGORIES,
  COMMUNITY_JOIN_RULES,
  type CommunityFormData,
  type CommunityJoinRule,
  type CommunityUserRef,
} from "@/types/community"

interface FormState {
  name: string
  category: string
  who_can_join: CommunityJoinRule
  about: string
  district: string
  local_body: string
  email: string
  phone: string
  address: string
  logo: string
  cover_image: string
}

const EMPTY_FORM: FormState = {
  name: "",
  category: COMMUNITY_CATEGORIES[0],
  who_can_join: "anyone",
  about: "",
  district: "",
  local_body: "",
  email: "",
  phone: "",
  address: "",
  logo: "",
  cover_image: "",
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium text-[#161616]">{label}</label>
      {children}
    </div>
  )
}

export function EditCommunityForm() {
  const { communityId = "" } = useParams<{ communityId: string }>()
  const navigate = useNavigate()
  const { toasts, removeToast, success, error: showError } = useToast()

  const { data, isLoading } = useCommunity(communityId)
  const { data: districtsResponse } = useSimpleDistricts()
  const updateMutation = useUpdateCommunity()
  const community = data?.data
  const districts: { _id: string; name: string }[] = districtsResponse?.data || []

  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [admins, setAdmins] = useState<CommunityUserRef[]>([])
  const [adminSearch, setAdminSearch] = useState("")
  const [uploading, setUploading] = useState<"logo" | "cover_image" | null>(null)
  const logoInput = useRef<HTMLInputElement>(null)
  const coverInput = useRef<HTMLInputElement>(null)

  const deferredAdminSearch = useDeferredValue(adminSearch)
  const { data: memberResults } = useCommunityMembers(
    communityId,
    { limit: 6, search: deferredAdminSearch.trim() },
    deferredAdminSearch.trim().length > 1
  )

  useEffect(() => {
    if (!community) return
    setForm({
      name: community.name || "",
      category: community.category || COMMUNITY_CATEGORIES[0],
      who_can_join: community.who_can_join || "anyone",
      about: community.about || "",
      district: community.district?._id || "",
      local_body: community.local_body || "",
      email: community.email || "",
      phone: community.phone || "",
      address: community.address || "",
      logo: community.logo || "",
      cover_image: community.cover_image || "",
    })
    setAdmins(community.admins || [])
  }, [community])

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const handleUpload = async (key: "logo" | "cover_image", file?: File) => {
    if (!file) return
    setUploading(key)
    try {
      const result = await uploadService.uploadFile(file, "communities")
      update(key, result.data.url)
    } catch (err) {
      showError("Upload failed", getErrorMessage(err, "Unable to upload image."))
    } finally {
      setUploading(null)
    }
  }

  const handleSave = async () => {
    if (!form.name.trim()) {
      showError("Community name is required")
      return
    }
    const payload: CommunityFormData = {
      ...form,
      name: form.name.trim(),
      district: form.district || null,
      admins: admins.map((a) => a._id),
    }
    try {
      await updateMutation.mutateAsync({ id: communityId, data: payload })
      success("Community updated", "Changes have been saved.")
      setTimeout(() => navigate(`/communities/${communityId}`), 600)
    } catch (err) {
      showError("Save failed", getErrorMessage(err, "Unable to save community."))
    }
  }

  const suggestions = (memberResults?.data || [])
    .map((m) => m.user)
    .filter((u) => !admins.some((a) => a._id === u._id))

  return (
    <div className="flex h-screen flex-col">
      <TopBar />
      <div className="flex-1 overflow-y-auto bg-gray-50 pt-[100px] pr-8 pb-8 pl-0">
        <div className="mb-5">
          <BreadcrumbTrail
            items={[
              { label: "Communities", onClick: () => navigate("/communities") },
              { label: community?.name || "Community", onClick: () => navigate(`/communities/${communityId}`) },
              { label: "Edit Community" },
            ]}
          />
        </div>

        {isLoading ? (
          <Panel className="p-12 text-center text-sm text-[#9C9C9C]">Loading community...</Panel>
        ) : !community ? (
          <Panel className="p-12 text-center text-sm text-[#9C9C9C]">Community not found.</Panel>
        ) : (
          <Panel className="px-6 py-6">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Field label="Logo">
                <div className="flex items-center gap-3">
                  <InitialsBadge name={form.name || "C"} image={form.logo} size="lg" rounded="circle" />
                  <button
                    type="button"
                    onClick={() => logoInput.current?.click()}
                    className="flex items-center gap-1.5 text-xs text-[#3B82C4]"
                    disabled={uploading === "logo"}
                  >
                    {uploading === "logo" && <Loader2 className="h-3 w-3 animate-spin" />}
                    Change logo
                  </button>
                  <input ref={logoInput} type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => handleUpload("logo", e.target.files?.[0])} />
                </div>
              </Field>

              <Field label="Cover photo">
                <button
                  type="button"
                  onClick={() => coverInput.current?.click()}
                  className="relative flex h-[60px] w-full items-center justify-center gap-2 overflow-hidden rounded-xl border border-dashed border-[#D0D7E5] text-xs text-[#8FA3C7]"
                >
                  {form.cover_image ? (
                    <img src={form.cover_image} alt="Cover" className="absolute inset-0 h-full w-full object-cover" />
                  ) : uploading === "cover_image" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <ImagePlus className="h-4 w-4" />
                      Upload cover photo
                    </>
                  )}
                </button>
                <input ref={coverInput} type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => handleUpload("cover_image", e.target.files?.[0])} />
              </Field>

              <div className="md:col-span-2">
                <Field label="Community name">
                  <input className={fieldClass} value={form.name} onChange={(e) => update("name", e.target.value)} />
                </Field>
              </div>

              <Field label="Category">
                <select className={selectClass} value={form.category} onChange={(e) => update("category", e.target.value)}>
                  {COMMUNITY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </Field>

              <Field label="Who can join">
                <select
                  className={selectClass}
                  value={form.who_can_join}
                  onChange={(e) => update("who_can_join", e.target.value as CommunityJoinRule)}
                >
                  {COMMUNITY_JOIN_RULES.map((rule) => (
                    <option key={rule.value} value={rule.value}>{rule.label}</option>
                  ))}
                </select>
              </Field>

              <div className="md:col-span-2">
                <Field label="About">
                  <textarea rows={3} className={fieldClass} value={form.about} onChange={(e) => update("about", e.target.value)} />
                </Field>
              </div>

              <Field label="District">
                <select className={selectClass} value={form.district} onChange={(e) => update("district", e.target.value)}>
                  <option value="">Select</option>
                  {districts.map((d) => (
                    <option key={d._id} value={d._id}>{d.name}</option>
                  ))}
                </select>
              </Field>

              <Field label="Local body">
                <input className={fieldClass} value={form.local_body} onChange={(e) => update("local_body", e.target.value)} />
              </Field>

              <Field label="Email Address">
                <input type="email" className={fieldClass} value={form.email} onChange={(e) => update("email", e.target.value)} />
              </Field>

              <Field label="Mobile Number">
                <input className={fieldClass} value={form.phone} onChange={(e) => update("phone", e.target.value)} />
              </Field>

              <div className="md:col-span-2">
                <Field label="Address">
                  <input className={fieldClass} value={form.address} onChange={(e) => update("address", e.target.value)} />
                </Field>
              </div>

              <div className="md:col-span-2">
                <Field label="Admins">
                  <div className="relative">
                    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 px-3 py-2">
                      {admins.map((admin) => (
                        <span key={admin._id} className="flex items-center gap-1.5 rounded-full bg-gray-100 py-1 pl-1 pr-2 text-xs">
                          <InitialsBadge name={admin.name} image={admin.image} size="sm" rounded="circle" soft />
                          {admin.name}
                          <button type="button" onClick={() => setAdmins((prev) => prev.filter((a) => a._id !== admin._id))}>
                            <X className="h-3 w-3 text-gray-500" />
                          </button>
                        </span>
                      ))}
                      <input
                        value={adminSearch}
                        onChange={(e) => setAdminSearch(e.target.value)}
                        placeholder="Search members to add"
                        className="min-w-[160px] flex-1 bg-transparent py-1 text-xs outline-none placeholder:text-[#8FA3C7]"
                      />
                    </div>
                    {adminSearch.trim().length > 1 && suggestions.length > 0 && (
                      <div className="absolute z-10 mt-1 w-full rounded-xl border border-gray-200 bg-white py-1 shadow-lg">
                        {suggestions.map((user) => (
                          <button
                            key={user._id}
                            type="button"
                            onClick={() => {
                              setAdmins((prev) => [...prev, user])
                              setAdminSearch("")
                            }}
                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs hover:bg-gray-50"
                          >
                            <InitialsBadge name={user.name} image={user.image} size="sm" rounded="circle" soft />
                            {user.name}
                            {user.phone && <span className="text-[#9C9C9C]">· {user.phone}</span>}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] text-[#9C9C9C]">Only existing members of this community can be made admins.</p>
                </Field>
              </div>
            </div>

            <div className="mt-8 flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => navigate(`/communities/${communityId}`)}
                className="rounded-full border-gray-200 bg-gray-100 px-8 text-xs text-gray-700 hover:bg-gray-200"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                disabled={updateMutation.isPending || Boolean(uploading)}
                className="flex items-center gap-2 rounded-full bg-black px-8 text-xs text-white hover:bg-gray-800"
              >
                {updateMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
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
