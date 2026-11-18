'use client'

import { FormField, FormStatus, PasswordInput, SubmitButton, fieldA11y } from '@/components/formularze/form-field'
import { useAuthForm } from '@/components/formularze/use-auth-form'
import { setNewPassword } from '@/lib/logowanie/actions'
import { MIN_PASSWORD_LENGTH, validateNewPassword } from '@/lib/logowanie/validation'

export function NewPasswordForm() {
  const { values, errors, pending, result, formRef, setValue, handleSubmit } = useAuthForm({
    initialValues: { password: '', confirmPassword: '' },
    validate: validateNewPassword,
    submit: setNewPassword,
  })
  const passwordHint = `Co najmniej ${MIN_PASSWORD_LENGTH} znaków`

  return (
    <form ref={formRef} className="auth-form" onSubmit={handleSubmit} noValidate>
      <FormField id="password" label="Nowe hasło" error={errors.password} hint={passwordHint}>
        <PasswordInput name="password" autoComplete="new-password" value={values.password} onChange={(event) => setValue('password', event.target.value)} {...fieldA11y('password', errors.password, passwordHint)} />
      </FormField>
      <FormField id="confirmPassword" label="Powtórz hasło" error={errors.confirmPassword}>
        <PasswordInput name="confirmPassword" autoComplete="new-password" value={values.confirmPassword} onChange={(event) => setValue('confirmPassword', event.target.value)} {...fieldA11y('confirmPassword', errors.confirmPassword)} />
      </FormField>
      <SubmitButton pending={pending} label="Zapisz nowe hasło" pendingLabel="Zapisywanie…" />
      <FormStatus result={result} />
    </form>
  )
}
