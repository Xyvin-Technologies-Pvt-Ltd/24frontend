import { useEffect, useMemo, useState } from "react"
import { Loader2, RotateCcw, X } from "lucide-react"
import { TopBar } from "@/components/custom/top-bar"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { ToastContainer } from "@/components/ui/toast"
import { ConfirmationModal } from "@/components/custom/confirmation-modal"
import { BreadcrumbTrail, Panel, StatTile, fieldClass, getErrorMessage, selectClass } from "@/components/custom/shared"
import { useToast } from "@/hooks/useToast"
import { useHomePromo, useUpdateHomePromo } from "@/hooks/useHomePromo"
import { HOME_PROMO_ACTIONS, type HomePromoAvatar, type HomePromoButton } from "@/types/home-promo"
import { cn } from "@/lib/utils"

interface PromoForm {
  enabled: boolean
  title: string
  supporting_line: string
  buttons: HomePromoButton[]
  show_avatars: boolean
  dismissible: boolean
}

const EMPTY_FORM: PromoForm = {
  enabled: true,
  title: "",
  supporting_line: "",
  buttons: [],
  show_avatars: true,
  dismissible: true,
}

const SAMPLE_AVATARS: HomePromoAvatar[] = [
  { name: "A R", initials: "AR" },
  { name: "S K", initials: "SK" },
  { name: "F N", initials: "FN" },
]
const AVATAR_COLOURS = ["bg-[#2E7BC4]", "bg-[#1F7A4D]", "bg-[#B8325A]"]

const normalise = (form: PromoForm) =>
  JSON.stringify({
    ...form,
    title: form.title.trim(),
    supporting_line: form.supporting_line.trim(),
    buttons: form.buttons.map((b) => ({ label: b.label.trim(), action: b.action, url: b.action === "url" ? (b.url || "").trim() : "" })),
  })

