import React, { useState, useEffect, useMemo } from 'react'
import {
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  Search,
  Layers,
  Globe,
  Database,
  WifiOff,
  X,
} from 'lucide-react'
import { getBilingualTranslation } from '../utils/signMeta'

export default function SupportedSigns() {
  const [signs, setSigns] = useState([])
  const [glossary, setGlossary] = useState({})
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [selectedFilter, setSelectedFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    let mounted = true
    async function fetchSignsData() {
      try {
        setLoading(true)
        setLoadError(null)
        const [signsRes, glossaryRes] = await Promise.all([
          fetch('/api/signs'),
          fetch('/api/glossary'),
        ])

        if (!signsRes.ok || !glossaryRes.ok) {
          throw new Error('Could not load catalog from backend API.')
        }

        const [sJson, gJson] = await Promise.all([signsRes.json(), glossaryRes.json()])
        if (!mounted) return
        setSigns(sJson.signs || [])
        setGlossary(gJson.glossary || {})
      } catch (err) {
        if (mounted) {
          console.warn('Failed to load signs catalog:', err)
          setLoadError('Unable to reach /api/signs. Start the FastAPI backend to load the live vocabulary catalog.')
        }
      } finally {
        if (mounted) setLoading(false)
      }
    }

    fetchSignsData()
    return () => {
      mounted = false
    }
  }, [])

  const isSignImplemented = (label) => {
    const gItem = glossary[label]
    return Boolean(gItem && gItem.status === 'Implemented')
  }

  // Summary counts
  const counts = useMemo(() => {
    const implemented = signs.filter((s) => isSignImplemented(s.label)).length
    return {
      total: signs.length,
      implemented,
      needsDataset: Math.max(0, signs.length - implemented),
      asl: signs.filter((s) => s.supported_dialects?.includes('ASL')).length,
      isl: signs.filter((s) => s.supported_dialects?.includes('ISL')).length,
      bsl: signs.filter((s) => s.supported_dialects?.includes('BSL')).length,
    }
  }, [signs, glossary])

  // Filter + search
  const filteredSigns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return signs.filter((sign) => {
      if (selectedFilter === 'implemented' && !isSignImplemented(sign.label)) return false
      if (selectedFilter === 'needs_dataset' && isSignImplemented(sign.label)) return false
      if (
        ['asl', 'isl', 'bsl'].includes(selectedFilter) &&
        !sign.supported_dialects?.includes(selectedFilter.toUpperCase())
      ) {
        return false
      }

      if (!q) return true
      const tr = sign.translations || getBilingualTranslation(sign.label)
      return (
        sign.label?.toLowerCase().includes(q) ||
        sign.category?.toLowerCase().includes(q) ||
        sign.description?.toLowerCase().includes(q) ||
        tr.en?.toLowerCase().includes(q) ||
        tr.mr?.toLowerCase().includes(q)
      )
    })
  }, [signs, glossary, selectedFilter, searchQuery])

  const filterTabs = [
    { id: 'all', label: 'All Signs', count: counts.total },
    { id: 'implemented', label: 'Rule Recognizer', count: counts.implemented },
    { id: 'needs_dataset', label: 'Needs Dataset', count: counts.needsDataset },
    { id: 'asl', label: 'ASL', count: counts.asl },
    { id: 'isl', label: 'ISL', count: counts.isl },
    { id: 'bsl', label: 'BSL', count: counts.bsl },
  ]

  return (
    <div className="space-y-8 py-4 sm:py-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-brand-500/10 border border-brand-400/25 text-brand-300 text-xs font-semibold">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Bilingual Vocabulary &amp; Implementation Status</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Supported Sign Catalog
          </h1>
          <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
            Browse every sign token with its English &amp; Marathi (<span className="text-brand-300 font-medium">मराठी</span>) meaning,
            regional dialect tags, and honest classification status between geometric rules and dataset-dependent gestures.
          </p>
        </div>

        {/* Live Search Box */}
        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search English, मराठी, category..."
            className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700/80 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-brand-400/60 focus:ring-2 focus:ring-brand-500/20 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Summary Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Total Vocabulary', value: counts.total, icon: Layers, tone: 'text-white' },
          { label: 'Implemented Rules', value: counts.implemented, icon: CheckCircle2, tone: 'text-emerald-400' },
          { label: 'Requires ML Dataset', value: counts.needsDataset, icon: Database, tone: 'text-amber-400' },
          { label: 'Dialect Catalogs', value: 3, icon: Globe, tone: 'text-brand-300' },
        ].map((stat) => {
          const Icon = stat.icon
          return (
            <div key={stat.label} className="glass-card rounded-2xl p-4 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  {stat.label}
                </div>
                <div className={`text-2xl font-extrabold mt-0.5 ${stat.tone}`}>
                  {loading ? '—' : stat.value}
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-center text-slate-400">
                <Icon className={`w-4.5 h-4.5 ${stat.tone}`} />
              </div>
            </div>
          )
        })}
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800/80 pb-4">
        {filterTabs.map((tab) => {
          const active = selectedFilter === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedFilter(tab.id)}
              className={`inline-flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-brand-600 to-sky-600 text-white border-brand-400/50 shadow-md shadow-brand-500/25'
                  : 'bg-slate-900/70 text-slate-400 border-slate-800 hover:text-white hover:border-slate-600'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-md font-mono text-[10px] ${
                  active ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-400'
                }`}
              >
                {loading ? '·' : tab.count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Error State */}
      {loadError && (
        <div className="glass-panel rounded-2xl p-6 flex items-center space-x-4 border-rose-500/30">
          <div className="w-11 h-11 rounded-xl bg-rose-950/70 border border-rose-500/30 flex items-center justify-center text-rose-400 flex-shrink-0">
            <WifiOff className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Catalog Unavailable</h3>
            <p className="text-xs text-slate-400 mt-1">{loadError}</p>
          </div>
        </div>
      )}

      {/* Loading Skeleton Grid */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="glass-card rounded-2xl p-5 space-y-4 animate-pulse">
              <div className="h-6 w-28 rounded bg-slate-800" />
              <div className="h-4 w-full rounded bg-slate-800/70" />
              <div className="h-16 w-full rounded-xl bg-slate-900" />
              <div className="h-4 w-24 rounded bg-slate-800/60" />
            </div>
          ))}
        </div>
      )}

      {/* Empty Search Result */}
      {!loading && !loadError && filteredSigns.length === 0 && (
        <div className="glass-card rounded-2xl py-14 text-center space-y-2">
          <Search className="w-8 h-8 text-slate-600 mx-auto" />
          <p className="text-sm font-bold text-slate-300">No matching signs found</p>
          <p className="text-xs text-slate-500">Try clearing your search or choosing another filter tab.</p>
        </div>
      )}

      {/* Sign Cards Grid */}
      {!loading && filteredSigns.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredSigns.map((sign) => {
            const glossaryItem = glossary[sign.label]
            const isImplemented = isSignImplemented(sign.label)
            const tr = sign.translations || getBilingualTranslation(sign.label)

            return (
              <div
                key={sign.id}
                className={`relative glass-card rounded-2xl p-5 flex flex-col gap-4 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 ${
                  isImplemented ? 'border-emerald-500/25' : 'border-slate-800'
                }`}
              >
                {/* Top Status Accent Line */}
                <div
                  className={`absolute top-0 left-0 right-0 h-[2px] ${
                    isImplemented
                      ? 'bg-gradient-to-r from-emerald-500/80 via-teal-400/80 to-brand-400/80'
                      : 'bg-gradient-to-r from-amber-500/50 to-slate-700/30'
                  }`}
                />

                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-xl font-extrabold text-white tracking-tight">{sign.label}</h3>
                    <div className="flex items-center space-x-2 mt-0.5">
                      <span className="text-sm font-semibold text-brand-300">{tr.mr}</span>
                      <span className="text-slate-700">&bull;</span>
                      <span className="text-[11px] text-slate-400 capitalize">{sign.category}</span>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold border flex-shrink-0 ${
                      isImplemented
                        ? 'bg-emerald-950/70 text-emerald-300 border-emerald-500/35'
                        : 'bg-amber-950/70 text-amber-300 border-amber-500/35'
                    }`}
                  >
                    {isImplemented ? (
                      <>
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Live Rule</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-3 h-3" />
                        <span>Dataset</span>
                      </>
                    )}
                  </span>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">{sign.description}</p>

                {glossaryItem ? (
                  <div className="bg-slate-950/75 rounded-xl p-3.5 text-[11px] space-y-1.5 border border-slate-800/80">
                    <div className="text-slate-300 leading-relaxed">
                      <strong className="text-white">Pose Rule:</strong> {glossaryItem.description}
                    </div>
                    <div className="text-slate-500 font-mono text-[10px]">
                      Method: {glossaryItem.recognition_method}
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-950/50 rounded-xl p-3.5 text-[11px] text-slate-500 border border-slate-800/60">
                    Reserved in bilingual dictionary. Requires labeled multi-modal temporal video dataset for recognition.
                  </div>
                )}

                <div className="mt-auto flex items-center justify-between pt-3 border-t border-slate-800/80 text-xs">
                  <span className="text-[11px] font-mono text-slate-500">Dialects</span>
                  <div className="flex items-center gap-1.5">
                    {(sign.supported_dialects || []).map((code) => (
                      <span
                        key={code}
                        className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700/80 text-slate-200 font-mono font-bold text-[10px]"
                      >
                        {code}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
