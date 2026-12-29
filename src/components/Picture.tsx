import {
  Beef, Cookie, CookingPot, Croissant, Drumstick, EggFried, Fish, IceCreamBowl, Pizza, Popcorn, Salad, Sandwich, Soup, Utensils, Wheat, type LucideIcon,
} from 'lucide-react'
import { usePhoto } from '../lib/photos'

// Placeholder look per title: an icon on a plate, tinted with the title's hue.
const LOOKS: Record<string, [LucideIcon, number]> = {
  rice: [CookingPot, 95], potatoes: [Popcorn, 80], bread: [Croissant, 65],
  chicken: [Drumstick, 55], 'beef-lamb': [Beef, 20], 'fish-seafood': [Fish, 225],
  'rice-dishes': [CookingPot, 130], 'pasta-noodles': [Utensils, 40], 'sandwiches-wraps': [Sandwich, 110], 'baked-stuffed': [Pizza, 30],
  soups: [Soup, 50], salads: [Salad, 145], 'dips-sauces': [Wheat, 170], snacks: [Cookie, 300], breakfast: [EggFried, 85], desserts: [IceCreamBowl, 350],
  basics: [Wheat, 85], proteins: [Drumstick, 40], 'full-meals': [CookingPot, 145], extras: [Salad, 340],
}

export function Placeholder({ look, plate = '62%' }: { look: string; plate?: string }) {
  const [Icon, hue] = LOOKS[look] ?? [Utensils, 150]
  return (
    <div aria-hidden className="placeholder grid size-full place-items-center" style={{ '--h': hue } as React.CSSProperties}>
      <div className="plate grid aspect-square place-items-center rounded-full" style={{ height: plate }}>
        <Icon className="size-[46%]" strokeWidth={1.6} />
      </div>
    </div>
  )
}

/** The dish photo, or a placeholder for its title. Fills its parent. */
export function Picture({ photo, look, size = 'thumb', plate }: { photo: string | null; look: string; size?: 'full' | 'thumb'; plate?: string }) {
  const url = usePhoto(photo, size)
  if (photo) return url ? <img src={url} alt="" className="size-full object-cover" /> : <div className="size-full bg-surface-2" />
  return <Placeholder look={look} plate={plate} />
}
