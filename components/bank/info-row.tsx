import { compactId } from "@/lib/formatters"

export function InfoRow({
  label,
  value,
  compact,
}: {
  label: string
  value?: string | number | null
  compact?: boolean
}) {
  const content =
    value === null || value === undefined || value === "" ? "--" : value

  return (
    <div className="flex items-start justify-between gap-4 border-b py-3 last:border-b-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="max-w-[60%] text-right text-sm font-medium break-words">
        {compact && typeof content === "string" ? compactId(content) : content}
      </span>
    </div>
  )
}
