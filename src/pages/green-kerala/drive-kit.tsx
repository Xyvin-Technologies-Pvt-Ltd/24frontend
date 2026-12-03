import { useNavigate } from "react-router-dom"
import { FileText, Plus } from "lucide-react"
import { TopBar } from "@/components/custom/top-bar"
import { Button } from "@/components/ui/button"
import { BreadcrumbTrail, Panel, StatusPill } from "@/components/custom/shared"
import { useDriveKit } from "@/hooks/useGreenKerala"
import { KIT_FORMATS, type DriveKitFile } from "@/types/green-kerala"

const PREVIEW_GRADIENTS = [
  "linear-gradient(135deg, #6B21A8 0%, #15803D 100%)",
  "linear-gradient(135deg, #1F6F5C 0%, #2F8F6F 100%)",
  "linear-gradient(135deg, #7E22CE 0%, #9333EA 100%)",
]

function KitCard({ file, index, onReplace }: { file: DriveKitFile; index: number; onReplace: () => void }) {
  const description = [file.format_note, file.size_label, file.language].filter(Boolean).join(" · ")
  const formatLabel = KIT_FORMATS.find((f) => f.value === (file.format || "banner"))?.label
  return (
    <div className="rounded-2xl border border-[#ECECEC] bg-white p-4">
      {file.preview_image ? (
        <img src={file.preview_image} alt={file.name} className="mb-3 h-32 w-full rounded-xl object-cover" />
      ) : (
        <div
          className="mb-3 flex h-32 w-full items-center justify-center rounded-xl px-4 text-center text-xs font-semibold uppercase tracking-wide text-black/70"
          style={{ background: PREVIEW_GRADIENTS[index % PREVIEW_GRADIENTS.length] }}
        >
          <FileText className="mr-2 h-4 w-4" />
          {file.name}
        </div>
      )}
      <div className="mb-1 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-[#161616]">{file.name}</p>
          <p className="text-[11px] text-[#8FA3C7]">{formatLabel}</p>
        </div>
        {file.status === "live" ? <StatusPill tone="green">Live</StatusPill> : <StatusPill tone="gray">Hidden</StatusPill>}
      </div>
      <p className="mb-4 line-clamp-2 min-h-[32px] text-[11px] text-[#9C9C9C]">{description || file.note || "—"}</p>
      <div className="flex gap-2">
        <Button
          variant="outline"
          onClick={onReplace}
          className="h-8 flex-1 rounded-full border-gray-200 bg-gray-100 text-xs text-gray-700 hover:bg-gray-200"
        >
          Replace
        </Button>
        <Button
          variant="outline"
          onClick={() => window.open(file.file_url, "_blank", "noopener")}
          className="h-8 flex-1 rounded-full border-gray-200 bg-gray-100 text-xs text-gray-700 hover:bg-gray-200"
        >
          Preview
        </Button>
      </div>
    </div>
  )
}

export function DriveKitPage() {
  const navigate = useNavigate()
  const { data, isLoading } = useDriveKit()
  const files = data?.data || []

  return (
    <div className="flex h-screen flex-col">
      <TopBar />
      <div className="flex-1 overflow-y-auto bg-gray-50 pt-[100px] pr-8 pb-8 pl-0">
        <div className="mb-5 flex items-center justify-between">
          <BreadcrumbTrail
            items={[
              { label: "Clean Green Keralam", onClick: () => navigate("/green-kerala/overview") },
              { label: "Drive Kit" },
            ]}
          />
          <Button
            onClick={() => navigate("/green-kerala/kit/new")}
            className="flex items-center gap-2 rounded-full bg-black px-5 text-xs text-white hover:bg-gray-800"
          >
            <Plus className="h-4 w-4" />
            Add file
          </Button>
        </div>

        {isLoading ? (
          <Panel className="p-12 text-center text-sm text-[#9C9C9C]">Loading drive kit...</Panel>
        ) : files.length === 0 ? (
          <Panel className="p-12 text-center text-sm text-[#9C9C9C]">
            No files yet. Add banners, posters and social posts that organisers can download for their drives.
          </Panel>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {files.map((file, index) => (
              <KitCard key={file._id} file={file} index={index} onReplace={() => navigate(`/green-kerala/kit/${file._id}/edit`)} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
