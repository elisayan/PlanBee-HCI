// Mark the first entry as a boundary, including when opened from an external link.
export function markEntry(first = false) {
  if (typeof history.state?.planbee !== 'boolean')
    history.replaceState(
      {
        ...history.state,
        planbee: !first,
        entry: first ? 'initial' : crypto.randomUUID(),
      },
      '',
    )
}
export function goBack() {
  if (history.state?.planbee) history.back()
  else location.replace('#home')
}
