import { useEffect, useState } from "react"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { fieldClass } from "@/components/custom/shared"
import { formatDriveDay, organiserName } from "./drive-status"
import type { GreenDrive } from "@/types/green-kerala"

interface ReviewDriveModalProps {
  mode: "approve" | "reject" | null
  drive: GreenDrive | null
  isLoading?: boolean
  onClose: () => void
  onConfirm: (reason?: string) => void
}

export function ReviewDriveModal({ mode, drive, isLoading, onClose, onConfirm }: ReviewDriveModalProps) {
  const [reason, setReason] = useState("")

  useEffect(() => {
    if (mode) setReason("")
  }, [mode])

  if (!mode || !drive) return null

  const isApprove = mode === "approve"
  const summary = [drive.spot?.name || drive.name, formatDriveDay(drive.start_at), organiserName(drive)].join(" · ")

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="text-base font-semibold text-gray-900">
          {isApprove ? "Approve and publish this drive?" : "Reject this drive?"}
        </h2>
        <p className="mt-1 text-xs text-[#8FA3C7]">{summary}</p>

        {!isApprove && (
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason for the organiser (optional)"
            className={`${fieldClass} mt-4`}
          />
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isLoading}
            className="rounded-full border-gray-200 bg-gray-100 px-5 text-xs text-gray-700 hover:bg-gray-200"
          >
            Cancel
          </Button>
          <Button
            onClick={() => onConfirm(isApprove ? undefined : reason.trim())}
            disabled={isLoading}
            className={`flex items-center gap-2 rounded-full px-5 text-xs text-white ${
              isApprove ? "bg-black hover:bg-gray-800" : "bg-[#F0383E] hover:bg-red-600"
            }`}
          >
            {isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {isApprove ? "Approve & Publish" : "Reject"}
          </Button>
        </div>
      </div>
    </div>
  )
}
