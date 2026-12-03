import { Headphones, Heart, Music2, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'

function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-8 text-white sm:px-8 sm:py-12">
      <div className="pointer-events-none absolute -left-40 top-0 h-[34rem] w-[34rem] rounded-full bg-[#1ed760]/10 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-48 right-0 h-[32rem] w-[32rem] rounded-full bg-emerald-500/10 blur-[130px]" />

      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-[2rem] border border-white/10 bg-[#151915]/90 shadow-2xl shadow-black/50 backdrop-blur-xl lg:grid-cols-[1fr_0.9fr]">
        <aside className="relative hidden min-h-[42rem] flex-col justify-between overflow-hidden bg-gradient-to-br from-[#1c5537] via-[#17402f] to-[#13251d] p-10 lg:flex">
          <div className="pointer-events-none absolute -right-32 top-20 h-96 w-96 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-16 top-36 h-64 w-64 rounded-full border border-white/10" />
          <Link to="/" className="relative flex w-fit items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1ed760] text-black">
              <Music2 aria-hidden="true" size={23} />
            </span>
            <span className="text-xl font-extrabold tracking-tight">Soundwave</span>
          </Link>

          <div className="relative">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#c5f5d6]">
              <Sparkles size={14} aria-hidden="true" />
              A space for your sound
            </p>
            <h2 className="mt-6 max-w-md text-5xl font-black leading-[1.05] tracking-tight">
              Make every
              <span className="block text-[#9ef0b8]">moment sound</span>
              like you.
            </h2>
            <p className="mt-5 max-w-sm text-sm leading-6 text-white/70">
              Your favorite tracks, personal playlists, and listening history
              — all in one beautifully simple place.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/10 px-3 py-2 text-xs text-white/75">
                <Headphones size={14} className="text-[#9ef0b8]" aria-hidden="true" />
                Your personal player
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/10 px-3 py-2 text-xs text-white/75">
                <Heart size={14} className="text-[#9ef0b8]" aria-hidden="true" />
                Your saved collection
              </span>
            </div>
          </div>

          <p className="relative text-xs text-white/45">
            Music is better when it feels like yours.
          </p>
        </aside>

        <section className="flex min-h-[36rem] flex-col justify-center p-6 sm:p-10 lg:p-12">
          <div className="mb-8 flex items-center justify-center gap-2 text-[#9ef0b8] lg:hidden">
            <Music2 aria-hidden="true" size={25} />
            <span className="text-lg font-extrabold tracking-tight text-white">
              Soundwave
            </span>
          </div>
          <header className="mb-7">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#86efac]">
              Welcome to your music
            </p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              {title}
            </h1>
            <p className="mt-3 text-sm leading-6 text-gray-400">{subtitle}</p>
          </header>

          {children}

          {footer && (
            <div className="mt-7 border-t border-white/10 pt-5 text-center text-sm text-gray-400">
              {footer}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}

export default AuthLayout
