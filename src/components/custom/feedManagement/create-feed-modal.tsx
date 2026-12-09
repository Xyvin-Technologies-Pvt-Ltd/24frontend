import { useEffect, useRef, useState } from "react"
import { ImagePlus, Loader2, X } from "lucide-react"
import { Modal } from "@/components/ui/modal"
import { Button } from "@/components/ui/button"
import { useCreatePost } from "@/hooks/usePosts"
import { uploadService } from "@/services/uploadService"

// Must stay in sync with ALLOWED_MIME_TYPES in the backend upload route
const IMAGE_TYPES = ["image/png", "image/jpg", "image/jpeg"]
const VIDEO_TYPES = ["video/mp4", "video/quicktime"]
const MAX_FILE_SIZE_MB = 50

interface CreateFeedModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: (message: string) => void
  onError: (message: string) => void
}

const getErrorMessage = (err: unknown, fallback: string) => {
  const apiMessage = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
  return apiMessage || (err instanceof Error ? err.message : fallback)
}

export function CreateFeedModal({ isOpen, onClose, onSuccess, onError }: CreateFeedModalProps) {
  const [content, setContent] = useState("")
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const createPostMutation = useCreatePost()

  const isSubmitting = isUploading || createPostMutation.isPending
  const isVideo = !!file && VIDEO_TYPES.includes(file.type)

  // Release the object URL when the preview changes or the modal unmounts
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const resetForm = () => {
    setContent("")
    setFile(null)
    setPreviewUrl(null)
    setFieldError(null)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const handleClose = () => {
    if (isSubmitting) return
    resetForm()
    onClose()
  }

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0]
    if (!selected) return

    if (![...IMAGE_TYPES, ...VIDEO_TYPES].includes(selected.type)) {
      setFieldError("Only PNG, JPG, JPEG, MP4 or MOV files are allowed")
      event.target.value = ""
      return
    }
    if (selected.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      setFieldError(`File size must be under ${MAX_FILE_SIZE_MB}MB`)
      event.target.value = ""
      return
    }

    setFieldError(null)
    setFile(selected)
    setPreviewUrl(URL.createObjectURL(selected))
  }

  const handleRemoveFile = () => {
    setFile(null)
    setPreviewUrl(null)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const handleSubmit = async () => {
    const trimmed = content.trim()
    if (!trimmed) {
      setFieldError("Caption is required")
      return
    }
    setFieldError(null)

    try {
      let mediaUrl: string | undefined
      if (file) {
        setIsUploading(true)
        const upload = await uploadService.uploadFile(file, "feeds")
        setIsUploading(false)
        if (!upload.success || !upload.data.url) {
          throw new Error(upload.message || "Media upload failed")
        }
        mediaUrl = upload.data.url
      }

      const response = await createPostMutation.mutateAsync({
        type: isVideo ? "video" : "image",
        content: trimmed,
        ...(mediaUrl ? { media: mediaUrl } : {}),
        status: "approved",
      })

      onSuccess(response.message || "Feed created successfully")
      resetForm()
      onClose()
    } catch (err) {
      setIsUploading(false)
      onError(getErrorMessage(err, "Failed to create feed"))
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} className="max-w-lg">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">Create Feed</h2>
          <button
            onClick={handleClose}
            disabled={isSubmitting}
            className="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Caption <span className="text-red-500">*</span>
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write something..."
              rows={4}
              disabled={isSubmitting}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-200 resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Media <span className="text-xs font-normal text-gray-400">(optional image or video)</span>
            </label>

            {file && previewUrl ? (
              <div className="relative overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
                {isVideo ? (
                  <video src={previewUrl} controls className="max-h-64 w-full object-contain" />
                ) : (
                  <img src={previewUrl} alt="Feed media preview" className="max-h-64 w-full object-contain" />
                )}
                <button
                  type="button"
                  onClick={handleRemoveFile}
                  disabled={isSubmitting}
                  className="absolute right-2 top-2 rounded-full bg-black/60 p-1 text-white hover:bg-black/80 disabled:opacity-50"
                  aria-label="Remove media"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isSubmitting}
                className="flex w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-300 py-8 text-sm text-gray-500 hover:border-gray-400 hover:bg-gray-50"
              >
                <ImagePlus className="h-6 w-6" />
                Click to upload (PNG, JPG, MP4, MOV · max {MAX_FILE_SIZE_MB}MB)
              </button>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept={[...IMAGE_TYPES, ...VIDEO_TYPES].join(",")}
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {fieldError && <p className="text-sm text-red-500">{fieldError}</p>}
          <p className="text-xs text-gray-400">
            Feeds created here are published immediately under your admin account.
          </p>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={isSubmitting}
            className="px-6 py-2 border-gray-300 text-gray-700 hover:bg-gray-50 rounded-full"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting || !content.trim()}
            className="px-6 py-2 bg-black hover:bg-gray-800 text-white rounded-full"
          >
            {isSubmitting ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                {isUploading ? "Uploading..." : "Creating..."}
              </span>
            ) : (
              "Create"
            )}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
