import { api } from '@/lib/api';
import type {
  PostsResponse,
  PostsQueryParams,
  Post,
  PostAnalyticsResponse,
  PostAnalyticsWithoutPendingResponse,
  FeedLeaderboardResponse,
  FeedReportsResponse,
  CreatePostData,
  CreatePostResponse,
} from '@/types/post';

export const postService = {
  getPosts: async (params: PostsQueryParams = {}): Promise<PostsResponse> => {
    const response = await api.get('/feeds', { params }); 
    return response.data;
  },

  getPostsWithoutPending: async (params: PostsQueryParams = {}): Promise<PostsResponse> => {
    const response = await api.get('/feeds/without-pending', { params });
    return response.data;
  },

  getFeedAnalytics: async (): Promise<PostAnalyticsResponse> => {
    const response = await api.get('/feeds/analytics');
    return response.data;
  },

  getFeedAnalyticsWithoutPending: async (): Promise<PostAnalyticsWithoutPendingResponse> => {
    const response = await api.get('/feeds/analytics/without-pending');
    return response.data;
  },

  createPost: async (data: CreatePostData): Promise<CreatePostResponse> => {
    const response = await api.post('/feeds', data);
    return response.data;
  },

  approvePost: async (id: string): Promise<{ status: number; message: string; data: Post }> => {
    const response = await api.patch(`/feeds/approve/approved/${id}`);
    return response.data;
  },

  rejectPost: async (id: string, reason?: string): Promise<{ status: number; message: string; data: Post }> => {
    const response = await api.patch(`/feeds/approve/rejected/${id}`, { reason });
    return response.data;
  },

  deletePost: async (id: string): Promise<{ status: number; message: string; data: Post }> => {
    const response = await api.delete(`/feeds/${id}`);
    return response.data;
  },

  getFeedLeaderboard: async (): Promise<FeedLeaderboardResponse> => {
    const response = await api.get('/feeds/leaderboard');
    return response.data;
  },

  getFeedReports: async (params: { page_no?: number; limit?: number; search?: string } = {}): Promise<FeedReportsResponse> => {
    const response = await api.get('/report', {
      params: { ...params, report_type: 'Feeds' },
    });
    return response.data;
  },

  dismissFeedReport: async (id: string): Promise<{ status: number; message: string }> => {
    const response = await api.delete(`/report/${id}`);
    return response.data;
  },
};

