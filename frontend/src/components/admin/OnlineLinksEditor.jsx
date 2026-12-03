
import { ExternalLink, Plus, X, Play } from 'lucide-react'
import { onlineLinkPlatforms } from '../../utils/onlineLinks'

// Convert Spotify URL into embed information
function getSpotifyEmbed(value) {
  if (!value?.trim()) return null

  try {
    const url = value.trim()

    let type
    let id

    // Spotify URI
    if (url.startsWith('spotify:')) {
      const parts = url.split(':')

      type = parts[1]
      id = parts[2]
    } else {
      const parsedUrl = new URL(url)

      const allowedHosts = [
        'open.spotify.com',
        'www.open.spotify.com',
      ]

      if (!allowedHosts.includes(parsedUrl.hostname)) {
        return null
      }

      const parts = parsedUrl.pathname
        .split('/')
        .filter(Boolean)

      const supportedTypes = [
        'track',
        'album',
        'playlist',
        'artist',
        'episode',
        'show',
      ]

      const typeIndex = parts.findIndex((part) =>
        supportedTypes.includes(part)
      )

      if (typeIndex === -1) return null

      type = parts[typeIndex]
      id = parts[typeIndex + 1]
    }

    const supportedTypes = [
      'track',
      'album',
      'playlist',
      'artist',
      'episode',
      'show',
    ]

    if (
      !supportedTypes.includes(type) ||
      !id ||
      !/^[a-zA-Z0-9]+$/.test(id)
    ) {
      return null
    }

    const height =
      type === 'track' || type === 'episode'
        ? 152
        : 352

    return {
      type,
      height,
      url: `https://open.spotify.com/embed/${type}/${id}?utm_source=generator`,
    }
  } catch {
    return null
  }
}

