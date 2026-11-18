'use client'

import { useRef, useTransition, type ChangeEvent } from 'react'
import { FormField, FormStatus, PasswordInput, SubmitButton, fieldA11y } from '@/components/formularze/form-field'
import { useAuthForm } from '@/components/formularze/use-auth-form'
import { useToast } from '@/components/dostawcy/toast-provider'
import { UserAvatar } from '@/components/wspolne/user-avatar'
import type { ChangePasswordValues, ProfileValues, User } from '@/lib/logowanie/types'
import { MIN_PASSWORD_LENGTH, validateChangePassword, validateProfile } from '@/lib/logowanie/validation'
import { changePassword, removeAvatar, updateProfile, uploadAvatar } from '@/lib/panel/actions'
import { MAX_AVATAR_BYTES } from '@/lib/panel/validation'

export function ProfileForm({ user }: { user: User }) {
  const { showResult } = useToast()
  const { values, errors, pending, result, formRef, setValue, handleSubmit } = useAuthForm({
    initialValues: { displayName: user.name },
    validate: validateProfile,
    submit: async (submitted: ProfileValues) => {
      const response = await updateProfile(submitted)
      // A toast, because the saved name remounts this form and would clear a message inside it.
      if (response.status === 'success') showResult(response)
      return response.status === 'success' ? { status: 'success' as const } : response
    },
  })

  return (
    <form ref={formRef} className="auth-form" onSubmit={handleSubmit} noValidate>
      <FormField id="displayName" label="Nazwa wyświetlana" error={errors.displayName} hint="Widać ją przy Twoich recenzjach">
        <input className="auth-input" name="displayName" type="text" autoComplete="nickname" value={values.displayName} onChange={(event) => setValue('displayName', event.target.value)} {...fieldA11y('displayName', errors.displayName, 'Widać ją przy Twoich recenzjach')} />
      </FormField>
      <FormField id="email" label="E-mail">
        <input id="email" className="auth-input" type="email" value={user.email} readOnly />
      </FormField>
      <SubmitButton pending={pending} label="Zapisz" pendingLabel="Zapisywanie…" />
      <FormStatus result={result?.message ? result : null} />
    </form>
  )
}

export function AvatarForm({ user }: { user: User }) {
  const [pending, startTransition] = useTransition()
  const { showResult } = useToast()
  const inputRef = useRef<HTMLInputElement>(null)

  function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    if (file.size > MAX_AVATAR_BYTES) {
      showResult({ status: 'error', message: 'Zdjęcie może mieć najwyżej 2 MB' })
      event.target.value = ''
      return
    }
    const formData = new FormData()
    formData.set('avatar', file)
    startTransition(async () => {
      showResult(await uploadAvatar(formData))
      if (inputRef.current) inputRef.current.value = ''
    })
  }

  return (
    <div className="avatar-form">
      <UserAvatar className="avatar-preview" name={user.name} avatarUrl={user.avatarUrl} />
      <div className="avatar-form-controls">
        <label className="panel-button panel-button-primary" aria-disabled={pending}>
          {pending ? 'Zapisywanie…' : 'Wybierz zdjęcie'}
          <input ref={inputRef} className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" disabled={pending} onChange={upload} />
        </label>
        {user.avatarUrl && <button className="panel-button" type="button" disabled={pending} onClick={() => startTransition(async () => showResult(await removeAvatar()))}>Usuń zdjęcie</button>}
        <p className="auth-hint">JPG, PNG lub WebP, do 2 MB. Bez zdjęcia pokazujemy Twoje inicjały.</p>
      </div>
    </div>
  )
}

export function PasswordForm() {
  const { showResult } = useToast()
  const { values, errors, pending, result, formRef, setValue, handleSubmit, reset } = useAuthForm({
    initialValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
    validate: validateChangePassword,
    submit: async (submitted: ChangePasswordValues) => {
      const response = await changePassword(submitted)
      if (response.status === 'success') {
        showResult(response)
        reset()
        return { status: 'success' as const }
      }
      return response
    },
  })
  const passwordHint = `Co najmniej ${MIN_PASSWORD_LENGTH} znaków`

  return (
    <form ref={formRef} className="auth-form" onSubmit={handleSubmit} noValidate>
      <FormField id="currentPassword" label="Obecne hasło" error={errors.currentPassword}>
        <PasswordInput name="currentPassword" autoComplete="current-password" value={values.currentPassword} onChange={(event) => setValue('currentPassword', event.target.value)} {...fieldA11y('currentPassword', errors.currentPassword)} />
      </FormField>
      <FormField id="newPassword" label="Nowe hasło" error={errors.newPassword} hint={passwordHint}>
        <PasswordInput name="newPassword" autoComplete="new-password" value={values.newPassword} onChange={(event) => setValue('newPassword', event.target.value)} {...fieldA11y('newPassword', errors.newPassword, passwordHint)} />
      </FormField>
      <FormField id="confirmPassword" label="Powtórz nowe hasło" error={errors.confirmPassword}>
        <PasswordInput name="confirmPassword" autoComplete="new-password" value={values.confirmPassword} onChange={(event) => setValue('confirmPassword', event.target.value)} {...fieldA11y('confirmPassword', errors.confirmPassword)} />
      </FormField>
      <SubmitButton pending={pending} label="Zmień hasło" pendingLabel="Zapisywanie…" />
      <FormStatus result={result?.message ? result : null} />
    </form>
  )
}
