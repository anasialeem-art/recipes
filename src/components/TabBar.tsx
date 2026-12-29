import { ChartNoAxesColumn, Heart, House, Search } from 'lucide-react'
import { navigate } from '../lib/router'

const TABS = [
  { path: '/', label: 'Home', Icon: House },
  { path: '/search', label: 'Search', Icon: Search },
  { path: '/favorites', label: 'Favorites', Icon: Heart },
  { path: '/progress', label: 'Progress', Icon: ChartNoAxesColumn },
]

export function TabBar({ path }: { path: string }) {
  const active = TABS.find((t) => t.path === path)?.path ?? '/'
  return (
    <nav className="pb-safe border-t border-line bg-surface">
      <div className="mx-auto flex max-w-xl">
        {TABS.map(({ path: p, label, Icon }) => (
          <button key={p} type="button" aria-current={path === p ? 'page' : undefined}
            onClick={() => (path === p ? window.scrollTo({ top: 0, behavior: 'smooth' }) : navigate(p))}
            className={`press flex min-h-16 flex-1 flex-col items-center justify-center gap-0.5 text-[13px] font-semibold ${active === p ? 'text-accent' : 'text-muted'}`}>
            <Icon size={25} strokeWidth={active === p ? 2.4 : 2} />{label}
          </button>
        ))}
      </div>
    </nav>
  )
}
