export function getInitials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase('pl')).join('')
}

// The reader's picture, or their initials when they have not added one.
export function UserAvatar({ name, avatarUrl, className = '' }: { name: string; avatarUrl: string | null; className?: string }) {
  return (
    <span className={`user-avatar ${className}`} aria-hidden="true">
      {avatarUrl ? <img src={avatarUrl} alt="" loading="lazy" decoding="async" /> : getInitials(name)}
    </span>
  )
}
