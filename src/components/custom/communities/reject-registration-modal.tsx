import { useEffect, useState } from "react"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { fieldClass, selectClass } from "@/components/custom/shared"
import { COMMUNITY_REJECT_REASONS } from "@/types/community"

interface RejectRegistrationModalProps {
  isOpen: boolean
  communityName: string
  isLoading?: boolean
  onClose: () => void
  onConfirm: (reason: string, message: string) => void
}

export function RejectRegistrationModal({ isOpen, communityName, isLoading, onClose, onConfirm }: RejectRegistrationModalProps) {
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="text-base font-semibold text-gray-900">Reject registration?</h2>
        <p className="mt-1 text-xs text-[#9C9C9C]">
          Tell {communityName || "them"} why, so they can fix it and register again.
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
            <label className="mb-1.5 block text-xs text-gray-700">Message to the applicant</label>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Please add your registration certificate and the full committee list."
              className={fieldClass}
            />
          </div>
        </div>

        <div className="mt-6 flex items-center gap-3">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isLoading}
            className="rounded-full border-gray-200 px-5 text-xs"
          >
            Cancel
          </Button>
          <Button
            onClick={() => onConfirm(reason, message.trim())}
            disabled={isLoading}
            className="flex items-center gap-2 rounded-full bg-black px-5 text-xs text-white hover:bg-gray-800"
          >
            {isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Reject
          </Button>
        </div>
      </div>
    </div>
  )
}
