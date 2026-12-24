import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { greenKeralaService } from "@/services/greenKeralaService"
import { communityKeys } from "@/hooks/useCommunities"
import type {
  BadgeTier,
  DriveFormData,
  DriveKitFormData,
  DrivePhotoType,
  DriveQueryParams,
  SpotReportQueryParams,
} from "@/types/green-kerala"

export const greenKeralaKeys = {
  all: ["green-kerala"] as const,
  overview: () => [...greenKeralaKeys.all, "overview"] as const,
  drives: () => [...greenKeralaKeys.all, "drives"] as const,
  driveList: (params: DriveQueryParams) => [...greenKeralaKeys.drives(), "list", params] as const,
  requestList: (params: DriveQueryParams) =>
    [...greenKeralaKeys.drives(), "requests", params] as const,
  driveStats: () => [...greenKeralaKeys.drives(), "stats"] as const,
  drive: (id: string) => [...greenKeralaKeys.drives(), "detail", id] as const,
  participants: (id: string, params: object) =>
    [...greenKeralaKeys.drives(), "participants", id, params] as const,
  spotReports: (params: SpotReportQueryParams) =>
    [...greenKeralaKeys.all, "spot-reports", params] as const,
  kit: () => [...greenKeralaKeys.all, "kit"] as const,
  kitFile: (id: string) => [...greenKeralaKeys.kit(), id] as const,
  tiers: () => [...greenKeralaKeys.all, "tiers"] as const,
  status: () => [...greenKeralaKeys.all, "status"] as const,
}

export const useGreenOverview = () =>
  useQuery({
    queryKey: greenKeralaKeys.overview(),
    queryFn: () => greenKeralaService.getOverview(),
  })

export const useDriveStats = () =>
  useQuery({
    queryKey: greenKeralaKeys.driveStats(),
    queryFn: () => greenKeralaService.getDriveStats(),
  })

export const useGreenDrives = (params: DriveQueryParams = {}, enabled = true) =>
  useQuery({
    queryKey: greenKeralaKeys.driveList(params),
    queryFn: () => greenKeralaService.getDrives(params),
    enabled,
  })

export const useDriveRequests = (params: DriveQueryParams = {}, enabled = true) =>
  useQuery({
    queryKey: greenKeralaKeys.requestList(params),
    queryFn: () => greenKeralaService.getDriveRequests(params),
    enabled,
  })

export const useGreenDrive = (id: string) =>
  useQuery({
    queryKey: greenKeralaKeys.drive(id),
    queryFn: () => greenKeralaService.getDriveById(id),
    enabled: Boolean(id),
  })

export const useDriveParticipants = (
  id: string,
  params: { page_no?: number; limit?: number; search?: string } = {},
  enabled = true
) =>
  useQuery({
    queryKey: greenKeralaKeys.participants(id, params),
    queryFn: () => greenKeralaService.getParticipants(id, params),
    enabled: Boolean(id) && enabled,
  })

const useInvalidateDrives = () => {
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({ queryKey: greenKeralaKeys.all })
    queryClient.invalidateQueries({ queryKey: communityKeys.all })
  }
}

export const useCreateDrive = () => {
  const invalidate = useInvalidateDrives()
  return useMutation({
    mutationFn: (data: DriveFormData) => greenKeralaService.createDrive(data),
    onSuccess: invalidate,
  })
}

export const useUpdateDrive = () => {
  const invalidate = useInvalidateDrives()
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string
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
    }) => greenKeralaService.updateDrive(id, data),
    onSuccess: invalidate,
  })
}

export const useReviewDriveRequest = () => {
  const invalidate = useInvalidateDrives()
  return useMutation({
    mutationFn: ({
      id,
      action,
      rejection_reason,
    }: {
      id: string
      action: "approve" | "reject"
      rejection_reason?: string
    }) => greenKeralaService.reviewRequest(id, { action, rejection_reason }),
    onSuccess: invalidate,
  })
}

export const useDeleteDrive = () => {
  const invalidate = useInvalidateDrives()
  return useMutation({
    mutationFn: (id: string) => greenKeralaService.deleteDrive(id),
    onSuccess: invalidate,
  })
}

export const useAddDrivePhotos = () => {
  const invalidate = useInvalidateDrives()
  return useMutation({
    mutationFn: ({
      id,
      photos,
    }: {
      id: string
      photos: { url: string; type: DrivePhotoType; caption?: string }[]
    }) => greenKeralaService.addPhotos(id, photos),
    onSuccess: invalidate,
  })
}

export const useDeleteDrivePhoto = () => {
  const invalidate = useInvalidateDrives()
  return useMutation({
    mutationFn: ({ id, photoId }: { id: string; photoId: string }) =>
      greenKeralaService.deletePhoto(id, photoId),
    onSuccess: invalidate,
  })
}

export const useSpotReports = (params: SpotReportQueryParams = {}) =>
  useQuery({
    queryKey: greenKeralaKeys.spotReports(params),
    queryFn: () => greenKeralaService.getSpotReports(params),
  })

export const useReviewSpotReport = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      status,
      rejection_reason,
    }: {
      id: string
      status: "approved" | "rejected" | "resolved"
      rejection_reason?: string
    }) => greenKeralaService.reviewSpotReport(id, { status, rejection_reason }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: greenKeralaKeys.all })
    },
  })
}

export const useDeleteSpotReport = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => greenKeralaService.deleteSpotReport(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: greenKeralaKeys.all })
    },
  })
}

export const useDriveKit = () =>
  useQuery({
    queryKey: greenKeralaKeys.kit(),
    queryFn: () => greenKeralaService.getKit(),
  })

export const useDriveKitFile = (id: string) =>
  useQuery({
    queryKey: greenKeralaKeys.kitFile(id),
    queryFn: () => greenKeralaService.getKitFile(id),
    enabled: Boolean(id),
  })

export const useSaveKitFile = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: DriveKitFormData }) =>
      id ? greenKeralaService.updateKitFile(id, data) : greenKeralaService.createKitFile(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: greenKeralaKeys.kit() })
    },
  })
}

export const useDeleteKitFile = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => greenKeralaService.deleteKitFile(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: greenKeralaKeys.kit() })
    },
  })
}

export const useBadgeTiers = () =>
  useQuery({
    queryKey: greenKeralaKeys.tiers(),
    queryFn: () => greenKeralaService.getTiers(),
  })

export const useUpdateBadgeTiers = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (tiers: BadgeTier[]) => greenKeralaService.updateTiers(tiers),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: greenKeralaKeys.tiers() })
    },
  })
}

export const useGreenProgramStatus = () =>
  useQuery({
    queryKey: greenKeralaKeys.status(),
    queryFn: () => greenKeralaService.getProgramStatus(),
  })

export const useUpdateGreenProgramStatus = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (enabled: boolean) => greenKeralaService.updateProgramStatus(enabled),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: greenKeralaKeys.status() })
    },
  })
}
