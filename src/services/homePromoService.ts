import { api } from "@/lib/api"
import type { ApiResponse } from "@/types/community"
import type { HomePromo, HomePromoPayload } from "@/types/home-promo"

export const homePromoService = {
  getPromo: async (): Promise<ApiResponse<HomePromo>> => {
    const response = await api.get("/home-promo/admin")
    return response.data
  },

  updatePromo: async (payload: HomePromoPayload): Promise<ApiResponse<HomePromo>> => {
    const response = await api.put("/home-promo/admin", payload)
    return response.data
  },
}
