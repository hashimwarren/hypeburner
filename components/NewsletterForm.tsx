'use client'

import { ReactNode, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/components/lib/utils'

type NewsletterFormProps = {
  title?: string | null
  description?: string | null
  compact?: boolean
  inputId?: string
  className?: string
  headerClassName?: string
  titleClassName?: string
  descriptionClassName?: string
  formClassName?: string
  inputClassName?: string
  buttonClassName?: string
  buttonLabel?: string
  buttonVariant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link'
  buttonSize?: 'default' | 'sm' | 'lg' | 'icon'
  statusClassName?: string
  beforeForm?: ReactNode
  afterForm?: ReactNode
}

type SubmitState = 'idle' | 'submitting' | 'success' | 'error'

type NewsletterApiResponse = {
  ok?: boolean
  message?: string
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

export default function NewsletterForm({
  title,
  description,
  compact = false,
  inputId = 'newsletter-email',
  className,
  headerClassName,
  titleClassName,
  descriptionClassName,
  formClassName,
  inputClassName,
  buttonClassName,
  buttonLabel = 'Subscribe',
  buttonVariant = 'default',
  buttonSize = 'default',
  statusClassName,
  beforeForm,
  afterForm,
}: NewsletterFormProps) {
  const resolvedTitle = title === undefined ? 'Subscribe to the newsletter' : title
  const resolvedDescription =
    description === undefined ? 'Get new posts and launch breakdowns in your inbox.' : description
  const [email, setEmail] = useState('')
  const [state, setState] = useState<SubmitState>('idle')
  const [message, setMessage] = useState('')

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const normalizedEmail = email.trim().toLowerCase()

    if (!isValidEmail(normalizedEmail)) {
      setState('error')
      setMessage('Please enter a valid email address.')
      return
    }

    setState('submitting')
    setMessage('')

    try {
      const response = await fetch('/api/newsletter', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: normalizedEmail }),
      })

      const body = (await response.json().catch(() => null)) as NewsletterApiResponse | null

      if (!response.ok || !body?.ok) {
        setState('error')
        setMessage(
          body?.message || "We couldn't subscribe you right now. Please try again shortly."
        )
        return
      }

      setState('success')
      setMessage(body.message || 'You are subscribed. Welcome to the newsletter.')
      setEmail('')
    } catch {
      setState('error')
      setMessage("We couldn't subscribe you right now. Please try again shortly.")
    }
  }

  return (
    <div
      className={cn('w-full rounded-xl border p-6', compact ? 'max-w-lg' : 'max-w-2xl', className)}
    >
      {(resolvedTitle || resolvedDescription) && (
        <div className={cn('space-y-1', headerClassName)}>
          {resolvedTitle && (
            <h2
              className={cn(
                compact ? 'text-lg font-semibold' : 'text-xl font-semibold',
                titleClassName
              )}
            >
              {resolvedTitle}
            </h2>
          )}
          {resolvedDescription && (
            <p className={cn('text-sm text-gray-600 dark:text-gray-400', descriptionClassName)}>
              {resolvedDescription}
            </p>
          )}
        </div>
      )}

      {beforeForm}

      <form
        onSubmit={onSubmit}
        className={cn('mt-4 flex flex-col gap-3 sm:flex-row sm:items-center', formClassName)}
      >
        <label htmlFor={inputId} className="sr-only">
          Email address
        </label>
        <Input
          id={inputId}
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            setState('idle')
          }}
          placeholder="you@example.com"
          disabled={state === 'submitting'}
          aria-invalid={state === 'error' && !isValidEmail(email.trim())}
          aria-describedby={state !== 'idle' ? `${inputId}-status` : undefined}
          className={inputClassName}
        />
        <Button
          type="submit"
          disabled={state === 'submitting'}
          variant={buttonVariant}
          size={buttonSize}
          className={buttonClassName}
        >
          {state === 'submitting' ? 'Subscribing...' : buttonLabel}
        </Button>
      </form>

      {state !== 'idle' && (
        <p
          id={`${inputId}-status`}
          role={state === 'error' ? 'alert' : 'status'}
          className={cn(
            'mt-3 text-sm',
            state === 'success'
              ? 'text-green-700 dark:text-green-400'
              : 'text-red-700 dark:text-red-400',
            statusClassName
          )}
        >
          {message}
        </p>
      )}

      {afterForm}
    </div>
  )
}
