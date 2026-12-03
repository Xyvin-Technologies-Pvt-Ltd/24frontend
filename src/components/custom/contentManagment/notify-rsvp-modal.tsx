import { useEffect, useState } from "react"
import { Loader2, Send, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

interface NotifyRsvpModalProps {
  isOpen: boolean
  recipientCount: number
  defaultTitle: string
  isSending?: boolean
  onClose: () => void
  onSubmit: (payload: { title: string; message: string }) => void
}

const MAX_MESSAGE = 1000

export function NotifyRsvpModal({ isOpen, recipientCount, defaultTitle, isSending, onClose, onSubmit }: NotifyRsvpModalProps) {
  const [title, setTitle] = useState(defaultTitle.slice(0, 120))
  const [message, setMessage] = useState("")

  useEffect(() => {
    if (isOpen) {
      //* the server accepts titles up to 120 characters; long event names would otherwise be rejected
      setTitle(defaultTitle.slice(0, 120))
      setMessage("")
    }
  }, [isOpen, defaultTitle])

  if (!isOpen) return null

  const canSend = message.trim().length > 0 && !isSending

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl p-6 max-w-lg w-full shadow-xl">
        <div className="flex items-start justify-between mb-1">
          <h2 className="text-lg font-semibold text-gray-900">Send message</h2>
          <button onClick={onClose} disabled={isSending} className="rounded-full p-1 text-gray-500 hover:bg-gray-100">
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-sm text-gray-500 mb-5">
          {recipientCount} member{recipientCount === 1 ? "" : "s"} will get this as an in-app notification and a push notification.
        </p>

        <label className="block text-sm font-medium text-gray-700 mb-1.5">Title</label>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={120}
          placeholder="Event update"
          className="rounded-xl border-gray-300 mb-4"
        />

        <label className="block text-sm font-medium text-gray-700 mb-1.5">Message</label>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value.slice(0, MAX_MESSAGE))}
          rows={5}
          autoFocus
          placeholder="e.g. Gates open at 9:30 AM. Please carry your ID card."
          className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500"
        />
        <p className="text-right text-xs text-gray-400 mt-1">
          {message.length}/{MAX_MESSAGE}
        </p>

        <div className="flex gap-3 mt-5">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isSending}
            className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 border-gray-300 rounded-full"
          >
            Cancel
          </Button>
          <Button
            onClick={() => onSubmit({ title: title.trim(), message: message.trim() })}
            disabled={!canSend}
            className="flex-1 bg-black hover:bg-gray-800 text-white rounded-full flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            {isSending ? "Sending..." : "Submit"}
          </Button>
        </div>
      </div>
    </div>
  )
}
