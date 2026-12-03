import type { ComponentProps, ReactNode } from "react"
import { cn } from "@/lib/cn"

/** The look of a form control: a single hairline that brightens on hover and focus, orange when invalid. */
export const fieldControl = cn(
  "w-full rounded-none border-0 border-b border-hairline-strong bg-transparent py-3 text-lg text-fg",
  "placeholder:text-fg-subtle transition-colors duration-500 ease-out-expo",
  "hover:border-fg-subtle focus:border-fg focus:outline-none focus-visible:outline-none",
  "aria-invalid:border-accent",
)

type MessagesProps = {
  readonly id: string
  readonly hint?: ReactNode
  readonly error?: string
}

/** Ids for a control's hint and error, joined for aria-describedby. */
export const describedBy = (id: string, hint: unknown, error: unknown): string | undefined =>
  [hint && !error ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined

/**
 * The hint, or the error in its place. The error sits in a polite live
 * region, so a message that appears on blur is read out even though focus
 * has already moved to the next field.
 */
export function FieldMessages({ id, hint, error }: MessagesProps) {
  return (
    <>
      {hint && !error ? (
        <p id={`${id}-hint`} className="label-mono text-fg-subtle">
          {hint}
        </p>
      ) : null}
      <div aria-live="polite">
        {error ? (
          <p id={`${id}-error`} className="label-mono flex items-baseline gap-2 text-accent">
            <span aria-hidden>◆</span>
            {error}
          </p>
        ) : null}
      </div>
    </>
  )
}

type FieldProps = ComponentProps<"input"> & {
  readonly id: string
  readonly label: string
  readonly hint?: ReactNode
  readonly error?: string
  readonly className?: string
}

/**
 * A labelled input on a single hairline. aria-invalid and aria-describedby
 * tie the error to it. Its ref reaches the input, so React Hook Form's
 * `register` can be spread straight onto it (as onto `SelectField` and `CheckField`).
 */
export function Field({ id, label, hint, error, className, ...props }: FieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="label-mono text-fg-muted">
        {label}
      </label>
      <input
        {...props}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={fieldControl}
      />
      <FieldMessages id={id} hint={hint} error={error} />
    </div>
  )
}

type SelectFieldProps = ComponentProps<"select"> & {
  readonly id: string
  readonly label: string
  readonly hint?: ReactNode
  readonly error?: string
  readonly className?: string
}

/** A native select with the same hairline and a mono chevron. Native, so it is right on every phone. */
export function SelectField({ id, label, hint, error, className, children, ...props }: SelectFieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="label-mono text-fg-muted">
        {label}
      </label>
      <Select id={id} invalid={Boolean(error)} describedBy={describedBy(id, hint, error)} {...props}>
        {children}
      </Select>
      <FieldMessages id={id} hint={hint} error={error} />
    </div>
  )
}

type SelectProps = Omit<ComponentProps<"select">, "className"> & {
  readonly invalid?: boolean
  readonly describedBy?: string
  readonly className?: string
}

export function Select({ invalid, describedBy: described, className, children, ...props }: SelectProps) {
  return (
    <span className={cn("relative block", className)}>
      <select
        {...props}
        aria-invalid={invalid || undefined}
        aria-describedby={described}
        className={cn(fieldControl, "cursor-pointer appearance-none pr-8 [&>option]:bg-surface-2 [&>option]:text-fg")}
      >
        {children}
      </select>
      <svg
        aria-hidden
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="pointer-events-none absolute top-1/2 right-1 size-3.5 -translate-y-1/2 text-fg-subtle"
      >
        <path d="m4 6 4 4 4-4" />
      </svg>
    </span>
  )
}

type CheckFieldProps = Omit<ComponentProps<"input">, "type"> & {
  readonly id: string
  readonly children: ReactNode
  readonly error?: string
}

/**
 * A declaration to tick: a square box that fills with orange, the
 * statement beside it. The whole row is the label, so it is easy to hit.
 */
export function CheckField({ id, children, error, ...props }: CheckFieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="group flex cursor-pointer items-start gap-4 py-1">
        <input
          {...props}
          id={id}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="peer sr-only"
        />
        <span
          aria-hidden
          className={cn(
            "mt-0.5 grid size-5 shrink-0 place-items-center rounded-xs border border-hairline-strong",
            "transition-[background-color,border-color,scale] duration-500 ease-out-expo",
            "group-hover:border-fg-subtle group-active:scale-90",
            "peer-checked:border-accent peer-checked:bg-accent peer-checked:text-bg",
            "peer-aria-invalid:border-accent",
            "peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-accent",
            "[&>svg]:opacity-0 peer-checked:[&>svg]:opacity-100",
          )}
        >
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" className="size-3.5 transition-opacity">
            <path d="m3.5 8.5 3 3 6-7" />
          </svg>
        </span>
        <span className="text-[0.9375rem] leading-relaxed text-fg-muted transition-colors duration-500 group-hover:text-fg peer-checked:text-fg">
          {children}
        </span>
      </label>
      <div className="pl-9">
        <FieldMessages id={id} error={error} />
      </div>
    </div>
  )
}
