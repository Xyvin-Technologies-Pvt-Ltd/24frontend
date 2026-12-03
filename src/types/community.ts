export type CommunityStatus = 'pending' | 'active' | 'rejected' | 'suspended' | 'deleted'
export type CommunityJoinRule = 'anyone' | 'approval' | 'invite'
export type CommunityMemberRole = 'admin' | 'member'
export type CommunityPostStatus = 'published' | 'rejected' | 'archived' | 'removed'

export const COMMUNITY_CATEGORIES = [
  "Residents' association",
  'NGO',
  'Club',
  'Organisation',
  'College',
  'Company group',
  'Other',
] as const

export const COMMUNITY_JOIN_RULES: { value: CommunityJoinRule; label: string }[] = [
  { value: 'anyone', label: 'Anyone can ask to join' },
  { value: 'approval', label: 'Admin approval required' },
  { value: 'invite', label: 'Invite only' },
]

export const COMMUNITY_REJECT_REASONS = [
  'Details incomplete',
  'Duplicate community',
  'Documents missing or unclear',
  'Not a genuine community',
  'Other',
]

export interface CommunityUserRef {
  _id: string
  name: string
  image?: string
  phone?: string
  email?: string
  id_number?: string
  createdAt?: string
}

export interface CommunityDocument {
  name?: string
  url: string
}

export interface Community {
  _id: string
  name: string
  category: string
  about?: string
  logo?: string
  cover_image?: string
  who_can_join: CommunityJoinRule
  district?: { _id: string; name: string } | null
  local_body?: string
  email?: string
  phone?: string
  address?: string
  approx_members?: number
  documents?: CommunityDocument[]
  registered_by?: CommunityUserRef | null
  registered_by_role?: string
  member_count: number
  post_count: number
  drive_count: number
  is_green_partner: boolean
  status: CommunityStatus
  rejection_reason?: string
  rejection_message?: string
  approved_at?: string
  admins?: CommunityUserRef[]
  createdAt: string
  updatedAt: string
}

export interface CommunityMember {
  _id: string
  role: CommunityMemberRole
  designation?: string
  status: 'pending' | 'active' | 'removed'
  drives_attended: number
  joined_at: string
  user: CommunityUserRef
}

export interface CommunityPost {
  _id: string
  community: string
  author?: CommunityUserRef
  caption?: string
  media?: string[]
  tag?: string
  like_count: number
  comment_count: number
  status: CommunityPostStatus
  createdAt: string
}

export interface CommunityStats {
  total: number
  total_change: number
  new_this_month: number
  new_this_month_change: number
  pending: number
  green_partners: number
  green_partners_change: number
}

export interface CommunityQueryParams {
  page_no?: number
  limit?: number
  search?: string
  status?: string
  category?: string
  district?: string
  view?: 'all' | 'requests'
}

export interface CommunitySubListParams {
  page_no?: number
  limit?: number
  search?: string
}

export interface CommunityFormData {
  name?: string
  category?: string
  about?: string
  logo?: string
  cover_image?: string
  who_can_join?: CommunityJoinRule
  district?: string | null
  local_body?: string
  email?: string
  phone?: string
  address?: string
  is_green_partner?: boolean
  admins?: string[]
}

export interface CommunityStatusPayload {
  status: 'active' | 'rejected' | 'suspended'
  rejection_reason?: string
  rejection_message?: string
}

export interface ApiResponse<T> {
  status: number
  message: string
  data: T
  total_count?: number
}
