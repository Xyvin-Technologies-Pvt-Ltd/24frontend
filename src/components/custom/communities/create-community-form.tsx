import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Globe, Loader2, Lock, Plus, Trash2 } from "lucide-react"
import { TopBar } from "@/components/custom/top-bar"
import { Button } from "@/components/ui/button"
import { ToastContainer } from "@/components/ui/toast"
import { BreadcrumbTrail, InitialsBadge, Panel, fieldClass, getErrorMessage, selectClass } from "@/components/custom/shared"
import { CertificatePicker, CoverPicker, FormField, LogoPicker, PeoplePicker, type CertificateValue } from "./community-form-parts"
import { useToast } from "@/hooks/useToast"
import { useSimpleDistricts } from "@/hooks/useDistricts"
import { useCreateCommunity } from "@/hooks/useCommunities"
import { communityService } from "@/services/communityService"
import { cn } from "@/lib/utils"
import {
  COMMUNITY_CATEGORIES,
  COUNTRIES,
  type CommunityJoinRule,
  type CommunityUserRef,
  type InvitedMember,
} from "@/types/community"

const DRAFT_KEY = "communityCreateDraft"

//* every new community starts with at least this many invited members
const MIN_INVITES = 2
const emptyInvite = (): InvitedMember => ({ name: "", phone: "", role: "member" })
const MIN_INVITES_ROWS: InvitedMember[] = Array.from({ length: MIN_INVITES }, emptyInvite)
const padInvites = (list: InvitedMember[]) =>
  list.length >= MIN_INVITES ? list : [...list, ...Array.from({ length: MIN_INVITES - list.length }, emptyInvite)]

interface Details {
  name: string
  category: string
  phone: string
  email: string
  country: string
  district: string
  region: string
  about: string
  who_can_join: CommunityJoinRule
  rules: string
  registration_number: string
  logo: string
  cover_image: string
}

const EMPTY_DETAILS: Details = {
  name: "",
  category: "",
  phone: "",
  email: "",
  country: "India",
  district: "",
  region: "",
  about: "",
  who_can_join: "anyone",
  rules: "",
  registration_number: "",
  logo: "",
  cover_image: "",
}

interface Draft {
  details: Details
  certificate: CertificateValue
  admins: CommunityUserRef[]
  coAdmins: CommunityUserRef[]
  invites: InvitedMember[]
}

const readDraft = (): Draft | null => {
  try {
    const raw = localStorage.getItem(DRAFT_KEY)
    return raw ? (JSON.parse(raw) as Draft) : null
  } catch {
    return null
  }
}

const searchUsers = async (term: string): Promise<CommunityUserRef[]> => {
  const res = await communityService.searchUsers(term)
  return res.data || []
}

function VisibilityOption({
  active,
  onClick,
  icon,
  title,
  text,
}: {
  active: boolean
  onClick: () => void
  icon: React.ReactNode
  title: string
  text: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left transition-colors",
        active ? "border-[#8B5CF6] bg-[#F6F1FE]" : "border-gray-200 hover:bg-gray-50"
      )}
    >
      <span className={cn("mt-0.5 flex h-4 w-4 items-center justify-center rounded-full border-2", active ? "border-[#4B1D8F]" : "border-gray-300")}>
        {active && <span className="h-2 w-2 rounded-full bg-[#4B1D8F]" />}
      </span>
      <span>
        <span className="flex items-center gap-1.5 text-xs font-medium text-[#161616]">
          {icon}
          {title}
        </span>
        <span className="text-[11px] text-[#9C9C9C]">{text}</span>
      </span>
    </button>
  )
}

