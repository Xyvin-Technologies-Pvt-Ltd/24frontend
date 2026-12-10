import { api } from "@/lib/api"
import type {
  ApiResponse,
  Community,
  CommunityFormData,
  CommunityMember,
  CommunityMemberRole,
  CommunityPost,
  CommunityPostStatus,
  CommunityReport,
  ReportAction,
  ReportQueryParams,
  CommunityQueryParams,
  CommunityStats,
  CommunityStatusPayload,
  CommunitySubListParams,
  CommunityUserRef,
} from "@/types/community"
import type { GreenDrive } from "@/types/green-kerala"

export const communityService = {
  getStats: async (): Promise<ApiResponse<CommunityStats>> => {
    const response = await api.get("/community/admin/stats")
    return response.data
  },

  getCommunities: async (
    params: CommunityQueryParams = {}
  ): Promise<ApiResponse<Community[]>> => {
    const response = await api.get("/community/admin/all", { params })
    return response.data
  },

  createCommunity: async (data: CommunityFormData): Promise<ApiResponse<Community>> => {
    const response = await api.post("/community/admin", data)
    return response.data
  },

  getReports: async (params: ReportQueryParams = {}): Promise<ApiResponse<CommunityReport[]>> => {
    const response = await api.get("/community/admin/reports", { params })
    return response.data
  },

  resolveReport: async (
    reportId: string,
    payload: { action: ReportAction; suspend_reason?: string; suspend_message?: string }
  ): Promise<ApiResponse<CommunityReport>> => {
    const response = await api.put(`/community/admin/reports/${reportId}`, payload)
    return response.data
  },

  searchUsers: async (search: string): Promise<ApiResponse<CommunityUserRef[]>> => {
    const response = await api.get("/community/admin/user-search", { params: { search } })
    return response.data
  },

  getPost: async (postId: string): Promise<ApiResponse<CommunityPost>> => {
    const response = await api.get(`/community/admin/posts/${postId}`)
    return response.data
  },

  getCommunityById: async (id: string): Promise<ApiResponse<Community>> => {
    const response = await api.get(`/community/admin/${id}`)
    return response.data
  },

  updateCommunity: async (
    id: string,
    data: CommunityFormData
  ): Promise<ApiResponse<Community>> => {
    const response = await api.put(`/community/admin/${id}`, data)
    return response.data
  },

  updateStatus: async (
    id: string,
    payload: CommunityStatusPayload
  ): Promise<ApiResponse<Community>> => {
    const response = await api.put(`/community/admin/${id}/status`, payload)
    return response.data
  },

  reviewPendingChanges: async (
    id: string,
    action: "approve" | "reject",
    note?: string
  ): Promise<ApiResponse<Community>> => {
    const response = await api.put(`/community/admin/${id}/pending-changes`, { action, note })
    return response.data
  },

  deleteCommunity: async (id: string): Promise<ApiResponse<undefined>> => {
    const response = await api.delete(`/community/admin/${id}`)
    return response.data
  },

  getMembers: async (
    id: string,
    params: CommunitySubListParams = {}
  ): Promise<ApiResponse<CommunityMember[]>> => {
    const response = await api.get(`/community/admin/${id}/members`, { params })
    return response.data
  },

  //* private community join requests: approve → member, reject → request closed
  reviewJoinRequest: async (
    id: string,
    memberId: string,
    action: "approve" | "reject"
  ): Promise<ApiResponse<{ _id: string; status: string; member_count: number }>> => {
    const response = await api.put(`/community/admin/${id}/join-requests/${memberId}`, { action })
    return response.data
  },

  updateMember: async (
    id: string,
    memberId: string,
    payload: { role?: CommunityMemberRole; status?: "active" | "removed" }
  ): Promise<ApiResponse<CommunityMember>> => {
    const response = await api.put(`/community/admin/${id}/members/${memberId}`, payload)
    return response.data
  },

  getPosts: async (
    id: string,
    params: CommunitySubListParams = {}
  ): Promise<ApiResponse<CommunityPost[]>> => {
    const response = await api.get(`/community/admin/${id}/posts`, { params })
    return response.data
  },

  updatePost: async (
    id: string,
    postId: string,
    status: Exclude<CommunityPostStatus, "rejected">
  ): Promise<ApiResponse<CommunityPost>> => {
    const response = await api.put(`/community/admin/${id}/posts/${postId}`, { status })
    return response.data
  },

  getDrives: async (
    id: string,
    params: CommunitySubListParams = {}
  ): Promise<ApiResponse<GreenDrive[]>> => {
    const response = await api.get(`/community/admin/${id}/drives`, { params })
    return response.data
  },
}
