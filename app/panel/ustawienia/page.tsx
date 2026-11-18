import { PanelHeading } from '@/components/panel/panel-parts'
import { AvatarForm, PasswordForm, ProfileForm } from '@/components/panel/settings-forms'
import { requireUser } from '@/lib/logowanie/session'

export default async function SettingsPage() {
  const user = await requireUser('/panel/ustawienia')

  return (
    <div className="panel-stack">
      <PanelHeading eyebrow="Twoje konto" title="Ustawienia" />
      <section className="panel-card" aria-labelledby="avatar-title">
        <h2 id="avatar-title">Avatar</h2>
        <AvatarForm user={user} />
      </section>
      <section className="panel-card" aria-labelledby="profile-title">
        <h2 id="profile-title">Profil</h2>
        <ProfileForm key={user.name} user={user} />
      </section>
      <section className="panel-card" aria-labelledby="password-title">
        <h2 id="password-title">Hasło</h2>
        <PasswordForm />
      </section>
    </div>
  )
}
