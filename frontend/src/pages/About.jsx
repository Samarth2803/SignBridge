import React from 'react'
import {
  Info,
  Code2,
  ShieldAlert,
  Cpu,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Camera,
  Hand,
  GitBranch,
  Clock,
  Volume2,
} from 'lucide-react'

export default function About() {
  const flow = [
    { label: 'Webcam', sub: '320×240 JPEG', icon: Camera },
    { label: 'MediaPipe', sub: '21 3D Points', icon: Hand },
    { label: 'Rule Engine', sub: '≥ 0.75 Fit', icon: GitBranch },
    { label: 'Stabilizer', sub: '12 Frames', icon: Clock },
    { label: 'EN / मराठी', sub: 'Web Speech', icon: Volume2 },
  ]

  return (
    <div className="space-y-10 py-4 sm:py-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="space-y-3 max-w-3xl">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-brand-500/10 border border-brand-400/25 text-brand-300 text-xs font-semibold">
          <Info className="w-3.5 h-3.5" />
          <span>Architecture &amp; Engineering Principles</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          About <span className="text-gradient-hero">SignBridge</span>
        </h1>
        <p className="text-base text-slate-300 leading-relaxed">
          SignBridge is an assistive computing project engineered to explore real-time sign language
          translation, regional dialect mapping, and bilingual English/Marathi speech output through
          transparent, deterministic computer vision.
        </p>
      </div>

      {/* Visual Data-Flow Strip */}
      <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="text-[11px] font-mono uppercase tracking-wider text-brand-400 font-semibold">
          End-to-End Inference Flow
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-center">
          {flow.map((node, idx) => {
            const Icon = node.icon
            return (
              <div key={node.label} className="relative flex sm:flex-col items-center sm:text-center gap-3 sm:gap-2.5 p-3.5 rounded-2xl bg-slate-950/75 border border-slate-800/90">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500/20 to-indigo-500/20 border border-brand-400/30 flex items-center justify-center text-brand-300 flex-shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">{node.label}</div>
                  <div className="text-[10px] font-mono text-slate-400 mt-0.5">{node.sub}</div>
                </div>
                {idx < flow.length - 1 && (
                  <ArrowRight className="hidden sm:block w-3.5 h-3.5 text-slate-600 absolute -right-2.5 top-1/2 -translate-y-1/2 z-10" />
                )}
              </div>
            )
          })}
        </div>
      </section>

      {/* Honest Comparison Matrix */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="glass-card rounded-3xl p-6 space-y-4 border-emerald-500/25">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Geometric Rule Engine</h2>
              <p className="text-[11px] font-mono text-emerald-400">Implemented &amp; Active</p>
            </div>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Gestures like <strong>Okay</strong>, <strong>Hello</strong>, <strong>Yes</strong>, and{' '}
            <strong>No</strong> have distinct, scale-invariant static geometry (pinch distances, finger curl depths,
            and thumb spread ratios).
          </p>
          <ul className="text-xs text-slate-400 space-y-1.5">
            <li>&bull; Strict confidence gate of <strong className="text-slate-200">≥ 0.75</strong></li>
            <li>&bull; Requires <strong className="text-slate-200">12 consecutive frames</strong> to confirm</li>
            <li>&bull; Protected by a <strong className="text-slate-200">1.6-second cooldown</strong></li>
          </ul>
        </div>

        <div className="glass-card rounded-3xl p-6 space-y-4 border-amber-500/25">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Multi-Modal ML Dataset</h2>
              <p className="text-[11px] font-mono text-amber-400">Transparently Scoped Out</p>
            </div>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Dynamic signs like <strong>“Thank you”</strong> begin at the chin/lips and move forward. Hand-only
            landmarks lack facial anchor context and share an open-palm shape with “Hello”.
          </p>
          <ul className="text-xs text-slate-400 space-y-1.5">
            <li>&bull; Landmark extraction alone &ne; full sign classification</li>
            <li>&bull; Needs <strong className="text-slate-200">MediaPipe Holistic</strong> + motion sequences</li>
            <li>&bull; Zero fake accuracy percentages or mocked outputs</li>
          </ul>
        </div>
      </section>

      {/* Guardrail Disclosure */}
      <section className="glass-card rounded-3xl p-6 sm:p-7 space-y-3 border-slate-800">
        <div className="flex items-center space-x-2.5 text-amber-400">
          <ShieldAlert className="w-5 h-5 flex-shrink-0" />
          <h2 className="text-base font-bold text-white">Methodological Honesty Guardrails</h2>
        </div>
        <p className="text-sm text-slate-300 leading-relaxed">
          Unlike typical prototypes that hardcode predictions or display invented 99% accuracy badges,
          SignBridge explicitly separates implemented static geometric classifiers from signs that require
          dedicated regional video datasets (including native Marathi Sign Language gesture recognition,
          distinct from English/Marathi semantic text translation).
        </p>
      </section>

      {/* Technology Stack */}
      <section className="space-y-4">
        <h2 className="text-2xl font-extrabold text-white">Technology Stack</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="glass-card rounded-2xl p-6 space-y-3">
            <div className="flex items-center space-x-2 text-brand-300 font-bold text-sm">
              <Cpu className="w-4 h-4" />
              <span>Backend &amp; Computer Vision</span>
            </div>
            <ul className="text-xs text-slate-300 space-y-1.5 leading-relaxed">
              <li>&bull; Python 3.14 with FastAPI &amp; Uvicorn ASGI server</li>
              <li>&bull; MediaPipe Tasks HandLandmarker (21 3D spatial landmarks)</li>
              <li>&bull; OpenCV image decoding &amp; preprocessing</li>
              <li>&bull; Scale-invariant rule classifier + bilingual translator</li>
            </ul>
          </div>

          <div className="glass-card rounded-2xl p-6 space-y-3">
            <div className="flex items-center space-x-2 text-emerald-300 font-bold text-sm">
              <Code2 className="w-4 h-4" />
              <span>Frontend &amp; Assistive UX</span>
            </div>
            <ul className="text-xs text-slate-300 space-y-1.5 leading-relaxed">
              <li>&bull; React 18 with Vite bundling &amp; HMR</li>
              <li>&bull; Tailwind CSS v4 with custom obsidian-cyan design system</li>
              <li>&bull; HTML5 Canvas glowing skeletal overlay &amp; SVG morph preview</li>
              <li>&bull; Web Speech API (<code className="font-mono text-brand-300">en-US</code> &amp; <code className="font-mono text-brand-300">mr-IN</code>)</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Project Footer Banner */}
      <section className="relative overflow-hidden glass-panel rounded-3xl p-8 text-center space-y-2 border-brand-500/20">
        <div
          className="absolute inset-0 bg-gradient-to-r from-brand-500/10 via-indigo-500/10 to-emerald-500/10 pointer-events-none"
          aria-hidden="true"
        />
        <div className="relative z-10 space-y-2">
          <div className="text-[11px] font-mono font-bold text-brand-300 uppercase tracking-widest">
            Final Year College Project
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-white">
            SignBridge — Sign Language Dialect Translator
          </div>
          <p className="text-xs sm:text-sm text-slate-400 max-w-xl mx-auto leading-relaxed">
            Built as a transparent, production-quality assistive computer vision foundation connecting
            deaf &amp; hard-of-hearing communication across sign language dialects and bilingual voices.
          </p>
        </div>
      </section>
    </div>
  )
}
