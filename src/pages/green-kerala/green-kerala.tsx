import { Navigate, Route, Routes } from "react-router-dom"
import { DriveForm, DriveKitForm, DriveRequestView, DriveView } from "@/components/custom/greenKerala"
import { GreenKeralaOverviewPage } from "./overview"
import { DrivesPage } from "./drives"
import { SpotReportsPage } from "./spot-reports"
import { DriveKitPage } from "./drive-kit"

export function GreenKeralaPage() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="overview" replace />} />
      <Route path="/overview" element={<GreenKeralaOverviewPage />} />
      <Route path="/drives" element={<DrivesPage />} />
      <Route path="/drives/new" element={<DriveForm />} />
      <Route path="/drives/:driveId" element={<DriveView />} />
      <Route path="/drives/:driveId/edit" element={<DriveForm />} />
      <Route path="/requests/:driveId" element={<DriveRequestView />} />
      <Route path="/spot-reports" element={<SpotReportsPage />} />
      <Route path="/kit" element={<DriveKitPage />} />
      <Route path="/kit/new" element={<DriveKitForm />} />
      <Route path="/kit/:fileId/edit" element={<DriveKitForm />} />
    </Routes>
  )
}
