import { useEffect, useState } from "react"
import { ChevronLeft, ChevronRight, Loader2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { InitialsBadge, fieldClass, selectClass } from "@/components/custom/shared"
import { useCommunityPost } from "@/hooks/useCommunities"
import { cn } from "@/lib/utils"
import { CHANGE_FIELDS, COMMUNITY_REJECT_REASONS, SUSPEND_REASONS } from "@/types/community"

function ModalShell({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  )
}

function ModalActions({
  onCancel,
  onConfirm,
  confirmLabel,
  isLoading,
  disabled,
  tone = "dark",
}: {
  onCancel: () => void
  onConfirm: () => void
  confirmLabel: string
  isLoading?: boolean
  disabled?: boolean
  tone?: "dark" | "danger"
}) {
  return (
    <div className="mt-6 flex items-center justify-end gap-3">
      <Button
        variant="outline"
        onClick={onCancel}
        disabled={isLoading}
        className="rounded-full border-gray-200 bg-gray-100 px-5 text-xs text-gray-700 hover:bg-gray-200"
      >
        Cancel
      </Button>
      <Button
        onClick={onConfirm}
        disabled={isLoading || disabled}
        className={cn(
          "flex items-center gap-2 rounded-full px-5 text-xs text-white disabled:opacity-50",
          tone === "danger" ? "bg-[#F0383E] hover:bg-red-600" : "bg-black hover:bg-gray-800"
        )}
      >
        {isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        {confirmLabel}
      </Button>
    </div>
  )
}

// -----------------------------------------------------------------------------
// Reject this community?
// -----------------------------------------------------------------------------

interface RejectCommunityModalProps {
  isOpen: boolean
  creatorName?: string
  isLoading?: boolean
  onClose: () => void
  onConfirm: (reason: string, message: string) => void
}

export function RejectCommunityModal({ isOpen, creatorName, isLoading, onClose, onConfirm }: RejectCommunityModalProps) {
  const [reason, setReason] = useState(COMMUNITY_REJECT_REASONS[0])
  const [message, setMessage] = useState("")

  useEffect(() => {
    if (isOpen) {
      setReason(COMMUNITY_REJECT_REASONS[0])
      setMessage("")
    }
  }, [isOpen])

  if (!isOpen) return null
  return (
    <ModalShell onClose={onClose}>
      <h2 className="text-base font-semibold text-gray-900">Reject this community?</h2>
      <p className="mt-1 text-xs text-[#9C9C9C]">
        {creatorName || "The creator"} will be told why. Rejected communities can't be resubmitted.
      </p>
      <div className="mt-5 space-y-4">
        <div>
          <label className="mb-1.5 block text-xs text-gray-700">Reason</label>
          <select value={reason} onChange={(e) => setReason(e.target.value)} className={selectClass}>
            {COMMUNITY_REJECT_REASONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs text-gray-700">Message to the creator</label>
          <textarea
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="This looks like a page for selling products. Communities are for people to connect."
            className={fieldClass}
          />
        </div>
      </div>
      <ModalActions
        onCancel={onClose}
        onConfirm={() => onConfirm(reason, message.trim())}
        confirmLabel="Reject"
        isLoading={isLoading}
        tone="danger"
      />
    </ModalShell>
  )
}

// -----------------------------------------------------------------------------
// Ask for changes
// -----------------------------------------------------------------------------

interface AskForChangesModalProps {
  isOpen: boolean
  creatorName?: string
  isLoading?: boolean
  onClose: () => void
  onConfirm: (fields: string[], note: string) => void
}

export function AskForChangesModal({ isOpen, creatorName, isLoading, onClose, onConfirm }: AskForChangesModalProps) {
  const [fields, setFields] = useState<string[]>([])
  const [note, setNote] = useState("")

  useEffect(() => {
    if (isOpen) {
      setFields([])
      setNote("")
    }
  }, [isOpen])

  if (!isOpen) return null
  const toggle = (value: string) =>
    setFields((prev) => (prev.includes(value) ? prev.filter((f) => f !== value) : [...prev, value]))

  return (
    <ModalShell onClose={onClose}>
      <h2 className="text-base font-semibold text-gray-900">Ask for changes</h2>
      <p className="mt-1 text-xs text-[#9C9C9C]">
        The community stays pending. {creatorName || "The creator"} gets your note and can edit and send it again.
      </p>
      <p className="mb-2 mt-5 text-xs text-gray-700">What needs to change?</p>
      <div className="grid grid-cols-2 gap-x-4 gap-y-2">
        {CHANGE_FIELDS.map((field) => (
          <label key={field.value} className="flex cursor-pointer items-center gap-2 text-xs text-[#303030]">
            <input
              type="checkbox"
              className="h-4 w-4 accent-black"
              checked={fields.includes(field.value)}
              onChange={() => toggle(field.value)}
            />
            {field.label}
          </label>
        ))}
      </div>
      <div className="mt-4">
        <label className="mb-1.5 block text-xs text-gray-700">Note to the creator</label>
        <textarea
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Please use a clear community picture (logo or photo), not a screenshot."
          className={fieldClass}
        />
      </div>
      <ModalActions
        onCancel={onClose}
        onConfirm={() => onConfirm(fields, note.trim())}
        confirmLabel="Send to creator"
        isLoading={isLoading}
        disabled={fields.length === 0}
      />
    </ModalShell>
  )
}

// -----------------------------------------------------------------------------
// Suspend community? (with reason) — also used for "Hide community"
// -----------------------------------------------------------------------------

export type ModerationAction = "suspended" | "hidden"

interface SuspendCommunityModalProps {
  isOpen: boolean
  defaultAction?: ModerationAction
  isLoading?: boolean
  onClose: () => void
  onConfirm: (payload: { action: ModerationAction; reason: string; message: string }) => void
}

const ACTION_OPTIONS: { value: ModerationAction; label: string }[] = [
  { value: "suspended", label: "Suspend · Hidden from everyone, can be restored" },
  { value: "hidden", label: "Hide · Left out of search, members still see it" },
]

export function SuspendCommunityModal({ isOpen, defaultAction = "suspended", isLoading, onClose, onConfirm }: SuspendCommunityModalProps) {
  const [action, setAction] = useState<ModerationAction>(defaultAction)
  const [reason, setReason] = useState(SUSPEND_REASONS[0])
  const [message, setMessage] = useState("")

  useEffect(() => {
    if (isOpen) {
      setAction(defaultAction)
      setReason(SUSPEND_REASONS[0])
      setMessage("")
    }
  }, [isOpen, defaultAction])

  if (!isOpen) return null
  const isSuspend = action === "suspended"

  return (
    <ModalShell onClose={onClose}>
      <h2 className="text-base font-semibold text-gray-900">{isSuspend ? "Suspend community?" : "Hide community?"}</h2>
      <p className="mt-1 text-xs text-[#9C9C9C]">
        {isSuspend
          ? "Members can't post or see it while it's suspended. The community admin will be told why."
          : "It won't show up in search or suggestions. Members can still open and use it."}
      </p>
      <div className="mt-5 space-y-4">
        <div>
          <label className="mb-1.5 block text-xs text-gray-700">Action</label>
          <select value={action} onChange={(e) => setAction(e.target.value as ModerationAction)} className={selectClass}>
            {ACTION_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        {isSuspend && (
          <div>
            <label className="mb-1.5 block text-xs text-gray-700">Reason</label>
            <div className="flex flex-wrap gap-2">
              {SUSPEND_REASONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setReason(r)}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs transition-colors",
                    reason === r ? "bg-black text-white" : "bg-gray-100 text-[#303030] hover:bg-gray-200"
                  )}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        )}
        <div>
          <label className="mb-1.5 block text-xs text-gray-700">Message to the community admin</label>
          <textarea
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Most posts in the last week are product ads. Please remove them and contact us to restore the community."
            className={fieldClass}
          />
        </div>
      </div>
      <ModalActions
        onCancel={onClose}
        onConfirm={() => onConfirm({ action, reason, message: message.trim() })}
        confirmLabel={isSuspend ? "Suspend" : "Hide"}
        isLoading={isLoading}
        tone={isSuspend ? "danger" : "dark"}
      />
    </ModalShell>
  )
}

// -----------------------------------------------------------------------------
// View post (photo carousel). Optionally highlights one comment (Reports tab).
// -----------------------------------------------------------------------------

interface ViewPostModalProps {
  postId: string | null
  highlightCommentId?: string | null
  onClose: () => void
}

export function ViewPostModal({ postId, highlightCommentId, onClose }: ViewPostModalProps) {
  const { data, isLoading } = useCommunityPost(postId || "")
  const [index, setIndex] = useState(0)
  const post = data?.data

  useEffect(() => setIndex(0), [postId])

  if (!postId) return null
  const media = post?.media || []
  const communityName = typeof post?.community === "object" ? post?.community?.name : ""
  const highlighted = highlightCommentId ? post?.comments?.find((c) => c._id === highlightCommentId) : null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-900">View Post</h2>
          <button onClick={onClose} className="rounded-full p-1 text-gray-500 hover:bg-gray-100">
            <X className="h-4 w-4" />
          </button>
        </div>

        {isLoading || !post ? (
          <div className="flex h-40 items-center justify-center text-sm text-[#9C9C9C]">
            {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Post not found."}
          </div>
        ) : (
          <>
            <div className="mb-3 flex items-center gap-3">
              <InitialsBadge name={post.author?.name || "?"} image={post.author?.image} rounded="circle" soft />
              <div>
                <p className="text-sm font-medium text-[#161616]">{post.author?.name}</p>
                <p className="text-[11px] text-[#9C9C9C]">
                  {[communityName, new Date(post.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            </div>

            {media.length > 0 && (
              <>
                <div className="relative mb-2 overflow-hidden rounded-xl bg-gray-100">
                  <img src={media[index]} alt="" className="h-64 w-full object-cover" />
                  {media.length > 1 && (
                    <>
                      <span className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] text-white">
                        {index + 1} / {media.length}
                      </span>
                      <button
                        onClick={() => setIndex((i) => (i - 1 + media.length) % media.length)}
                        className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-1.5 shadow"
                        aria-label="Previous photo"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setIndex((i) => (i + 1) % media.length)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-1.5 shadow"
                        aria-label="Next photo"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>
                {media.length > 1 && (
                  <div className="mb-3 flex gap-2">
                    {media.map((url, i) => (
                      <button
                        key={url + i}
                        onClick={() => setIndex(i)}
                        className={cn("h-10 w-12 overflow-hidden rounded-md border-2", i === index ? "border-black" : "border-transparent")}
                      >
                        <img src={url} alt="" className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}

            <p className="text-sm text-[#303030]">{post.caption}</p>
            <p className="mt-3 text-[11px] text-[#9C9C9C]">
              {post.like_count} likes · {post.comment_count} comments
            </p>

            {highlightCommentId && (
              <div className="mt-4 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2">
                <p className="mb-1 text-[11px] font-medium text-orange-700">Reported comment</p>
                {highlighted ? (
                  <p className="text-xs text-[#303030]">
                    <span className="font-medium">{highlighted.user?.name}: </span>
                    {highlighted.text}
                  </p>
                ) : (
                  <p className="text-xs text-[#9C9C9C]">This comment has already been removed.</p>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