function OnlineLinksEditor({
  links = [],
  onChange,
  onSpotifyUrlBlur,
  onSpotifyUrlChange,
}) {
  // Update link
  const updateLink = (index, key, value) => {
    onChange(
      links.map((link, linkIndex) =>
        linkIndex === index
          ? { ...link, [key]: value }
          : link
      )
    )

    onSpotifyUrlChange?.()
  }

  // Add link
  const addLink = () => {
    if (links.length >= 10) return

    onChange([
      ...links,
      {
        label: 'Spotify',
        url: '',
      },
    ])
  }

  // Remove link
  const removeLink = (index) => {
    onChange(
      links.filter((_, linkIndex) => linkIndex !== index)
    )

    onSpotifyUrlChange?.()
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-black/15 p-4 sm:p-5">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-2 text-sm font-semibold">
            <ExternalLink
              size={15}
              className="text-[#9ef0b8]"
            />

            Streaming and info links

            <span className="font-normal text-white/40">
              · optional
            </span>
          </p>

          <p className="mt-1 text-xs text-white/40">
            Paste Spotify songs, artists, albums and playlists.
          </p>
        </div>

        <button
          type="button"
          onClick={addLink}
          disabled={links.length >= 10}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-2 text-xs font-semibold text-white/75 transition hover:border-[#1ed760]/40 hover:text-[#9ef0b8] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus size={14} />
          Add link
        </button>
      </div>

      {/* Links */}
      {links.length > 0 && (
        <div className="mt-4 space-y-4">

          {links.map((link, index) => {
            const isCustomPlatform =
              !onlineLinkPlatforms.includes(link.label)

            const platformValue = isCustomPlatform
              ? 'Other'
              : link.label

            const spotifyEmbed =
              link.label === 'Spotify'
                ? getSpotifyEmbed(link.url)
                : null

            return (
              <div
                key={`${index}-${link.label}`}
                className="space-y-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3"
              >

                {/* Input Fields */}
                <div
                  className={`grid gap-2 ${
                    isCustomPlatform
                      ? 'sm:grid-cols-[minmax(8rem,0.65fr)_minmax(8rem,0.8fr)_minmax(12rem,1.5fr)_auto]'
                      : 'sm:grid-cols-[minmax(8rem,0.65fr)_minmax(12rem,1.5fr)_auto]'
                  }`}
                >

                  {/* Platform */}
                  <label
                    className="sr-only"
                    htmlFor={`online-link-platform-${index}`}
                  >
                    Link platform {index + 1}
                  </label>

                  <select
                    id={`online-link-platform-${index}`}
                    value={platformValue}
                    onChange={(event) =>
                      updateLink(
                        index,
                        'label',
                        event.target.value === 'Other'
                          ? ''
                          : event.target.value
                      )
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#101310] px-3 py-2.5 text-sm text-gray-200 outline-none focus:border-[#86efac]/60"
                  >
                    {onlineLinkPlatforms.map((platform) => (
                      <option key={platform} value={platform}>
                        {platform}
                      </option>
                    ))}

                    <option value="Other">
                      Other
                    </option>
                  </select>

                  {/* Custom Platform */}
                  {isCustomPlatform && (
                    <input
                      value={link.label}
                      onChange={(event) =>
                        updateLink(
                          index,
                          'label',
                          event.target.value
                        )
                      }
                      maxLength={60}
                      placeholder="Service name"
                      className="ui-field"
                    />
                  )}

                  {/* URL */}
                  <label
                    className="sr-only"
                    htmlFor={`online-link-url-${index}`}
                  >
                    Link URL {index + 1}
                  </label>

                  <input
                    id={`online-link-url-${index}`}
                    type="url"
                    value={link.url}
                    onChange={(event) =>
                      updateLink(
                        index,
                        'url',
                        event.target.value
                      )
                    }
                    onBlur={() => {
                      if (link.label === 'Spotify') {
                        onSpotifyUrlBlur?.(link.url)
                      }
                    }}
                    maxLength={2048}
                    placeholder={
                      link.label === 'Spotify'
                        ? 'https://open.spotify.com/track/...'
                        : 'https://...'
                    }
                    className="ui-field"
                  />

                  {/* Remove */}
                  <button
                    type="button"
                    onClick={() => removeLink(index)}
                    aria-label={`Remove ${link.label || 'custom'} link`}
                    className="flex h-10 w-10 items-center justify-center rounded-full text-white/50 transition hover:bg-red-400/10 hover:text-red-200"
                  >
                    <X size={17} />
                  </button>
                </div>

                {/* Spotify Player */}
                {link.label === 'Spotify' && (
                  <div className="overflow-hidden rounded-xl">

                    {spotifyEmbed ? (
                      <>
                        <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#9ef0b8]">
                          <Play size={14} />
                          Spotify {spotifyEmbed.type} Player
                        </div>

                        <iframe
                          key={spotifyEmbed.url}
                          src={spotifyEmbed.url}
                          width="100%"
                          height={spotifyEmbed.height}
                          style={{
                            border: 0,
                            borderRadius: '12px',
                            display: 'block',
                          }}
                          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                          loading="eager"
                          referrerPolicy="strict-origin-when-cross-origin"
                          title={`Spotify ${spotifyEmbed.type} player ${index + 1}`}
                        />

                        <p className="mt-2 text-xs text-white/40">
                          Press Play inside Spotify to start audio.
                        </p>
                      </>
                    ) : link.url ? (
                      <p className="text-xs text-red-300">
                        Invalid Spotify URL. Copy the link directly
                        from Spotify and try again.
                      </p>
                    ) : (
                      <p className="text-xs text-white/30">
                        Paste a Spotify URL to load the player.
                      </p>
                    )}

                  </div>
                )}

              </div>
            )
          })}

        </div>
      )}

      {links.length >= 10 && (
        <p className="mt-3 text-xs text-white/40">
          Maximum 10 links allowed.
        </p>
      )}

    </section>
  )
}

export default OnlineLinksEditor
