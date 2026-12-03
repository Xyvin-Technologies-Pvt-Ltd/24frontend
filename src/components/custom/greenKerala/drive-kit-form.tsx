import { useEffect, useRef, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { FileText, Loader2, Upload } from "lucide-react"
import { TopBar } from "@/components/custom/top-bar"
import { Button } from "@/components/ui/button"
import { ConfirmationModal } from "@/components/custom/confirmation-modal"
import { ToastContainer } from "@/components/ui/toast"
import { BreadcrumbTrail, Panel, fieldClass, getErrorMessage, selectClass } from "@/components/custom/shared"
import { useToast } from "@/hooks/useToast"
import { useDeleteKitFile, useDriveKitFile, useSaveKitFile } from "@/hooks/useGreenKerala"
import { uploadService } from "@/services/uploadService"
import { KIT_FORMATS, type DriveKitFormat, type DriveKitFormData } from "@/types/green-kerala"

const LANGUAGES = ["English + Malayalam", "English", "Malayalam"]
const MAX_FILE_MB = 25
const ACCEPTED = "application/pdf,image/png,image/jpeg"

const formatBytes = (bytes = 0) =>
  bytes > 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`

const isImage = (type = "") => type.startsWith("image/")

const EMPTY_FORM: DriveKitFormData = {
  name: "",
  format: "banner",
  size_label: "",
  language: LANGUAGES[0],
  note: "",
  file_url: "",
  file_name: "",
  file_type: "",
  file_size: 0,
  format_note: "",
  preview_image: "",
}

export function DriveKitForm() {
  const { fileId = "" } = useParams<{ fileId: string }>()
  const isEdit = Boolean(fileId)
  const navigate = useNavigate()
  const { toasts, removeToast, success, error: showError } = useToast()

  const { data, isLoading } = useDriveKitFile(fileId)
  const saveMutation = useSaveKitFile()
  const deleteMutation = useDeleteKitFile()

  const [form, setForm] = useState<DriveKitFormData>(EMPTY_FORM)
  const [uploadingFile, setUploadingFile] = useState<File | null>(null)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const previewInput = useRef<HTMLInputElement>(null)
  const [isPreviewUploading, setIsPreviewUploading] = useState(false)

  useEffect(() => {
    if (data?.data) {
      const file = data.data
      setForm({
        name: file.name,
        format: file.format || "banner",
        size_label: file.size_label || "",
        language: file.language || LANGUAGES[0],
        note: file.note || "",
        file_url: file.file_url,
        file_name: file.file_name || "",
        file_type: file.file_type || "",
        file_size: file.file_size || 0,
        format_note: file.format_note || "",
        preview_image: file.preview_image || "",
      })
    }
  }, [data])

  const update = <K extends keyof DriveKitFormData>(key: K, value: DriveKitFormData[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const handleFile = async (file?: File) => {
    if (!file) return
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      showError("File too large", `Files must be under ${MAX_FILE_MB} MB.`)
      return
    }
    setUploadingFile(file)
    try {
      const result = await uploadService.uploadFile(file, "drive-kit")
      setForm((prev) => ({
        ...prev,
        file_url: result.data.url,
        file_name: file.name,
        file_type: file.type,
        file_size: file.size,
        preview_image: isImage(file.type) ? result.data.url : prev.preview_image,
      }))
    } catch (err) {
      showError("Upload failed", getErrorMessage(err, "Unable to upload file."))
    } finally {
      setUploadingFile(null)
      if (fileInput.current) fileInput.current.value = ""
    }
  }

  const handlePreview = async (file?: File) => {
    if (!file) return
    setIsPreviewUploading(true)
    try {
      const result = await uploadService.uploadFile(file, "drive-kit")
      update("preview_image", result.data.url)
    } catch (err) {
      showError("Upload failed", getErrorMessage(err, "Unable to upload preview."))
    } finally {
      setIsPreviewUploading(false)
    }
  }

  const handleSave = async () => {
    if (!form.name.trim()) return showError("File name is required")
    if (!form.file_url) return showError("Please upload a file")
    try {
      await saveMutation.mutateAsync({ id: fileId || undefined, data: { ...form, name: form.name.trim() } })
      success(isEdit ? "File updated" : "File added")
      setTimeout(() => navigate("/green-kerala/kit"), 600)
    } catch (err) {
      showError("Save failed", getErrorMessage(err, "Unable to save file."))
    }
  }

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync(fileId)
      navigate("/green-kerala/kit")
    } catch (err) {
      showError("Delete failed", getErrorMessage(err, "Unable to delete file."))
    }
  }

  return (
    <div className="flex h-screen flex-col">
      <TopBar />
      <div className="flex-1 overflow-y-auto bg-gray-50 pt-[100px] pr-8 pb-8 pl-0">
        <div className="mb-5 flex items-center justify-between">
          <BreadcrumbTrail
            items={[
              { label: "Clean Green Keralam", onClick: () => navigate("/green-kerala/overview") },
              { label: "Drive Kit", onClick: () => navigate("/green-kerala/kit") },
              { label: isEdit ? "Edit File" : "Add File" },
            ]}
          />
          {isEdit && (
            <Button
              onClick={() => setIsDeleteOpen(true)}
              className="rounded-full bg-[#F0383E] px-5 text-xs text-white hover:bg-red-600"
            >
              Delete file
            </Button>
          )}
        </div>

        {isEdit && isLoading ? (
          <Panel className="p-12 text-center text-sm text-[#9C9C9C]">Loading file...</Panel>
        ) : (
          <Panel className="px-6 py-6">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#161616]">File name</label>
                <input className={fieldClass} value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="Clean Green Keralam banner" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#161616]">Language</label>
                <select className={selectClass} value={form.language} onChange={(e) => update("language", e.target.value)}>
                  {LANGUAGES.map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#161616]">Kit item</label>
                <select
                  className={selectClass}
                  value={form.format}
                  onChange={(e) => update("format", e.target.value as DriveKitFormat)}
                >
                  {KIT_FORMATS.map((f) => (
                    <option key={f.value} value={f.value}>{f.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#161616]">Size</label>
                <input className={fieldClass} value={form.size_label} onChange={(e) => update("size_label", e.target.value)} placeholder="6 × 3 ft (also 4 × 2 ft)" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#161616]">Note for organisers</label>
                <input className={fieldClass} value={form.note} onChange={(e) => update("note", e.target.value)} placeholder="Print on flex. Keep at the entry point of the drive." />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#161616]">File type</label>
                <input className={fieldClass} value={form.format_note} onChange={(e) => update("format_note", e.target.value)} placeholder="PDF · print ready" />
              </div>

              <div className="md:col-span-2">
                <label className="mb-1.5 block text-xs font-medium text-[#161616]">
                  {isEdit ? "Current file" : "Upload file"}
                </label>

                {!isEdit && !form.file_url && !uploadingFile && (
                  <button
                    type="button"
                    onClick={() => fileInput.current?.click()}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault()
                      handleFile(e.dataTransfer.files?.[0])
                    }}
                    className="flex h-28 w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[#D0D7E5] text-xs text-[#303030]"
                  >
                    <Upload className="h-4 w-4 text-[#8FA3C7]" />
                    <span>
                      <span className="font-medium">Click to upload</span> <span className="text-[#8FA3C7]">or drag and drop</span>
                    </span>
                    <span className="text-[11px] text-[#8FA3C7]">PDF, PNG or JPG · up to {MAX_FILE_MB} MB</span>
                  </button>
                )}

                {(uploadingFile || form.file_url) && (
                  <div className="flex items-center gap-3 rounded-xl border border-[#ECECEC] px-4 py-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-500">
                      <FileText className="h-4 w-4 text-white" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-[#161616]">{uploadingFile?.name || form.file_name || "File"}</p>
                      <p className="text-[11px] text-[#9C9C9C]">
                        {formatBytes(uploadingFile?.size || form.file_size)}
                        {uploadingFile ? " · uploading..." : data?.data?.updatedAt ? ` · uploaded ${new Date(data.data.updatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}` : ""}
                      </p>
                      {uploadingFile && (
                        <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-gray-100">
                          <div className="h-full w-2/3 animate-pulse rounded-full bg-black" />
                        </div>
                      )}
                    </div>
                    {!uploadingFile && (
                      <button type="button" onClick={() => fileInput.current?.click()} className="text-xs text-[#303030] hover:underline">
                        Replace
                      </button>
                    )}
                  </div>
                )}
                <input ref={fileInput} type="file" accept={ACCEPTED} className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
              </div>

              <div className="md:col-span-2">
                <label className="mb-1.5 block text-xs font-medium text-[#161616]">Preview</label>
                <div className="flex items-end gap-3">
                  {form.preview_image ? (
                    <img src={form.preview_image} alt="Preview" className="h-28 w-48 rounded-xl object-cover" />
                  ) : (
                    <div className="flex h-28 w-48 items-center justify-center rounded-xl bg-[#E8EEF7] text-[11px] text-[#8FA3C7]">
                      No preview
                    </div>
                  )}
                  {!isImage(form.file_type) && (
                    <button
                      type="button"
                      onClick={() => previewInput.current?.click()}
                      className="flex items-center gap-1 text-xs text-[#3B82C4]"
                      disabled={isPreviewUploading}
                    >
                      {isPreviewUploading && <Loader2 className="h-3 w-3 animate-spin" />}
                      Upload preview image
                    </button>
                  )}
                  <input ref={previewInput} type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => handlePreview(e.target.files?.[0])} />
                </div>
              </div>
            </div>

            <div className="mt-8 flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => navigate("/green-kerala/kit")}
                className="rounded-full border-gray-200 bg-gray-100 px-8 text-xs text-gray-700 hover:bg-gray-200"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                disabled={saveMutation.isPending || Boolean(uploadingFile)}
                className="flex items-center gap-2 rounded-full bg-black px-8 text-xs text-white hover:bg-gray-800"
              >
                {saveMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save
              </Button>
            </div>
          </Panel>
        )}
      </div>

      <ConfirmationModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete file"
        message={`Delete "${form.name}" from the drive kit? Organisers will no longer be able to download it.`}
        confirmText={deleteMutation.isPending ? "Deleting..." : "Delete"}
        disabled={deleteMutation.isPending}
      />

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  )
}
