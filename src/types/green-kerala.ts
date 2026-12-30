export type DriveStatus = 'pending' | 'rejected' | 'scheduled' | 'completed' | 'cancelled' | 'deleted'
export type DriveDisplayStatus =
  | 'upcoming'
  | 'live'
  | 'needs_results'
  | 'completed'
  | 'cancelled'
  | 'pending'
  | 'rejected'
export type DriveRequestStatus = 'pending' | 'approved' | 'rejected'
export type SpotType = 'beach' | 'river_or_canal' | 'road_or_street' | 'market' | 'public_place'
export type DrivePhotoType = 'spot' | 'before' | 'after' | 'gallery'
export type SpotReportStatus = 'pending' | 'approved' | 'rejected' | 'resolved' | 'deleted'
export type DriveKitFormat = 'banner' | 'poster' | 'social_post' | 'story'

export interface BadgeTier {
  level?: number
  name: string
  min: number
}

export const KIT_FORMATS: { value: DriveKitFormat; label: string }[] = [
  { value: 'banner', label: 'Banner' },
  { value: 'poster', label: 'Poster' },
  { value: 'social_post', label: 'Social post' },
  { value: 'story', label: 'Story' },
]

export const SPOT_TYPES: { value: SpotType; label: string }[] = [
  { value: 'beach', label: 'Beach' },
  { value: 'river_or_canal', label: 'River or canal' },
  { value: 'road_or_street', label: 'Road or street' },
  { value: 'market', label: 'Market' },
  { value: 'public_place', label: 'Public place' },
]

export const DEFAULT_PROVISIONS = ['Gloves', 'Bags', 'Water', 'Tea & snacks', 'Tools']

export interface GreenUserRef {
  _id: string
  name: string
  phone?: string
  image?: string
  is_verified?: boolean
}

export interface DrivePhoto {
  _id: string
  url: string
  type: DrivePhotoType
  caption?: string
  taken_at?: string
}

export interface GreenDrive {
  _id: string
  name: string
  community?: {
    _id: string
    name: string
    logo?: string
    category?: string
    is_green_partner?: boolean
  } | null
  spot_type: SpotType
  spot: {
    name: string
    address?: string
    district?: { _id: string; name: string } | null
    latitude?: number | null
    longitude?: number | null
  }
  start_at: string
  end_at: string
  provisions: string[]
  about?: string
  coordinators: GreenUserRef[]
  expected_people: number
  volunteer_limit: number
  photos: DrivePhoto[]
  report_url?: string
  results?: {
    bags_collected?: number
    area_cleared?: string
    people_checked_in?: number
    volunteer_note?: string
    published_at?: string
  }
  coordinator_contact?: { name?: string; phone?: string }
  registered_count: number
  checked_in_count: number
  source: 'admin' | 'request'
  requested_by?: GreenUserRef | null
  terms_accepted_by?: GreenUserRef | null
  status: DriveStatus
  display_status: DriveDisplayStatus
  request_status?: DriveRequestStatus
  rejection_reason?: string
  createdAt: string
  updatedAt: string
}

export interface DriveParticipant {
  _id: string
  joining_count: number
  status: 'registered' | 'checked_in' | 'no_show' | 'cancelled'
  checked_in_at?: string
  createdAt: string
  user: GreenUserRef
}

export interface SpotReport {
  _id: string
  spot_name: string
  district?: { _id: string; name: string } | null
  address?: string
  latitude?: number | null
  longitude?: number | null
  waste_type?: string
  description?: string
  photos?: string[]
  reported_by?: GreenUserRef
  spot_type?: SpotType | ''
  status: SpotReportStatus
  rejection_reason?: string
  createdAt: string
}

export interface DriveKitFile {
  _id: string
  name: string
  format?: DriveKitFormat
  size_label?: string
  language?: string
  note?: string
  file_url: string
  file_name?: string
  file_type?: string
  file_size?: number
  format_note?: string
  preview_image?: string
  status: 'live' | 'hidden'
  createdAt: string
  updatedAt: string
}

export interface GreenOverview {
  drives_done: number
  drives_done_change: number
  volunteers: number
  volunteers_change: number
  partner_communities: number
  partner_communities_change: number
  drives_per_month: { month: string; key: string; count: number }[]
  best_month?: { month: string; key: string; count: number }
  attention: { pending_requests: number; new_spot_reports: number }
  live_today: GreenDrive[]
}

export interface DriveStats {
  upcoming: number
  live: number
  completed: number
  completed_change: number
  requests_waiting: number
}

export interface DriveQueryParams {
  page_no?: number
  limit?: number
  search?: string
  status?: string
  district?: string
  community?: string
  date?: string
}

export interface SpotReportQueryParams {
  page_no?: number
  status?: string
  limit?: number
  search?: string
  district?: string
  start_date?: string
  end_date?: string
}

export interface DriveFormData {
  name: string
  community?: string | null
  spot_type: SpotType
  spot: {
    name: string
    address?: string
    district?: string | null
    latitude?: number | null
    longitude?: number | null
  }
  start_at: string
  end_at: string
  provisions: string[]
  about?: string
  coordinators: string[]
  photos?: { url: string; type: DrivePhotoType; caption?: string }[]
}

export interface DriveKitFormData {
  name: string
  format?: DriveKitFormat
  size_label?: string
  language?: string
  note?: string
  file_url: string
  file_name?: string
  file_type?: string
  file_size?: number
  format_note?: string
  preview_image?: string
}
