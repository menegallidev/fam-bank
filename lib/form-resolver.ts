import { zodResolver } from "@hookform/resolvers/zod"
import type { FieldValues, Resolver } from "react-hook-form"
import type { z } from "zod"

type SchemaInput<TSchema extends z.ZodTypeAny> =
  z.input<TSchema> extends FieldValues ? z.input<TSchema> : FieldValues

export function formResolver<TSchema extends z.ZodTypeAny>(
  schema: TSchema
): Resolver<SchemaInput<TSchema>> {
  return zodResolver(schema as never, undefined, {
    raw: true,
  }) as unknown as Resolver<
    SchemaInput<TSchema>
  >
}
