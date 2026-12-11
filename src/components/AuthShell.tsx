import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Activity } from 'lucide-react'
import { ThemeToggle } from '@/components/ThemeProvider'

interface AuthShellProps {
  headline: string
  subline: string
  children: ReactNode
}

const DISCIPLINE_TAGS = ['HOME WORKOUT', 'STRENGTH', 'MUSCLE GAIN', 'FAT BURN']

export function AuthShell({ headline, subline, children }: AuthShellProps) {
  return (
    <div className="min-h-screen bg-background text-foreground grid lg:grid-cols-12 overflow-x-hidden">
      {/* Left Athletic Brand Panel */}
      <aside className="hidden lg:col-span-5 lg:flex flex-col justify-between border-r border-border bg-card p-10">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 font-semibold tracking-tight w-fit">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#FF4D2D] text-white">
              <Activity className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-base tracking-tight">PulseAI</span>
          </Link>
          <ThemeToggle />
        </div>

        <div className="space-y-6">
          <h1 className="text-4xl font-bold tracking-tight leading-[1.05] text-foreground">
            {headline}
          </h1>
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">{subline}</p>
          <div className="flex flex-wrap gap-2">
            {DISCIPLINE_TAGS.map((tag) => (
              <span
                key={tag}
                className="rounded border border-border bg-muted/60 px-2.5 py-1 text-[11px] font-semibold tracking-wider text-muted-foreground"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-border bg-muted/40 p-4 flex items-center gap-3">
          <img
            src="/assets/cr7-coach.png"
            alt="Coach CR7"
            className="h-10 w-10 rounded-full border border-border object-cover"
          />
          <div>
            <p className="text-xs font-semibold tracking-wide text-foreground">COACH CR7</p>
            <p className="text-xs text-muted-foreground">
              Consistent sessions beat occasional intensity.
            </p>
          </div>
        </div>
      </aside>

      {/* Right Form Panel */}
      <main className="lg:col-span-7 flex flex-col items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-6 flex w-full max-w-md items-center justify-between lg:hidden">
          <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight min-h-[44px]">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#FF4D2D] text-white">
              <Activity className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-base">PulseAI</span>
          </Link>
          <ThemeToggle />
        </div>

        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  )
}
