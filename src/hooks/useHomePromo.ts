import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { homePromoService } from "@/services/homePromoService"
import type { HomePromoPayload } from "@/types/home-promo"

export const homePromoKeys = {
  all: ["home-promo"] as const,
}

export const useHomePromo = () =>
  useQuery({
    queryKey: homePromoKeys.all,
    queryFn: () => homePromoService.getPromo(),
  })

export const useUpdateHomePromo = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: HomePromoPayload) => homePromoService.updatePromo(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: homePromoKeys.all })
    },
  })
}
