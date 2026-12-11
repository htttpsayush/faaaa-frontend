import { useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  LayoutDashboard,
  LogOut,
  Settings,
  Utensils,
} from 'lucide-react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { CoachWidget } from '@/components/CoachWidget'
import { ThemeToggle } from '@/components/ThemeProvider'
import { api, type AuthUser } from '@/lib/api'
import { cn } from '@/lib/utils'

interface AppShellProps {
  title: ReactNode
  kicker?: string
  actions?: ReactNode
  children: ReactNode
}

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/workouts', label: 'Workouts', icon: Dumbbell },
  { to: '/meals', label: 'Meals', icon: Utensils },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export function AppShell({ title, kicker, actions, children }: AppShellProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const [collapsed, setCollapsed] = useState(false)
  const [user, setUser] = useState<AuthUser | null>(() => api.getUser())

  useEffect(() => {
    if (!api.getToken()) {
      navigate('/login', { replace: true })
      return
    }
    if (!user) {
      api
        .get<AuthUser>('/users/me')
        .then((u) => {
          api.setUser(u)
          setUser(u)
        })
        .catch(() => {
          // 401 handled by api.ts
        })
    }
  }, [navigate, user])

  function handleLogout() {
    api.logout()
  }

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'PA'

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row overflow-x-hidden">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          'hidden md:flex md:flex-col md:justify-between border-r border-border bg-card transition-[width] duration-200 shrink-0 sticky top-0 h-screen',
          collapsed ? 'w-[72px]' : 'w-60'
        )}
      >
        <div className="p-4 space-y-6">
          <div className="flex items-center justify-between gap-1">
            <Link to="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#FF4D2D] text-white">
                <Activity className="h-4 w-4" aria-hidden="true" />
              </span>
              {!collapsed && <span className="text-base tracking-tight">PulseAI</span>}
            </Link>
            <div className="flex items-center gap-0.5">
              {!collapsed && <ThemeToggle />}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setCollapsed((prev) => !prev)}
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="h-8 w-8 text-muted-foreground hover:text-foreground"
              >
                {collapsed ? (
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                )}
              </Button>
            </div>
          </div>

          <nav aria-label="Main Navigation" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              const active = location.pathname === item.to
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  title={collapsed ? item.label : undefined}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                    active
                      ? 'bg-muted text-foreground border border-border'
                      : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                    collapsed && 'justify-center px-2'
                  )}
                >
                  <Icon
                    className={cn('h-4 w-4 shrink-0', active && 'text-[#FF4D2D]')}
                    aria-hidden="true"
                  />
                  {!collapsed && <span>{item.label}</span>}
                </Link>
              )
            })}
          </nav>
        </div>

        {/* User Profile & Logout */}
        <div className="border-t border-border p-3 space-y-2">
          {collapsed && (
            <div className="flex justify-center">
              <ThemeToggle />
            </div>
          )}
          <div
            className={cn(
              'flex items-center gap-2.5 rounded-lg bg-muted/50 p-2 border border-border',
              collapsed && 'justify-center p-1.5'
            )}
          >
            <Avatar className="h-8 w-8 shrink-0 border border-border">
              <AvatarFallback className="bg-muted text-xs font-semibold text-foreground">
                {initials}
              </AvatarFallback>
            </Avatar>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-foreground">
                  {user?.name || 'Athlete'}
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {user?.email || 'Active Session'}
                </p>
              </div>
            )}
          </div>

          <Button
            type="button"
            variant="ghost"
            onClick={handleLogout}
            className={cn(
              'w-full justify-start text-xs text-muted-foreground hover:bg-destructive/10 hover:text-destructive',
              collapsed && 'justify-center px-0'
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!collapsed && <span className="ml-2">Log Out</span>}
          </Button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-24 md:pb-0">
        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-card/95 backdrop-blur-md px-4 py-2 md:hidden">
          <Link to="/" className="flex items-center gap-2 font-semibold min-h-[44px]">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#FF4D2D] text-white">
              <Activity className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="text-sm">PulseAI</span>
          </Link>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="min-h-[44px] text-xs text-muted-foreground hover:text-destructive"
            >
              <LogOut className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              Logout
            </Button>
          </div>
        </header>

        <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 lg:px-8 space-y-6">
          {/* Page Header */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-border pb-4">
            <div>
              {kicker && (
                <p className="text-[11px] font-semibold tracking-widest text-[#FF4D2D] uppercase">
                  {kicker}
                </p>
              )}
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {title}
              </h1>
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
          </div>

          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-4 border-t border-border bg-card/95 backdrop-blur-md pb-safe md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const active = location.pathname === item.to
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex min-h-[52px] flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium',
                active ? 'text-[#FF4D2D]' : 'text-muted-foreground'
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>

      {/* Floating AI Coach Widget */}
      <CoachWidget />
    </div>
  )
}
