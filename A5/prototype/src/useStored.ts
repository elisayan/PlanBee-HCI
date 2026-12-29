import { useState, useEffect } from 'react'
export const studySession =
  new URLSearchParams(location.search).get('study') === '1'
export function useStored<T>(key: string, fallback: T, temporary = false) {
  const storageKey = (studySession ? 'planbee:study:v2:' : 'planbee:') + key
  const [value, setValue] = useState<T>(() => {
    try {
      return (
        JSON.parse(
          (temporary || studySession ? sessionStorage : localStorage).getItem(
            storageKey,
          ) ?? 'null',
        ) ?? fallback
      )
    } catch {
      return fallback
    }
  })
  useEffect(() => {
    try {
      const storage = temporary || studySession ? sessionStorage : localStorage
      storage.setItem(storageKey, JSON.stringify(value))
    } catch {
      /* Private browsing may disable storage. */
    }
  }, [storageKey, value, temporary])
  return [value, setValue] as const
}
