import { AlertTriangle } from "lucide-react"

import { Button } from "@/components/ui/button"

type ErrorStateProps = {
  title?: string
  message: string
  onRetry?: () => void
}

export function ErrorState({
  title = "Não foi possível carregar",
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-4 text-destructive">
      <div className="flex gap-3">
        <AlertTriangle className="mt-0.5 size-5 shrink-0" />
        <div className="space-y-2">
          <div>
            <p className="font-medium">{title}</p>
            <p className="text-sm opacity-90">{message}</p>
          </div>
          {onRetry ? (
            <Button
              type="button"
              size="sm"
              variant="destructive"
              onClick={onRetry}
            >
              Tentar novamente
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
