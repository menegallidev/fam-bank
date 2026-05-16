import Link from "next/link"
import type { LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

type QuickAction = {
  label: string
  href: string
  icon: LucideIcon
  tone?: string
}

export function QuickActionGrid({ actions }: { actions: QuickAction[] }) {
  return (
    <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8">
      {actions.map((action) => (
        <Link
          key={action.href}
          href={action.href}
          className="group flex min-h-20 flex-col items-center justify-center gap-2 rounded-lg border bg-card p-2 text-center text-xs font-medium shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
        >
          <span
            className={cn(
              "flex size-10 items-center justify-center rounded-lg text-white",
              action.tone ?? "bg-slate-900"
            )}
          >
            <action.icon className="size-5" />
          </span>
          <span className="leading-tight">{action.label}</span>
        </Link>
      ))}
    </div>
  )
}
