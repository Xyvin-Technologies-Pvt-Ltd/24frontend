import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { communityService } from "@/services/communityService"
import type {
  CommunityFormData,
  CommunityMemberRole,
  CommunityPostStatus,
  CommunityQueryParams,
  ReportAction,
  ReportQueryParams,
  CommunityStatusPayload,
  CommunitySubListParams,
} from "@/types/community"

export const communityKeys = {
  all: ["communities"] as const,
  lists: () => [...communityKeys.all, "list"] as const,
  list: (params: CommunityQueryParams) => [...communityKeys.lists(), params] as const,
  stats: () => [...communityKeys.all, "stats"] as const,
  detail: (id: string) => [...communityKeys.all, "detail", id] as const,
  members: (id: string, params: CommunitySubListParams) =>
    [...communityKeys.all, "members", id, params] as const,
  posts: (id: string, params: CommunitySubListParams) =>
    [...communityKeys.all, "posts", id, params] as const,
  drives: (id: string, params: CommunitySubListParams) =>
    [...communityKeys.all, "drives", id, params] as const,
  reports: (params: ReportQueryParams) => [...communityKeys.all, "reports", params] as const,
  post: (postId: string) => [...communityKeys.all, "post", postId] as const,
}

export const useCommunityReports = (params: ReportQueryParams = {}, enabled = true) =>
  useQuery({
    queryKey: communityKeys.reports(params),
    queryFn: () => communityService.getReports(params),
    enabled,
    //* likes, comments and reports change from the app all the time: always refetch
    staleTime: 0,
    refetchOnWindowFocus: true,
  })

export const useCommunityPost = (postId: string) =>
  useQuery({
    queryKey: communityKeys.post(postId),
    queryFn: () => communityService.getPost(postId),
    enabled: Boolean(postId),
    //* likes, comments and reports change from the app all the time: always refetch
    staleTime: 0,
    refetchOnWindowFocus: true,
  })

export const useCreateCommunity = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CommunityFormData) => communityService.createCommunity(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: communityKeys.all })
    },
  })
}

export const useResolveReport = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      reportId,
      action,
      suspend_reason,
      suspend_message,
    }: {
      reportId: string
      action: ReportAction
      suspend_reason?: string
      suspend_message?: string
    }) => communityService.resolveReport(reportId, { action, suspend_reason, suspend_message }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: communityKeys.all })
    },
  })
}

export const useCommunities = (params: CommunityQueryParams = {}) =>
  useQuery({
    queryKey: communityKeys.list(params),
    queryFn: () => communityService.getCommunities(params),
  })

export const useCommunityStats = () =>
  useQuery({
    queryKey: communityKeys.stats(),
    queryFn: () => communityService.getStats(),
  })

export const useCommunity = (id: string) =>
  useQuery({
    queryKey: communityKeys.detail(id),
    queryFn: () => communityService.getCommunityById(id),
    enabled: Boolean(id),
  })

export const useCommunityMembers = (id: string, params: CommunitySubListParams = {}, enabled = true) =>
  useQuery({
    queryKey: communityKeys.members(id, params),
    queryFn: () => communityService.getMembers(id, params),
    enabled: Boolean(id) && enabled,
  })

export const useCommunityPosts = (id: string, params: CommunitySubListParams = {}, enabled = true) =>
  useQuery({
    queryKey: communityKeys.posts(id, params),
    queryFn: () => communityService.getPosts(id, params),
    enabled: Boolean(id) && enabled,
    //* likes, comments and reports change from the app all the time: always refetch
    staleTime: 0,
    refetchOnWindowFocus: true,
  })

export const useCommunityDrives = (id: string, params: CommunitySubListParams = {}, enabled = true) =>
  useQuery({
    queryKey: communityKeys.drives(id, params),
    queryFn: () => communityService.getDrives(id, params),
    enabled: Boolean(id) && enabled,
  })

export const useUpdateCommunity = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: CommunityFormData }) =>
      communityService.updateCommunity(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: communityKeys.all })
    },
  })
}

export const useUpdateCommunityStatus = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CommunityStatusPayload }) =>
      communityService.updateStatus(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: communityKeys.all })
    },
  })
}

export const useReviewPendingChanges = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, action, note }: { id: string; action: "approve" | "reject"; note?: string }) =>
      communityService.reviewPendingChanges(id, action, note),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: communityKeys.all })
    },
  })
}

export const useDeleteCommunity = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => communityService.deleteCommunity(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: communityKeys.all })
    },
  })
}

export const useReviewJoinRequest = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, memberId, action }: { id: string; memberId: string; action: "approve" | "reject" }) =>
      communityService.reviewJoinRequest(id, memberId, action),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: communityKeys.all })
    },
  })
}

export const useUpdateCommunityMember = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      memberId,
      payload,
    }: {
      id: string
      memberId: string
      payload: { role?: CommunityMemberRole; status?: "active" | "removed" }
    }) => communityService.updateMember(id, memberId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: communityKeys.all })
    },
  })
}

export const useUpdateCommunityPost = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      postId,
      status,
    }: {
      id: string
      postId: string
      status: Exclude<CommunityPostStatus, "rejected">
    }) => communityService.updatePost(id, postId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: communityKeys.all })
    },
  })
}
