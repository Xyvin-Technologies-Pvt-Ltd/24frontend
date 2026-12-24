import { api } from "@/lib/api"
import type { ApiResponse } from "@/types/community"
import type {
  BadgeTier,
  DriveFormData,
  DriveKitFile,
  DriveKitFormData,
  DriveParticipant,
  DrivePhotoType,
  DriveQueryParams,
  DriveStats,
  GreenDrive,
  GreenOverview,
  SpotReport,
  SpotReportQueryParams,
} from "@/types/green-kerala"

export const greenKeralaService = {
  getOverview: async (): Promise<ApiResponse<GreenOverview>> => {
    const response = await api.get("/green-kerala/admin/overview")
    return response.data
  },

  // Drives
  getDriveStats: async (): Promise<ApiResponse<DriveStats>> => {
    const response = await api.get("/green-kerala/admin/drives/stats")
    return response.data
  },

  getDrives: async (params: DriveQueryParams = {}): Promise<ApiResponse<GreenDrive[]>> => {
    const response = await api.get("/green-kerala/admin/drives", { params })
    return response.data
  },

  getDriveRequests: async (
    params: DriveQueryParams = {}
  ): Promise<ApiResponse<GreenDrive[]>> => {
    const response = await api.get("/green-kerala/admin/drives/requests", { params })
    return response.data
  },

  getDriveById: async (id: string): Promise<ApiResponse<GreenDrive>> => {
    const response = await api.get(`/green-kerala/admin/drives/${id}`)
    return response.data
  },

  createDrive: async (data: DriveFormData): Promise<ApiResponse<GreenDrive>> => {
    const response = await api.post("/green-kerala/admin/drives", data)
    return response.data
  },

  updateDrive: async (
    id: string,
    data: Partial<DriveFormData> & {
      status?: "scheduled" | "completed" | "cancelled"
      results?: {
        bags_collected?: number
        area_cleared?: string
        people_checked_in?: number
        volunteer_note?: string
      }
      manual_counts?: { registered?: number | null; checked_in?: number | null }
    }
  ): Promise<ApiResponse<GreenDrive>> => {
    const response = await api.put(`/green-kerala/admin/drives/${id}`, data)
    return response.data
  },

  reviewRequest: async (
    id: string,
    payload: { action: "approve" | "reject"; rejection_reason?: string }
  ): Promise<ApiResponse<GreenDrive>> => {
    const response = await api.put(`/green-kerala/admin/drives/${id}/review`, payload)
    return response.data
  },

  deleteDrive: async (id: string): Promise<ApiResponse<undefined>> => {
    const response = await api.delete(`/green-kerala/admin/drives/${id}`)
    return response.data
  },

  getParticipants: async (
    id: string,
    params: { page_no?: number; limit?: number; search?: string } = {}
  ): Promise<ApiResponse<DriveParticipant[]>> => {
    const response = await api.get(`/green-kerala/admin/drives/${id}/participants`, { params })
    return response.data
  },

  downloadParticipants: async (id: string, fileName: string): Promise<void> => {
    const response = await api.get(`/green-kerala/admin/drives/${id}/participants/download`, {
      responseType: "blob",
    })
    const url = window.URL.createObjectURL(new Blob([response.data], { type: "text/csv" }))
    const link = document.createElement("a")
    link.href = url
    link.setAttribute("download", fileName)
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(url)
  },

  addPhotos: async (
    id: string,
    photos: { url: string; type: DrivePhotoType; caption?: string }[]
  ): Promise<ApiResponse<GreenDrive["photos"]>> => {
    const response = await api.post(`/green-kerala/admin/drives/${id}/photos`, { photos })
    return response.data
  },

  deletePhoto: async (id: string, photoId: string): Promise<ApiResponse<GreenDrive["photos"]>> => {
    const response = await api.delete(`/green-kerala/admin/drives/${id}/photos/${photoId}`)
    return response.data
  },

  // Spot reports
  getSpotReports: async (
    params: SpotReportQueryParams = {}
  ): Promise<ApiResponse<SpotReport[]>> => {
    const response = await api.get("/green-kerala/admin/spot-reports", { params })
    return response.data
  },

  getSpotReportById: async (id: string): Promise<ApiResponse<SpotReport>> => {
    const response = await api.get(`/green-kerala/admin/spot-reports/${id}`)
    return response.data
  },

  reviewSpotReport: async (
    id: string,
    payload: { status: "approved" | "rejected" | "resolved"; rejection_reason?: string }
  ): Promise<ApiResponse<SpotReport>> => {
    const response = await api.put(`/green-kerala/admin/spot-reports/${id}/status`, payload)
    return response.data
  },

  deleteSpotReport: async (id: string): Promise<ApiResponse<undefined>> => {
    const response = await api.delete(`/green-kerala/admin/spot-reports/${id}`)
    return response.data
  },

  // Drive kit
  getKit: async (): Promise<ApiResponse<DriveKitFile[]>> => {
    const response = await api.get("/green-kerala/admin/kit")
    return response.data
  },

  getKitFile: async (id: string): Promise<ApiResponse<DriveKitFile>> => {
    const response = await api.get(`/green-kerala/admin/kit/${id}`)
    return response.data
  },

  createKitFile: async (data: DriveKitFormData): Promise<ApiResponse<DriveKitFile>> => {
    const response = await api.post("/green-kerala/admin/kit", data)
    return response.data
  },

  updateKitFile: async (
    id: string,
    data: Partial<DriveKitFormData>
  ): Promise<ApiResponse<DriveKitFile>> => {
    const response = await api.put(`/green-kerala/admin/kit/${id}`, data)
    return response.data
  },

  deleteKitFile: async (id: string): Promise<ApiResponse<undefined>> => {
    const response = await api.delete(`/green-kerala/admin/kit/${id}`)
    return response.data
  },

  // Badge tiers
  getTiers: async (): Promise<ApiResponse<BadgeTier[]>> => {
    const response = await api.get("/green-kerala/admin/tiers")
    return response.data
  },

  updateTiers: async (tiers: BadgeTier[]): Promise<ApiResponse<BadgeTier[]>> => {
    const response = await api.put("/green-kerala/admin/tiers", { tiers })
    return response.data
  },

  // Program visibility (on / off)
  getProgramStatus: async (): Promise<ApiResponse<{ enabled: boolean }>> => {
    const response = await api.get("/green-kerala/admin/status")
    return response.data
  },

  updateProgramStatus: async (enabled: boolean): Promise<ApiResponse<{ enabled: boolean }>> => {
    const response = await api.put("/green-kerala/admin/status", { enabled })
    return response.data
  },
}
