export type HomePromoAction = 'explore_communities' | 'start_community' | 'my_communities' | 'green_kerala' | 'url'

export const HOME_PROMO_ACTIONS: { value: HomePromoAction; label: string }[] = [
  { value: 'explore_communities', label: 'Open Explore Communities' },
  { value: 'start_community', label: 'Open Start a Community' },
  { value: 'my_communities', label: 'Open My Communities' },
  { value: 'green_kerala', label: 'Open Clean Green Keralam' },
  { value: 'url', label: 'Open a link' },
]

export interface HomePromoButton {
  label: string
  action: HomePromoAction
  url?: string
}

export interface HomePromoAvatar {
  name: string
  initials: string
  image?: string | null
}

export interface HomePromo {
  _id: string
  key: string
  enabled: boolean
  title: string
  supporting_line: string
  buttons: HomePromoButton[]
  show_avatars: boolean
  dismissible: boolean
  version: number
  updatedAt?: string
  stats?: {
    member_count: number
    closed_count: number
    showing_to: number
  }
  preview_avatars?: HomePromoAvatar[]
}

export interface HomePromoPayload {
  enabled?: boolean
  title?: string
  supporting_line?: string
  buttons?: HomePromoButton[]
  show_avatars?: boolean
  dismissible?: boolean
  //* bring the box back for members who closed it
  show_again?: boolean
}