export function CreateCommunityForm() {
  const navigate = useNavigate()
  const { toasts, removeToast, success, error: showError, info } = useToast()
  const { data: districtsResponse } = useSimpleDistricts()
  const createMutation = useCreateCommunity()
  const districts: { _id: string; name: string }[] = districtsResponse?.data || []

  const [step, setStep] = useState(1)
  const [details, setDetails] = useState<Details>(EMPTY_DETAILS)
  const [certificate, setCertificate] = useState<CertificateValue>({})
  const [admins, setAdmins] = useState<CommunityUserRef[]>([])
  const [coAdmins, setCoAdmins] = useState<CommunityUserRef[]>([])
  const [invites, setInvites] = useState<InvitedMember[]>(MIN_INVITES_ROWS)

  useEffect(() => {
    const draft = readDraft()
    if (draft) {
      setDetails({ ...EMPTY_DETAILS, ...draft.details })
      setCertificate(draft.certificate || {})
      setAdmins(draft.admins || [])
      setCoAdmins(draft.coAdmins || [])
      setInvites(padInvites(draft.invites || []))
      info("Draft restored", "We loaded the community you saved as a draft.")
    }
  }, [info])

  const set = <K extends keyof Details>(key: K, value: Details[K]) => setDetails((prev) => ({ ...prev, [key]: value }))
  const inIndia = details.country === "India"

  const saveDraft = () => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ details, certificate, admins, coAdmins, invites }))
      success("Draft saved", "You can come back and finish it later on this browser.")
    } catch {
      showError("Couldn't save the draft", "Your browser blocked local storage.")
    }
  }

  const validateStep1 = () => {
    if (!details.name.trim() || details.name.trim().length < 3) return "Community name needs at least 3 characters"
    if (!details.category) return "Pick a category"
    if (!details.country) return "Pick a country"
    if (inIndia ? !details.district : !details.region.trim()) return "Pick the district / region"
    if (!details.about.trim()) return "Add a short description"
    if (details.email && !/^\S+@\S+\.\S+$/.test(details.email)) return "Enter a valid email address"
    return null
  }

  const validateStep2 = () => {
    if (!admins.length) return "Pick at least one admin. The first one becomes the creator."
    const bad = invites.find((m) => m.phone.trim() && !/^\+?[0-9 ]{7,16}$/.test(m.phone.trim()))
    if (bad) return `Check the phone number for ${bad.name || "an invited member"}`
    const phones = invites.map((m) => m.phone.replace(/\s/g, "")).filter(Boolean)
    if (phones.length < MIN_INVITES) return `Invite at least ${MIN_INVITES} members to create a community`
    if (new Set(phones).size !== phones.length) return "Each invited member needs a different phone number"
    return null
  }

  const next = () => {
    const error = step === 1 ? validateStep1() : validateStep2()
    if (error) return showError(error)
    setStep((s) => s + 1)
  }

  const create = async () => {
    try {
      await createMutation.mutateAsync({
        name: details.name.trim(),
        category: details.category,
        about: details.about.trim(),
        who_can_join: details.who_can_join,
        country: details.country,
        district: inIndia ? details.district : null,
        region: inIndia ? "" : details.region.trim(),
        phone: details.phone.trim(),
        email: details.email.trim(),
        rules: details.rules.trim(),
        registration_number: details.registration_number.trim(),
        ...(certificate.url ? { registration_certificate: certificate } : {}),
        logo: details.logo,
        cover_image: details.cover_image,
        admins: admins.map((a) => a._id),
        co_admins: coAdmins.filter((c) => !admins.some((a) => a._id === c._id)).map((c) => c._id),
        invited_members: invites.filter((m) => m.phone.trim()).map((m) => ({ ...m, phone: m.phone.trim() })),
      })
      try {
        localStorage.removeItem(DRAFT_KEY)
      } catch {
        /* storage unavailable — nothing to clear */
      }
      success("Community created", `${details.name} is live.`)
      setTimeout(() => navigate("/communities"), 700)
    } catch (err) {
      showError("Couldn't create the community", getErrorMessage(err, "Please try again."))
    }
  }

  const districtName = districts.find((d) => d._id === details.district)?.name

  return (
    <div className="flex h-screen flex-col">
      <TopBar />
      <div className="flex-1 overflow-y-auto bg-gray-50 pt-[100px] pr-8 pb-8 pl-0">
        <div className="mb-5">
          <BreadcrumbTrail items={[{ label: "Communities", onClick: () => navigate("/communities") }, { label: "Create Community" }]} />
        </div>

        <Panel className="px-6 py-6">
          <div className="mb-1 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#161616]">
              {step === 1 ? "Start a community" : step === 2 ? "Admins & members" : "Review and create"}
            </h2>
            <span className="text-xs text-[#9C9C9C]">Step {step} of 3</span>
          </div>
          <p className="mb-5 text-[11px] text-[#9C9C9C]">{step === 1 ? "* Required" : step === 2 ? "Who runs the community, and who to invite" : "Check everything before it goes live"}</p>

          {step === 1 && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="flex items-center gap-3 md:col-span-2">
                <LogoPicker value={details.logo} onChange={(url) => set("logo", url)} onError={showError} layout="tile" />
                <div className="flex-1">
                  <CoverPicker value={details.cover_image} onChange={(url) => set("cover_image", url)} onError={showError} label="Add cover photo" tall />
                </div>
              </div>

              <FormField label="Community name" required className="md:col-span-2">
                <input className={fieldClass} value={details.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Kochi Residents Welfare Forum" />
              </FormField>

              <FormField label="Category" required className="md:col-span-2">
                <div className="flex flex-wrap gap-2">
                  {COMMUNITY_CATEGORIES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => set("category", c)}
                      className={cn(
                        "rounded-full px-3.5 py-1.5 text-xs transition-colors",
                        details.category === c ? "bg-[#4B1D8F] text-white" : "bg-gray-100 text-[#303030] hover:bg-gray-200"
                      )}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </FormField>

              <FormField label="Phone Number">
                <input className={fieldClass} value={details.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+91 484 220 1100" />
              </FormField>
              <FormField label="Email ID">
                <input type="email" className={fieldClass} value={details.email} onChange={(e) => set("email", e.target.value)} placeholder="community@example.com" />
              </FormField>

              <FormField label="Country" required>
                <select className={selectClass} value={details.country} onChange={(e) => set("country", e.target.value)}>
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="District / Region" required>
                {inIndia ? (
                  <select className={selectClass} value={details.district} onChange={(e) => set("district", e.target.value)}>
                    <option value="">Select</option>
                    {districts.map((d) => (
                      <option key={d._id} value={d._id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input className={fieldClass} value={details.region} onChange={(e) => set("region", e.target.value)} placeholder="e.g. Dubai" />
                )}
              </FormField>

              <FormField label="Short description" required className="md:col-span-2">
                <textarea rows={3} className={fieldClass} value={details.about} onChange={(e) => set("about", e.target.value)} placeholder="What the community does and who it's for" />
              </FormField>

              <FormField label="Who can see posts?" required className="md:col-span-2">
                <div className="space-y-2">
                  <VisibilityOption
                    active={details.who_can_join === "anyone"}
                    onClick={() => set("who_can_join", "anyone")}
                    icon={<Globe className="h-3.5 w-3.5" />}
                    title="Public"
                    text="Anyone on MMC can see posts and join"
                  />
                  <VisibilityOption
                    active={details.who_can_join !== "anyone"}
                    onClick={() => set("who_can_join", "approval")}
                    icon={<Lock className="h-3.5 w-3.5" />}
                    title="Private"
                    text="Only members see posts. Others send a request"
                  />
                </div>
              </FormField>

              <FormField label="Community rules" hint="optional" className="md:col-span-2">
                <input className={fieldClass} value={details.rules} onChange={(e) => set("rules", e.target.value)} placeholder="e.g. Be respectful. No ads or forwards." />
              </FormField>

              <div className="rounded-xl bg-gray-50 p-4 md:col-span-2">
                <p className="text-xs font-medium text-[#161616]">
                  Registration details <span className="font-normal text-[#9C9C9C]">· optional</span>
                </p>
                <p className="mb-3 text-[11px] text-[#9C9C9C]">If your community is a registered society, trust or club, adding these helps us approve it faster.</p>
                <div className="space-y-3">
                  <FormField label="Registration number">
                    <input className={`${fieldClass} bg-white`} value={details.registration_number} onChange={(e) => set("registration_number", e.target.value)} placeholder="e.g. ER/123/2009" />
                  </FormField>
                  <FormField label="Registration certificate">
                    <CertificatePicker value={certificate} onChange={setCertificate} onError={showError} />
                  </FormField>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <FormField label="Admins" required>
                <PeoplePicker value={admins} onChange={setAdmins} search={searchUsers} queryKey="create-admins" placeholder="Search MMC members by name or phone" />
                <p className="mt-1 text-[11px] text-[#9C9C9C]">The first admin is shown as the community's creator.</p>
              </FormField>

              <FormField label="Co-admins" hint="optional">
                <PeoplePicker value={coAdmins} onChange={setCoAdmins} search={searchUsers} queryKey="create-coadmins" placeholder="Search MMC members" />
              </FormField>

              <FormField label="Invite members" required hint={`at least ${MIN_INVITES}`}>
                <div className="space-y-2">
                  {invites.map((m, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <input
                        className={fieldClass}
                        placeholder="Name"
                        value={m.name || ""}
                        onChange={(e) => setInvites((prev) => prev.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                      />
                      <input
                        className={fieldClass}
                        placeholder="Phone number"
                        value={m.phone}
                        onChange={(e) => setInvites((prev) => prev.map((x, j) => (j === i ? { ...x, phone: e.target.value } : x)))}
                      />
                      <select
                        className={`${selectClass} w-36`}
                        value={m.role}
                        onChange={(e) =>
                          setInvites((prev) => prev.map((x, j) => (j === i ? { ...x, role: e.target.value as InvitedMember["role"] } : x)))
                        }
                      >
                        <option value="member">Member</option>
                        <option value="co_admin">Co-admin</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => setInvites((prev) => prev.filter((_, j) => j !== i))}
                        disabled={invites.length <= MIN_INVITES}
                        title={invites.length <= MIN_INVITES ? `At least ${MIN_INVITES} members are required` : undefined}
                        className="rounded-full p-2 text-gray-400 hover:bg-gray-100 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-gray-400"
                        aria-label="Remove invite"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setInvites((prev) => [...prev, { name: "", phone: "", role: "member" }])}
                    className="flex items-center gap-1.5 text-xs text-[#3B82C4] hover:underline"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add a person
                  </button>
                </div>
              </FormField>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div className="flex items-center gap-4 rounded-2xl bg-[#EDF1FD] px-5 py-4">
                <InitialsBadge name={details.name || "C"} image={details.logo} size="lg" rounded="circle" />
                <div>
                  <p className="text-sm font-semibold text-[#161616]">{details.name}</p>
                  <p className="text-xs text-[#717171]">
                    {details.category} · {details.who_can_join === "anyone" ? "Public" : "Private"} ·{" "}
                    {[details.country, inIndia ? districtName : details.region].filter(Boolean).join(" · ")}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 text-xs md:grid-cols-2">
                <div>
                  <p className="mb-1 text-[11px] text-[#9C9C9C]">Short description</p>
                  <p className="text-[#303030]">{details.about}</p>
                </div>
                <div>
                  <p className="mb-1 text-[11px] text-[#9C9C9C]">Contact</p>
                  <p className="text-[#303030]">{[details.phone, details.email].filter(Boolean).join(" · ") || "—"}</p>
                </div>
                <div>
                  <p className="mb-1 text-[11px] text-[#9C9C9C]">Admins</p>
                  <p className="text-[#303030]">
                    {admins.map((a, i) => `${a.name}${i === 0 ? " (creator)" : ""}`).join(", ")}
                    {coAdmins.length ? ` · Co-admins: ${coAdmins.map((c) => c.name).join(", ")}` : ""}
                  </p>
                </div>
                <div>
                  <p className="mb-1 text-[11px] text-[#9C9C9C]">Invited</p>
                  <p className="text-[#303030]">{invites.filter((m) => m.phone.trim()).length || "No"} people</p>
                </div>
                <div>
                  <p className="mb-1 text-[11px] text-[#9C9C9C]">Rules</p>
                  <p className="text-[#303030]">{details.rules || "—"}</p>
                </div>
                <div>
                  <p className="mb-1 text-[11px] text-[#9C9C9C]">Registration</p>
                  <p className="text-[#303030]">
                    {[details.registration_number, certificate.name].filter(Boolean).join(" · ") || "—"}
                  </p>
                </div>
              </div>
              <p className="rounded-xl bg-[#E6F8ED] px-4 py-3 text-xs text-[#2AA65A]">
                Communities created by the MMC team go live straight away. The admins get a notification.
              </p>
            </div>
          )}

          <div className="mt-8 flex items-center justify-end gap-4">
            {step > 1 && (
              <Button
                variant="outline"
                onClick={() => setStep((s) => s - 1)}
                className="mr-auto rounded-full border-gray-200 bg-gray-100 px-6 text-xs text-gray-700 hover:bg-gray-200"
              >
                Back
              </Button>
            )}
            <button type="button" onClick={saveDraft} className="text-xs font-medium text-[#4B1D8F] hover:underline">
              Save as draft
            </button>
            {step < 3 ? (
              <Button onClick={next} className="rounded-full bg-black px-8 text-xs text-white hover:bg-gray-800">
                Continue
              </Button>
            ) : (
              <Button
                onClick={create}
                disabled={createMutation.isPending}
                className="flex items-center gap-2 rounded-full bg-black px-8 text-xs text-white hover:bg-gray-800"
              >
                {createMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Create community
              </Button>
            )}
          </div>
        </Panel>
      </div>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  )
}
