'use client'

import { startTransition, useCallback, useEffect, useState } from 'react'
import { useToast } from '@/components/dostawcy/toast-provider'
import { setFavorite } from '@/lib/panel/actions'

const LEGACY_STORAGE_KEY = 'folio-favorites'

// Favorites belong to an account: they come from the server and are saved there. The heart
// changes at once and rolls back if saving fails.
export function useFavorites(enabled: boolean, savedFavorites: string[]) {
  const [favorites, setFavorites] = useState(savedFavorites)
  const { showResult } = useToast()
  const savedKey = savedFavorites.join()

  // Follows the server after login, logout and any change made elsewhere.
  useEffect(() => {
    setFavorites(savedFavorites)
    // The key stands in for the array, which is a new object on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedKey])

  // Drop what older versions of the site kept in this browser.
  useEffect(() => {
    try {
      window.localStorage.removeItem(LEGACY_STORAGE_KEY)
    } catch {
      // Nothing to clean up when storage is unavailable.
    }
  }, [])

  const isFavorite = useCallback((id: string) => favorites.includes(id), [favorites])

  const toggleFavorite = useCallback((id: string) => {
    if (!enabled) return
    const next = !favorites.includes(id)
    const apply = (add: boolean) => setFavorites((current) => add ? [...current.filter((favorite) => favorite !== id), id] : current.filter((favorite) => favorite !== id))
    apply(next)
    startTransition(async () => {
      const result = await setFavorite(id, next)
      if (result.status === 'error') apply(!next)
      showResult(result)
    })
  }, [enabled, favorites, showResult])

  return { favoritesEnabled: enabled, favorites, isFavorite, toggleFavorite }
}
