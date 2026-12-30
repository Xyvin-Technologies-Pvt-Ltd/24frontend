export type PostStatus = 'pending' | 'approved' | 'rejected' | 'reported' | 'deleted';

export interface Post {
    _id: string;
    author: {
        name: string;
        image?: string;
        is_verified?: boolean;
        district?: { _id: string; name: string } | string;
    } | null;
    content: string;
    type?: 'image' | 'video';
    media?: string;
    mediaAlt?: string;
    status: PostStatus;
    like_count: number;
    comment_count: number;
    is_liked: boolean;
    reason?: string;
    approved_at?: string;
    createdAt: string;
    updatedAt: string;
}

export interface PostsQueryParams {
    page_no?: number;
    limit?: number;
    search?: string;
    status?: PostStatus;
    username?: string;
    created_date_from?: string;
    created_date_to?: string;
    approved_date_from?: string;
    approved_date_to?: string;
}

export interface CreatePostData {
    type: 'image' | 'video';
    content: string;
    media?: string;
    status?: 'approved' | 'pending';
}

export interface CreatePostResponse {
    status: number;
    message: string;
    data: Post;
}

export interface PostsResponse {
    status: number;
    message: string;
    data: Post[];
    total_count: number;
}

export interface PostAnalyticsMetric {
    value: number;
    growth: number;
    trend: 'up' | 'down' | 'neutral';
}

export interface PostAnalyticsData {
    total_posts: PostAnalyticsMetric;
    pending_posts: PostAnalyticsMetric;
}

export interface PostAnalyticsWithoutPendingData {
    total_posts: PostAnalyticsMetric;
}

export interface PostAnalyticsResponse {
    status: number;
    message: string;
    data: PostAnalyticsData;
}

export interface PostAnalyticsWithoutPendingResponse {
    status: number;
    message: string;
    data: PostAnalyticsWithoutPendingData;
}

export interface ApprovePostData {
    status: 'approved' | 'rejected';
    reason?: string;
}

export interface FeedLeaderboardCreator {
  user: {
    _id: string;
    name: string;
    image?: string;
    is_verified?: boolean;
    district?: { _id: string; name: string } | string;
  } | null;
  post_count: number;
  total_likes: number;
  total_comments: number;
}

export interface FeedLeaderboardData {
  top_liked_posts: Post[];
  top_creators: FeedLeaderboardCreator[];
}

export interface FeedLeaderboardResponse {
  status: number;
  message: string;
  data: FeedLeaderboardData;
}

export interface FeedReport {
  _id: string;
  content: string;
  reason: string;
  report_type: "Feeds" | "User" | "Message";
  report_by: string;
  reported_by?: { _id: string; name: string; image?: string; is_verified?: boolean } | null;
  target_id?: string | null;
  feed?: Post | null;
  createdAt: string;
}

export interface FeedReportsResponse {
  status: number;
  message: string;
  data: FeedReport[];
  total_count: number;
}