export function HomePromoPage() {
  const { toasts, removeToast, success, error: showError } = useToast()
  const { data, isLoading } = useHomePromo()
  const updateMutation = useUpdateHomePromo()
  const promo = data?.data

  const [form, setForm] = useState<PromoForm>(EMPTY_FORM)
  const [isShowAgainOpen, setIsShowAgainOpen] = useState(false)

  const saved: PromoForm | null = useMemo(
    () =>
      promo
        ? {
            enabled: promo.enabled,
            title: promo.title,
            supporting_line: promo.supporting_line,
            buttons: promo.buttons.map((b) => ({ label: b.label, action: b.action, url: b.url || "" })),
            show_avatars: promo.show_avatars,
            dismissible: promo.dismissible,
          }
        : null,
    [promo]
  )

  useEffect(() => {
    if (saved) setForm(saved)
  }, [saved])

  const isDirty = saved ? normalise(form) !== normalise(saved) : false
  const set = <K extends keyof PromoForm>(key: K, value: PromoForm[K]) => setForm((f) => ({ ...f, [key]: value }))
  const setButton = (index: number, patch: Partial<HomePromoButton>) =>
    setForm((f) => ({ ...f, buttons: f.buttons.map((b, i) => (i === index ? { ...b, ...patch } : b)) }))

  const validate = () => {
    if (!form.title.trim()) return "Add a title"
    if (form.buttons.length === 0) return "Add at least one button"
    for (const b of form.buttons) {
      if (!b.label.trim()) return "Every button needs a label"
      if (b.action === "url" && !/^https?:\/\/\S+$/i.test((b.url || "").trim())) return "Links must start with http:// or https://"
    }
    return null
  }

  const save = async (extra: { show_again?: boolean } = {}) => {
    const problem = validate()
    if (problem) return showError("Check the box", problem)
    try {
      const response = await updateMutation.mutateAsync({
        enabled: form.enabled,
        title: form.title.trim(),
        supporting_line: form.supporting_line.trim(),
        buttons: form.buttons.map((b) => ({
          label: b.label.trim(),
          action: b.action,
          url: b.action === "url" ? (b.url || "").trim() : "",
        })),
        show_avatars: form.show_avatars,
        dismissible: form.dismissible,
        ...extra,
      })
      success("Saved", response.message)
      setIsShowAgainOpen(false)
    } catch (err) {
      showError("Save failed", getErrorMessage(err, "Unable to save the home promotion box."))
    }
  }

  //* the on/off switch saves straight away (like the Clean Green Keralam program switch)
  const toggleEnabled = async (enabled: boolean) => {
    try {
      await updateMutation.mutateAsync({ enabled })
      setForm((f) => ({ ...f, enabled }))
      success(enabled ? "Box switched on" : "Box switched off", enabled ? "Members see it on the home screen again." : "Members no longer see it on the home screen.")
    } catch (err) {
      showError("Action failed", getErrorMessage(err, "Unable to update the box."))
    }
  }

  const avatars = (promo?.preview_avatars?.length ? promo.preview_avatars : SAMPLE_AVATARS).slice(0, 3)
  const stats = promo?.stats

  return (
    <div className="flex h-screen flex-col">
      <TopBar />
      <div className="flex-1 overflow-y-auto bg-gray-50 pt-[100px] pr-8 pb-8 pl-0">
        <div className="mb-5 flex items-center justify-between gap-4">
          <BreadcrumbTrail items={[{ label: "Home Promotion Box" }]} />
          <div className="flex items-center gap-2.5 rounded-full border border-gray-200 bg-white px-3.5 py-1.5">
            <span className="text-xs font-medium text-[#161616]">{promo?.enabled ? "Showing on home" : "Switched off"}</span>
            <Switch
              checked={Boolean(promo?.enabled)}
              disabled={isLoading || updateMutation.isPending}
              onCheckedChange={toggleEnabled}
              aria-label="Show the promotion box on the app home screen"
            />
          </div>
        </div>

        {isLoading || !promo ? (
          <div className="flex h-64 items-center justify-center text-sm text-gray-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading...
          </div>
        ) : (
          <>
            <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-3">
              <StatTile label="Registered members" value={stats?.member_count ?? 0} />
              <StatTile label="Closed the box" value={stats?.closed_count ?? 0} />
              <StatTile label="Seeing it now" value={stats?.showing_to ?? 0} />
            </div>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
              {/* ---------------- Form ---------------- */}
              <Panel className="px-6 py-5 xl:col-span-3">
                <h2 className="text-sm font-semibold text-[#161616]">Box content</h2>
                <p className="mb-5 mt-1 text-xs text-[#737373]">
                  A small box on the MMC home screen, shown to all registered members. Changes reach the app straight away, no app release needed.
                </p>

                <div className="space-y-4">
                  <label className="block">
                    <span className="mb-1.5 flex justify-between text-xs font-medium text-[#303030]">
                      Title <span className="font-normal text-[#9C9C9C]">{form.title.length}/120</span>
                    </span>
                    <input className={fieldClass} maxLength={120} value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="MMC is better with the community." />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 flex justify-between text-xs font-medium text-[#303030]">
                      Supporting line <span className="font-normal text-[#9C9C9C]">{form.supporting_line.length}/200</span>
                    </span>
                    <textarea
                      className={cn(fieldClass, "min-h-[72px] resize-none")}
                      maxLength={200}
                      value={form.supporting_line}
                      onChange={(e) => set("supporting_line", e.target.value)}
                      placeholder="Start your own community or join one near you, from your city to your cause."
                    />
                  </label>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-xs font-medium text-[#303030]">Buttons</span>
                      {form.buttons.length < 2 && (
                        <button
                          className="text-xs font-medium text-[#3B82C4] hover:underline"
                          onClick={() => set("buttons", [...form.buttons, { label: "", action: "start_community", url: "" }])}
                        >
                          + Add button
                        </button>
                      )}
                    </div>
                    <div className="space-y-3">
                      {form.buttons.map((button, index) => (
                        <div key={index} className="rounded-xl border border-[#ECECEC] p-3">
                          <div className="mb-2 flex items-center justify-between">
                            <span className="text-[11px] font-medium uppercase tracking-wide text-[#9C9C9C]">
                              {index === 0 ? "Main button (filled)" : "Second button (outline)"}
                            </span>
                            {form.buttons.length > 1 && (
                              <button
                                className="rounded-full p-1 text-[#9C9C9C] hover:bg-gray-100"
                                title="Remove button"
                                onClick={() => set("buttons", form.buttons.filter((_, i) => i !== index))}
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                            <input className={fieldClass} maxLength={30} value={button.label} onChange={(e) => setButton(index, { label: e.target.value })} placeholder="Button label" />
                            <select className={selectClass} value={button.action} onChange={(e) => setButton(index, { action: e.target.value as HomePromoButton["action"] })}>
                              {HOME_PROMO_ACTIONS.map((a) => (
                                <option key={a.value} value={a.value}>{a.label}</option>
                              ))}
                            </select>
                            {button.action === "url" && (
                              <input className={cn(fieldClass, "md:col-span-2")} value={button.url || ""} onChange={(e) => setButton(index, { url: e.target.value })} placeholder="https://..." />
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3 rounded-xl bg-[#F7F7F8] p-4">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-xs font-medium text-[#161616]">Show member pictures</p>
                        <p className="text-[11px] text-[#737373]">Three people who recently joined a community, next to the title.</p>
                      </div>
                      <Switch checked={form.show_avatars} onCheckedChange={(v) => set("show_avatars", v)} aria-label="Show member pictures" />
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-xs font-medium text-[#161616]">Members can close the box</p>
                        <p className="text-[11px] text-[#737373]">After closing it, the box stays hidden for that member.</p>
                      </div>
                      <Switch checked={form.dismissible} onCheckedChange={(v) => set("dismissible", v)} aria-label="Members can close the box" />
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#F1F1F1] pt-4">
                  <Button
                    variant="outline"
                    className="rounded-full text-xs"
                    disabled={updateMutation.isPending || (stats?.closed_count ?? 0) === 0}
                    onClick={() => setIsShowAgainOpen(true)}
                    title={(stats?.closed_count ?? 0) === 0 ? "Nobody has closed the box yet" : undefined}
                  >
                    <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Show again to members who closed it
                  </Button>
                  <div className="flex gap-2">
                    <Button variant="outline" className="rounded-full text-xs" disabled={!isDirty || updateMutation.isPending} onClick={() => saved && setForm(saved)}>
                      Discard
                    </Button>
                    <Button className="rounded-full bg-black text-xs text-white hover:bg-gray-800" disabled={!isDirty || updateMutation.isPending} onClick={() => save()}>
                      {updateMutation.isPending && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                      Save changes
                    </Button>
                  </div>
                </div>
              </Panel>

              {/* ---------------- Preview ---------------- */}
              <Panel className="px-6 py-5 xl:col-span-2">
                <h2 className="text-sm font-semibold text-[#161616]">Preview</h2>
                <p className="mb-4 mt-1 text-xs text-[#737373]">How it looks on the app home screen.</p>
                <div className={cn("mx-auto max-w-[340px] rounded-[28px] bg-white p-3 shadow-[0_0_0_1px_#ECECEC]", !form.enabled && "opacity-50")}>
                  <div className="relative rounded-2xl bg-[#EEF0FB] px-4 pb-4 pt-4">
                    {form.dismissible && (
                      <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-white/80 text-[#737373]">
                        <X className="h-3 w-3" />
                      </span>
                    )}
                    <div className="flex items-start gap-2.5 pr-5">
                      {form.show_avatars && (
                        <div className="flex shrink-0 -space-x-2 pt-0.5">
                          {avatars.map((a, i) =>
                            a.image ? (
                              <img key={i} src={a.image} alt={a.name} className="h-7 w-7 rounded-full border-2 border-white object-cover" />
                            ) : (
                              <span key={i} className={cn("flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-[9px] font-semibold text-white", AVATAR_COLOURS[i % 3])}>
                                {a.initials}
                              </span>
                            )
                          )}
                        </div>
                      )}
                      <p className="text-[15px] font-bold leading-snug text-[#161616]">{form.title || "Title"}</p>
                    </div>
                    {form.supporting_line && <p className="mt-2 text-xs leading-relaxed text-[#5F6170]">{form.supporting_line}</p>}
                    <div className="mt-3 flex gap-2">
                      {form.buttons.map((b, i) => (
                        <span
                          key={i}
                          className={cn(
                            "flex-1 truncate rounded-full px-3 py-2 text-center text-[11px] font-medium",
                            i === 0 ? "bg-black text-white" : "border border-[#D9D9D9] bg-white text-[#161616]"
                          )}
                        >
                          {b.label || "Button"}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                {!form.enabled && <p className="mt-3 text-center text-xs text-[#9C9C9C]">The box is switched off, so members don't see it.</p>}
              </Panel>
            </div>
          </>
        )}
      </div>

      <ConfirmationModal
        isOpen={isShowAgainOpen}
        onClose={() => setIsShowAgainOpen(false)}
        onConfirm={() => save({ show_again: true })}
        title="Show the box again"
        message={`The box will come back on the home screen for the ${stats?.closed_count ?? 0} members who closed it. Any unsaved changes are saved too.`}
        confirmText={updateMutation.isPending ? "Saving..." : "Show again"}
        disabled={updateMutation.isPending}
      />
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  )
}
