import React from 'react'
import { Video, BookOpen, Info, LayoutDashboard, Wifi, WifiOff } from 'lucide-react'

function SignBridgeLogo() {
  return (
    <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 via-sky-500 to-indigo-600 p-[1px] shadow-lg shadow-brand-500/25 group-hover:shadow-brand-400/40 transition-shadow">
      <div className="w-full h-full rounded-[11px] bg-slate-950/85 flex items-center justify-center backdrop-blur-sm">
        <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" aria-hidden="true">
          <path
            d="M6 19.5C6 15 9.2 12 14 12C18.8 12 22 15 22 19.5"
            stroke="url(#sbGrad)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M9.5 19.5C9.5 16.8 11.4 15.2 14 15.2C16.6 15.2 18.5 16.8 18.5 19.5"
            stroke="#34d399"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeOpacity="0.9"
          />
          <circle cx="8" cy="8.5" r="2.2" fill="#22d3ee" />
          <circle cx="14" cy="6" r="2.2" fill="#818cf8" />
          <circle cx="20" cy="8.5" r="2.2" fill="#34d399" />
          <path
            d="M9.8 7.6L12.1 6.7M15.9 6.7L18.2 7.6"
            stroke="#cbd5e1"
            strokeWidth="1.2"
            strokeOpacity="0.6"
            strokeLinecap="round"
          />
          <defs>
            <linearGradient id="sbGrad" x1="6" y1="12" x2="22" y2="19.5" gradientUnits="userSpaceOnUse">
              <stop stopColor="#22d3ee" />
              <stop offset="0.55" stopColor="#818cf8" />
              <stop offset="1" stopColor="#34d399" />
            </linearGradient>
          </defs>
        </svg>
      </div>
    </div>
  )
}

export default function Navbar({ activeTab, setActiveTab, backendOnline, backendVersion }) {
  const navItems = [
    { id: 'home', label: 'Overview', icon: LayoutDashboard },
    { id: 'translator', label: 'Live Translator', icon: Video },
    { id: 'signs', label: 'Supported Signs', icon: BookOpen },
    { id: 'about', label: 'About', icon: Info },
  ]

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/70 bg-slate-950/75 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="group flex items-center space-x-3 text-left focus:outline-none"
          >
            <SignBridgeLogo />
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-base sm:text-lg font-extrabold text-white tracking-tight">
                  Sign<span className="text-brand-400">Bridge</span>
                </span>
                <span className="hidden lg:inline-flex items-center text-[10px] uppercase font-mono font-semibold bg-brand-500/10 text-brand-300 border border-brand-500/25 px-2 py-0.5 rounded-full tracking-wider">
                  v{backendVersion || '0.2.0'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block leading-none mt-0.5">
                Sign Language Dialect Translator
              </p>
            </div>
          </button>

          {/* Navigation Pill Bar */}
          <nav
            aria-label="Primary navigation"
            className="flex items-center p-1 rounded-xl bg-slate-900/80 border border-slate-800/90 shadow-inner"
          >
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = activeTab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative flex items-center space-x-1.5 sm:space-x-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-xs sm:text-[13px] font-semibold transition-all duration-200 cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-brand-600 to-sky-600 text-white shadow-md shadow-brand-500/30'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/70'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span className="hidden md:inline">{item.label}</span>
                  <span className="md:hidden sr-only">{item.label}</span>
                </button>
              )
            })}
          </nav>

          {/* Backend Status Indicator */}
          <div className="flex items-center">
            <div
              title={
                backendOnline
                  ? `FastAPI vision backend connected${backendVersion ? ` (v${backendVersion})` : ''}`
                  : 'FastAPI backend unreachable on /api/health'
              }
              className={`flex items-center space-x-2 px-3 py-1.5 rounded-full text-[11px] font-mono font-semibold border transition-colors ${
                backendOnline
                  ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/30 shadow-sm shadow-emerald-900/40'
                  : 'bg-rose-950/60 text-rose-300 border-rose-500/30'
              }`}
            >
              <span className="relative flex h-2 w-2">
                {backendOnline && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                )}
                <span
                  className={`relative inline-flex rounded-full h-2 w-2 ${
                    backendOnline ? 'bg-emerald-400' : 'bg-rose-400'
                  }`}
                />
              </span>
              {backendOnline ? (
                <>
                  <Wifi className="w-3.5 h-3.5 hidden sm:block" />
                  <span className="hidden sm:inline">API Online</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 hidden sm:block" />
                  <span className="hidden sm:inline">Offline</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
