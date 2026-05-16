import * as React from "react"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

type FieldShellProps = {
  label: string
  error?: string
  children: React.ReactNode
}

function FieldShell({ label, error, children }: FieldShellProps) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  )
}

type FormInputProps = React.ComponentProps<typeof Input> & {
  label: string
  error?: string
}

export function FormInput({
  label,
  error,
  className,
  ...props
}: FormInputProps) {
  return (
    <FieldShell label={label} error={error}>
      <Input
        aria-invalid={Boolean(error)}
        className={cn("h-11", className)}
        {...props}
      />
    </FieldShell>
  )
}

export function MoneyInput(props: FormInputProps) {
  return (
    <FormInput
      inputMode="decimal"
      placeholder="0,00"
      autoComplete="off"
      {...props}
    />
  )
}

type FormTextareaProps = React.ComponentProps<typeof Textarea> & {
  label: string
  error?: string
}

export function FormTextarea({
  label,
  error,
  className,
  ...props
}: FormTextareaProps) {
  return (
    <FieldShell label={label} error={error}>
      <Textarea
        aria-invalid={Boolean(error)}
        className={className}
        {...props}
      />
    </FieldShell>
  )
}

type FormSelectProps = React.ComponentProps<typeof NativeSelect> & {
  label: string
  error?: string
}

export function FormSelect({
  label,
  error,
  children,
  ...props
}: FormSelectProps) {
  return (
    <FieldShell label={label} error={error}>
      <NativeSelect aria-invalid={Boolean(error)} {...props}>
        {children}
      </NativeSelect>
    </FieldShell>
  )
}
