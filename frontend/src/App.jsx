import React, { useState, useEffect } from 'react'
import Navbar from './components/Navbar'
import Home from './pages/Home'
import Translator from './pages/Translator'
import SupportedSigns from './pages/SupportedSigns'
import About from './pages/About'

export default function App() {
  const [activeTab, setActiveTab] = useState('home')
  const [backendOnline, setBackendOnline] = useState(false)
  const [backendStatus, setBackendStatus] = useState(null)

  // Check backend health on mount and periodically
  useEffect(() => {
    let mounted = true
    async function checkHealth() {
      try {
        const res = await fetch('/api/health')
        if (!mounted) return
        if (res.ok) {
          const data = await res.json()
          setBackendOnline(true)
          setBackendStatus(data)
        } else {
          setBackendOnline(false)
        }
      } catch {
        if (mounted) setBackendOnline(false)
      }
    }

    checkHealth()
    const interval = setInterval(checkHealth, 8000)
    return () => {
      mounted = false
      clearInterval(interval)
    }
  }, [])

  return (
    <div className="relative min-h-screen bg-[#030712] text-slate-100 flex flex-col font-sans overflow-x-hidden">
      {/* Ambient Background Aurora & Grid */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
        <div className="absolute inset-0 bg-grid-pattern opacity-80" />
        <div className="absolute -top-40 left-1/4 w-[34rem] h-[34rem] rounded-full bg-brand-500/12 blur-[120px] animate-float-slow" />
        <div
          className="absolute top-1/3 -right-32 w-[28rem] h-[28rem] rounded-full bg-indigo-500/12 blur-[120px] animate-float-slow"
          style={{ animationDelay: '-3.5s' }}
        />
        <div
          className="absolute -bottom-32 left-10 w-[26rem] h-[26rem] rounded-full bg-emerald-500/8 blur-[120px] animate-float-slow"
          style={{ animationDelay: '-6s' }}
        />
      </div>

      {/* Top Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        backendOnline={backendOnline}
        backendVersion={backendStatus?.version}
      />

      {/* Main Content Area */}
      <main
        key={activeTab}
        className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 animate-fade-in-up"
      >
        {activeTab === 'home' && (
          <Home
            setActiveTab={setActiveTab}
            backendStatus={backendStatus}
            backendOnline={backendOnline}
          />
        )}
        {activeTab === 'translator' && (
          <Translator backendOnline={backendOnline} />
        )}
        {activeTab === 'signs' && <SupportedSigns />}
        {activeTab === 'about' && <About />}
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-slate-800/70 bg-slate-950/70 backdrop-blur-md py-6 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2.5">
            <span className="font-bold text-slate-300">SignBridge</span>
            <span className="text-slate-700">&bull;</span>
            <span>Real-Time Assistive Computer Vision</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {['ASL', 'ISL', 'BSL'].map((code) => (
              <span
                key={code}
                className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 font-mono text-[10px] font-semibold text-slate-300"
              >
                {code}
              </span>
            ))}
            <span className="text-slate-700 mx-1">|</span>
            <span className="text-slate-400">English &amp; मराठी</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
