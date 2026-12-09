import { useEffect, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { Loader2 } from "lucide-react"
import { TopBar } from "@/components/custom/top-bar"
import { Button } from "@/components/ui/button"
import { ToastContainer } from "@/components/ui/toast"
import { BreadcrumbTrail, Panel, fieldClass, getErrorMessage, selectClass } from "@/components/custom/shared"
import { CertificatePicker, CoverPicker, FormField, LogoPicker, PeoplePicker, type CertificateValue } from "./community-form-parts"
import { useToast } from "@/hooks/useToast"
import { useSimpleDistricts } from "@/hooks/useDistricts"
import { useCommunity, useUpdateCommunity } from "@/hooks/useCommunities"
import { communityService } from "@/services/communityService"
import {
  COMMUNITY_CATEGORIES,
  toCurrentCategory,
  COUNTRIES,
  type CommunityFormData,
  type CommunityJoinRule,
  type CommunityUserRef,
} from "@/types/community"

interface FormState {
  name: string
  category: string
  who_can_join: CommunityJoinRule
  country: string
  district: string
  region: string
  about: string
  rules: string
  registration_number: string
  logo: string
  cover_image: string
}

const EMPTY_FORM: FormState = {
  name: "",
  category: COMMUNITY_CATEGORIES[0],
  who_can_join: "anyone",
  country: "India",
  district: "",
  region: "",
  about: "",
  rules: "",
  registration_number: "",
  logo: "",
  cover_image: "",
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
  const [certificate, setCertificate] = useState<CertificateValue>({})
  const [admins, setAdmins] = useState<CommunityUserRef[]>([])

  useEffect(() => {
    if (!community) return
    setForm({
      name: community.name || "",
      category: toCurrentCategory(community.category) || COMMUNITY_CATEGORIES[0],
      who_can_join: community.who_can_join === "anyone" ? "anyone" : "approval",
      country: community.country || "India",
      district: community.district?._id || "",
      region: community.region || "",
      about: community.about || "",
      rules: community.rules || "",
      registration_number: community.registration_number || "",
      logo: community.logo || "",
      cover_image: community.cover_image || "",
    })
    setCertificate(community.registration_certificate || {})
    setAdmins(community.admins || [])
  }, [community])

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((prev) => ({ ...prev, [key]: value }))
  const inIndia = form.country === "India"
  const creatorId = community?.admins?.find((a) => a.is_creator)?._id

  const searchMembers = async (term: string) => {
    const res = await communityService.getMembers(communityId, { search: term, limit: 8 })
    return (res.data || []).map((m) => m.user)
  }

  const handleSave = async () => {
    if (!form.name.trim()) return showError("Community name is required")
    if (!admins.length) return showError("A community needs at least one admin")

    const payload: CommunityFormData = {
      ...form,
      name: form.name.trim(),
      district: inIndia ? form.district || null : null,
      region: inIndia ? "" : form.region.trim(),
      registration_certificate: certificate.url ? certificate : { name: "", url: "", size: 0 },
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
              <FormField label="Logo">
                <LogoPicker value={form.logo} onChange={(url) => update("logo", url)} onError={showError} name={form.name || "C"} />
              </FormField>
              <FormField label="Cover photo">
                <CoverPicker value={form.cover_image} onChange={(url) => update("cover_image", url)} onError={showError} tall />
              </FormField>

              <FormField label="Community name" className="md:col-span-2">
                <input className={fieldClass} value={form.name} onChange={(e) => update("name", e.target.value)} />
              </FormField>

              <FormField label="Category">
                <select className={selectClass} value={form.category} onChange={(e) => update("category", e.target.value)}>
                  {COMMUNITY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="Who can see posts?">
                <select
                  className={selectClass}
                  value={form.who_can_join}
                  onChange={(e) => update("who_can_join", e.target.value as CommunityJoinRule)}
                >
                  <option value="anyone">Public · anyone on MMC can see posts and join</option>
                  <option value="approval">Private · only members see posts, others send a request</option>
                </select>
              </FormField>

              <FormField label="Country">
                <select className={selectClass} value={form.country} onChange={(e) => update("country", e.target.value)}>
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="District / Region">
                {inIndia ? (
                  <select className={selectClass} value={form.district} onChange={(e) => update("district", e.target.value)}>
                    <option value="">Select</option>
                    {districts.map((d) => (
                      <option key={d._id} value={d._id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input className={fieldClass} value={form.region} placeholder="e.g. Dubai" onChange={(e) => update("region", e.target.value)} />
                )}
              </FormField>

              <FormField label="Short description" className="md:col-span-2">
                <textarea rows={3} className={fieldClass} value={form.about} onChange={(e) => update("about", e.target.value)} />
              </FormField>

              <FormField label="Community rules" className="md:col-span-2">
                <input className={fieldClass} value={form.rules} placeholder="Be respectful. No ads or forwards." onChange={(e) => update("rules", e.target.value)} />
              </FormField>

              <FormField label="Registration number">
                <input className={fieldClass} value={form.registration_number} placeholder="e.g. ER/123/2009" onChange={(e) => update("registration_number", e.target.value)} />
              </FormField>
              <FormField label="Registration certificate">
                <CertificatePicker value={certificate} onChange={setCertificate} onError={showError} />
              </FormField>

              <FormField label="Admins" className="md:col-span-2">
                <PeoplePicker
                  value={admins}
                  onChange={setAdmins}
                  search={searchMembers}
                  queryKey={`members-${communityId}`}
                  locked={creatorId ? [creatorId] : []}
                />
                <p className="mt-1 text-[11px] text-[#9C9C9C]">Only members of this community can be made admins. The creator always stays an admin.</p>
              </FormField>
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
                disabled={updateMutation.isPending}
                className="flex items-center gap-2 rounded-full bg-black px-8 text-xs text-white hover:bg-gray-800"
              >
                {updateMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save changes
              </Button>
            </div>
          </Panel>
        )}
      </div>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  )
}
