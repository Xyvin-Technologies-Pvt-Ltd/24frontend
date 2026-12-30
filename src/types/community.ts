export type CommunityStatus =
  | 'pending'
  | 'changes_requested'
  | 'active'
  | 'hidden'
  | 'suspended'
  | 'rejected'
  | 'deleted'
export type CommunityJoinRule = 'anyone' | 'approval' | 'invite'
export type CommunityMemberRole = 'admin' | 'co_admin' | 'member'
export type CommunityPostStatus = 'published' | 'rejected' | 'archived' | 'removed'

//* same list and order as the mobile app's category chips
export const COMMUNITY_CATEGORIES = [
  "Residents' association",
  'NGO',
  'Organisation',
  'Club',
  'Association',
  'College',
  'Company',
  'Other',
] as const

//* communities saved before "Company group" was renamed
export const toCurrentCategory = (category?: string) =>
  category === 'Company group' ? 'Company' : category || ''

export const COMMUNITY_JOIN_RULES: { value: CommunityJoinRule; label: string }[] = [
  { value: 'anyone', label: 'Anyone can ask to join' },
  { value: 'approval', label: 'Admin approval required' },
  { value: 'invite', label: 'Invite only' },
]

export const COMMUNITY_REJECT_REASONS = [
  'Breaks community guidelines',
  'Duplicate community',
  'Not a genuine community',
  'Spam or selling',
  'Other',
]

export const SUSPEND_REASONS = [
  'Spam or ads',
  'Hate or harassment',
  'Fake or misleading',
  'Breaks community guidelines',
  'Inactive community',
  'Other',
]

export const CHANGE_FIELDS: { value: string; label: string }[] = [
  { value: 'name', label: 'Name' },
  { value: 'logo', label: 'Community picture' },
  { value: 'cover_image', label: 'Cover image' },
  { value: 'about', label: 'Description' },
  { value: 'category', label: 'Category' },
  { value: 'rules', label: 'Rules' },
]

export const COUNTRIES = ['India', 'United Arab Emirates', 'Saudi Arabia', 'Qatar', 'Kuwait', 'Oman', 'Bahrain', 'United Kingdom', 'United States', 'Canada', 'Australia', 'Other']

export interface CommunityUserRef {
  _id: string
  name: string
  image?: string
  phone?: string
  email?: string
  id_number?: string
  is_verified?: boolean
  createdAt?: string
}

export interface CommunityDocument {
  name?: string
  url: string
}

export interface CommunityAdminRef extends CommunityUserRef {
  role?: CommunityMemberRole
  is_creator?: boolean
}

export interface InvitedMember {
  name?: string
  phone: string
  role: 'co_admin' | 'member'
  on_platform?: boolean
  account_status?: 'active' | 'incomplete' | 'none'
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
  country?: string
  region?: string
  state?: string
  rules?: string
  registration_number?: string
  registration_certificate?: { name?: string; url?: string; size?: number }
  //* name / category change from the app, waiting for review
  pending_changes?: { name?: string; category?: string; requested_at?: string }
  invited_members?: InvitedMember[]
  change_request?: { fields?: string[]; note?: string; requested_at?: string }
  suspension?: { reason?: string; message?: string; at?: string }
  created_by_admin?: boolean
  email?: string
  phone?: string
  address?: string
  approx_members?: number
  documents?: CommunityDocument[]
  registered_by?: CommunityUserRef | null
  registered_by_role?: string
  member_count: number
  //* private communities: people waiting for approval to join
  pending_join_requests?: number
  post_count: number
  drive_count: number
  is_green_partner: boolean
  status: CommunityStatus
  rejection_reason?: string
  rejection_message?: string
  approved_at?: string
  admins?: CommunityAdminRef[]
  co_admins?: CommunityAdminRef[]
  creator?: CommunityUserRef | null
  createdAt: string
  updatedAt: string
}

export interface CommunityMember {
  _id: string
  role: CommunityMemberRole
  is_creator?: boolean
  designation?: string
  status: 'pending' | 'active' | 'removed'
  drives_attended: number
  joined_at: string
  //* join requests only: when the request was sent
  requested_at?: string
  user: CommunityUserRef
}

export interface CommunityComment {
  _id: string
  user?: CommunityUserRef
  text: string
  createdAt: string
}

export interface CommunityPost {
  _id: string
  community: string | { _id: string; name: string; logo?: string }
  author?: CommunityUserRef
  comments?: CommunityComment[]
  is_green_keralam?: boolean
  caption?: string
  media?: string[]
  tag?: string
  like_count: number
  comment_count: number
  status: CommunityPostStatus
  createdAt: string
}

export interface CommunityStats {
  created: number
  created_change: number
  approved: number
  approved_change: number
  active_members: number
  active_members_change: number
  posts_per_week: number
  posts_per_week_change: number
  pending: number
  open_reports: number
}

export type ReportTargetType = 'post' | 'community' | 'comment'
export type ReportStatus = 'open' | 'kept' | 'removed' | 'actioned'
export type ReportAction = 'keep' | 'remove' | 'hide_community' | 'suspend_community'

export interface CommunityReport {
  _id: string
  target_type: ReportTargetType
  community?: { _id: string; name: string; logo?: string; status: CommunityStatus } | null
  post?: string | null
  comment_id?: string | null
  content_preview: string
  report_count: number
  top_reason: string
  status: ReportStatus
  action?: string
  last_reported_at: string
}

export interface CommunityQueryParams {
  page_no?: number
  limit?: number
  search?: string
  status?: string
  category?: string
  district?: string
  type?: string
  country?: string
  view?: 'all' | 'requests'
}

export interface ReportQueryParams {
  page_no?: number
  limit?: number
  search?: string
  status?: string
  type?: string
}

export interface CommunitySubListParams {
  page_no?: number
  limit?: number
  search?: string
  //* members list only: "pending" lists join requests
  status?: 'pending'
}

export interface CommunityFormData {
  name?: string
  country?: string
  region?: string
  rules?: string
  registration_number?: string
  registration_certificate?: { name?: string; url?: string; size?: number }
  invited_members?: InvitedMember[]
  co_admins?: string[]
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
  status: 'active' | 'rejected' | 'suspended' | 'hidden' | 'changes_requested'
  rejection_reason?: string
  rejection_message?: string
  change_fields?: string[]
  change_note?: string
  suspend_reason?: string
  suspend_message?: string
}

export interface ApiResponse<T> {
  status: number
  message: string
  data: T
  total_count?: number
}
