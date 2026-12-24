import React from 'react'
import {
  Video,
  BookOpen,
  ShieldCheck,
  Zap,
  Sparkles,
  ArrowRight,
  Hand,
  Clock,
  Volume2,
  Cpu,
  Languages,
  CheckCircle2,
  GitBranch,
} from 'lucide-react'
import HeroHandPreview from '../components/HeroHandPreview'
import { IMPLEMENTED_POSES } from '../utils/signMeta'

export default function Home({ setActiveTab, backendStatus, backendOnline }) {
  const metrics = [
    {
      label: 'Vision Engine',
      value: 'MediaPipe Tasks',
      detail: '21 3D spatial hand landmarks',
      icon: Hand,
      accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
    },
    {
      label: 'Stabilization',
      value: '12 Frames',
      detail: 'Consecutive consensus window',
      icon: Clock,
      accent: 'text-brand-300 bg-brand-500/10 border-brand-500/25',
    },
    {
      label: 'Repeat Guard',
      value: '1.6s Cooldown',
      detail: 'Blocks duplicate held triggers',
      icon: ShieldCheck,
      accent: 'text-amber-300 bg-amber-500/10 border-amber-500/25',
    },
    {
      label: 'Confidence Gate',
      value: '≥ 0.75 Fit',
      detail: 'Strict deterministic threshold',
      icon: Zap,
      accent: 'text-indigo-300 bg-indigo-500/10 border-indigo-500/25',
    },
  ]

  const pipelineSteps = [
    {
      step: '01',
      title: 'Hand Landmark Tracking',
      desc: 'OpenCV decodes frames while MediaPipe HandLandmarker extracts 21 spatial 3D coordinates for wrist, knuckles, and fingertips.',
      icon: Cpu,
      tag: 'MediaPipe + OpenCV',
    },
    {
      step: '02',
      title: 'Geometric Rule Engine',
      desc: 'Computes scale-invariant joint distances, finger curl/extension ratios, and pinch proximity for Okay, Hello, Yes, and No.',
      icon: GitBranch,
      tag: 'Rule Fit ≥ 0.75',
    },
    {
      step: '03',
      title: 'Temporal Consensus',
      desc: 'Eliminates flicker by requiring 12 consecutive matching frames before confirming a sign, guarded by a 1.6s cooldown.',
      icon: ShieldCheck,
      tag: '12-Frame Buffer',
    },
    {
      step: '04',
      title: 'Bilingual Speech Output',
      desc: 'Maps confirmed tokens across ASL, ISL & BSL with English and Marathi (मराठी) text plus browser speech synthesis.',
      icon: Volume2,
      tag: 'EN + मराठी TTS',
    },
  ]

  return (
    <div className="space-y-12 py-4 sm:py-6">
      {/* Split Hero Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left Copy */}
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-brand-500/10 border border-brand-400/25 text-brand-300 text-xs font-semibold tracking-wide">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Real-Time Assistive Computer Vision &bull; Bilingual EN / मराठी</span>
          </div>

          <h1 className="text-4xl sm:text-5xl xl:text-6xl font-extrabold text-white tracking-tight leading-[1.08]">
            Translate Hand Signs
            <span className="block mt-1 text-gradient-hero">
              Across Dialects &amp; Voices.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-300/90 leading-relaxed max-w-2xl">
            <strong className="text-white font-semibold">SignBridge</strong> transforms live webcam hand
            geometry into stabilized, spoken English &amp; Marathi output using MediaPipe 21-point tracking,
            scale-invariant rules, and transparent consensus gating — with zero fabricated accuracy claims.
          </p>

          {/* Primary CTAs */}
          <div className="flex flex-wrap items-center gap-3.5 pt-1">
            <button
              type="button"
              onClick={() => setActiveTab('translator')}
              className="group inline-flex items-center space-x-2.5 px-6 py-3.5 rounded-xl bg-gradient-to-r from-brand-500 via-sky-500 to-indigo-500 hover:from-brand-400 hover:via-sky-400 hover:to-indigo-400 text-white font-bold text-sm shadow-xl shadow-brand-500/25 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
            >
              <Video className="w-4.5 h-4.5" />
              <span>Launch Live Translator</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('signs')}
              className="inline-flex items-center space-x-2 px-6 py-3.5 rounded-xl glass-card text-slate-200 hover:text-white font-semibold text-sm transition-all cursor-pointer"
            >
              <BookOpen className="w-4.5 h-4.5 text-brand-400" />
              <span>Browse Supported Signs</span>
            </button>
          </div>

          {/* Honest Quick Status Strip */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs text-slate-400">
            <div className="flex items-center space-x-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>4 static rules live: <strong className="text-slate-200">Okay, Hello, Yes, No</strong></span>
            </div>
            <div className="flex items-center space-x-1.5">
              <Languages className="w-3.5 h-3.5 text-brand-400" />
              <span>English &amp; Marathi output</span>
            </div>
            <div className="flex items-center space-x-1.5 font-mono text-[11px]">
              <span
                className={`w-2 h-2 rounded-full ${
                  backendOnline ? 'bg-emerald-400' : 'bg-rose-400'
                }`}
              />
              <span className={backendOnline ? 'text-emerald-300' : 'text-rose-300'}>
                {backendOnline
                  ? `API Ready${backendStatus?.version ? ` (v${backendStatus.version})` : ''}`
                  : 'API Offline'}
              </span>
            </div>
          </div>
        </div>

        {/* Right Interactive Landmark Showcase */}
        <div className="lg:col-span-5">
          <HeroHandPreview />
        </div>
      </section>

      {/* Key System Metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((m) => {
          const Icon = m.icon
          return (
            <div
              key={m.label}
              className="glass-card rounded-2xl p-5 transition-all duration-200 hover:-translate-y-0.5"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-semibold">
                  {m.label}
                </span>
                <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${m.accent}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="text-xl font-extrabold text-white tracking-tight">{m.value}</div>
              <p className="text-xs text-slate-400 mt-1">{m.detail}</p>
            </div>
          )
        })}
      </section>

      {/* Implemented Bilingual Vocabulary Strip */}
      <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-400 font-semibold">
              Active Rule Recognizers
            </div>
            <h2 className="text-2xl font-extrabold text-white mt-1">
              Ready to Sign Right Now
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Deterministic hand-shape classifiers verified against 21-point MediaPipe landmarks.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('translator')}
            className="inline-flex items-center space-x-1.5 text-xs font-bold text-brand-300 hover:text-brand-200 transition-colors cursor-pointer"
          >
            <span>Try them live</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {IMPLEMENTED_POSES.map((pose) => (
            <button
              key={pose.id}
              type="button"
              onClick={() => setActiveTab('translator')}
              className="text-left group bg-slate-950/70 hover:bg-slate-900/90 border border-slate-800/90 hover:border-emerald-500/40 rounded-2xl p-4 transition-all duration-200 cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xl font-extrabold text-white group-hover:text-emerald-300 transition-colors">
                    {pose.label}
                  </div>
                  <div className="text-sm font-semibold text-brand-300 mt-0.5">{pose.mr}</div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-500/30 text-[10px] font-semibold text-emerald-300">
                  Live
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-3 leading-relaxed">{pose.rule}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Connected Recognition Pipeline */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-brand-400 font-semibold">
              Architecture Flow
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
              How the Recognition Pipeline Works
            </h2>
            <p className="text-sm text-slate-400 mt-1 max-w-xl">
              Four transparent stages turn raw camera frames into stabilized, bilingual spoken translations.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('about')}
            className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <span>Read engineering notes</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="relative grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Desktop horizontal connector */}
          <div
            className="hidden lg:block absolute top-11 left-[12%] right-[12%] h-[2px] bg-gradient-to-r from-brand-500/30 via-indigo-500/40 to-emerald-500/30 pointer-events-none"
            aria-hidden="true"
          />

          {pipelineSteps.map((item) => {
            const Icon = item.icon
            return (
              <div
                key={item.step}
                className="relative glass-card rounded-2xl p-6 space-y-4 transition-all duration-200 hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between">
                  <div className="relative z-10 w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500/20 to-indigo-500/20 border border-brand-400/35 flex items-center justify-center text-brand-300 shadow-lg shadow-brand-950/50">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="font-mono text-xs font-bold text-slate-500">{item.step}</span>
                </div>

                <div>
                  <h3 className="text-base font-bold text-white">{item.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed mt-2">{item.desc}</p>
                </div>

                <div className="pt-2 border-t border-slate-800/80">
                  <span className="inline-block font-mono text-[10px] font-semibold text-brand-300 bg-brand-500/10 border border-brand-500/20 px-2 py-0.5 rounded-md">
                    {item.tag}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
