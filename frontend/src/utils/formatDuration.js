export const formatDuration = (duration) => {
  if (!Number.isFinite(duration) || duration < 0) {
    return '—'
  }

  const minutes = Math.floor(duration / 60)
  const seconds = Math.floor(duration % 60)

  return `${minutes}:${String(seconds).padStart(2, '0')}`
}
