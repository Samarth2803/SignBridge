import React, { useEffect, useState } from 'react'
import { Scan, Sparkles, CheckCircle2 } from 'lucide-react'

// Standard MediaPipe 21-landmark hand topology
const BONES = [
  // Thumb
  [0, 1], [1, 2], [2, 3], [3, 4],
  // Index
  [0, 5], [5, 6], [6, 7], [7, 8],
  // Middle
  [5, 9], [9, 10], [10, 11], [11, 12],
  // Ring
  [9, 13], [13, 14], [14, 15], [15, 16],
  // Pinky
  [13, 17], [17, 18], [18, 19], [19, 20],
  // Palm base
  [0, 17],
]

const TIPS = new Set([4, 8, 12, 16, 20])
const PALM_POLY = [0, 1, 5, 9, 13, 17]

// Hand-crafted normalized 21-point poses inside a 320x300 viewBox
// Accurately mirrors the 4 implemented backend geometric rule classifiers
const POSES = {
  hello: {
    id: 'hello',
    label: 'Hello',
    mr: 'नमस्कार',
    metric: '5/5 fingers extended',
    score: 'Rule Match',
    pinchPoints: [],
    points: [
      [160, 260], // 0 wrist
      [120, 232], [92, 196], [70, 164], [52, 134],   // 1-4 thumb open
      [124, 162], [112, 118], [104, 82], [98, 48],   // 5-8 index open
      [152, 154], [150, 104], [148, 66], [147, 32],  // 9-12 middle open
      [182, 160], [190, 114], [196, 78], [202, 46],  // 13-16 ring open
      [208, 176], [224, 142], [238, 114], [250, 88], // 17-20 pinky open
    ],
  },
  okay: {
    id: 'okay',
    label: 'Okay',
    mr: 'ठीक आहे',
    metric: 'Thumb-index pinch ring',
    score: 'Pinch Fit',
    pinchPoints: [4, 8],
    points: [
      [162, 262], // 0 wrist
      [122, 232], [96, 194], [88, 154], [108, 128],  // 1-4 thumb pinching
      [128, 162], [108, 124], [99, 106], [111, 125], // 5-8 index curling to thumb
      [158, 154], [162, 106], [166, 68], [168, 34],  // 9-12 middle straight
      [188, 160], [198, 114], [206, 78], [212, 46],  // 13-16 ring straight
      [212, 176], [228, 142], [242, 114], [254, 88], // 17-20 pinky straight
    ],
  },
  yes: {
    id: 'yes',
    label: 'Yes',
    mr: 'हो',
    metric: '4 fingers curled (fist)',
    score: 'Fist Fit',
    pinchPoints: [],
    points: [
      [160, 262], // 0 wrist
      [118, 228], [106, 186], [134, 164], [164, 168], // 1-4 thumb folded across
      [126, 158], [122, 134], [128, 164], [132, 192], // 5-8 index curled
      [156, 152], [156, 126], [156, 160], [156, 192], // 9-12 middle curled
      [186, 158], [186, 134], [184, 166], [180, 196], // 13-16 ring curled
      [210, 172], [212, 152], [206, 178], [198, 204], // 17-20 pinky curled
    ],
  },
  no: {
    id: 'no',
    label: 'No',
    mr: 'नाही',
    metric: '3-finger convergence',
    score: '3-Tip Pinch',
    pinchPoints: [4, 8, 12],
    points: [
      [160, 262], // 0 wrist
      [122, 232], [100, 192], [96, 150], [122, 120],  // 1-4 thumb up
      [130, 160], [116, 118], [114, 92], [124, 116],  // 5-8 index pinching
      [158, 154], [152, 110], [140, 92], [128, 118],  // 9-12 middle pinching
      [186, 160], [190, 146], [186, 178], [180, 204], // 13-16 ring curled
      [210, 176], [214, 160], [208, 186], [200, 210], // 17-20 pinky curled
    ],
  },
}

const POSE_ORDER = ['okay', 'hello', 'yes', 'no']

export default function HeroHandPreview() {
  const [activePoseId, setActivePoseId] = useState('okay')
  const [autoPlay, setAutoPlay] = useState(true)

  useEffect(() => {
    if (!autoPlay) return
    const timer = setInterval(() => {
      setActivePoseId((prev) => {
        const nextIdx = (POSE_ORDER.indexOf(prev) + 1) % POSE_ORDER.length
        return POSE_ORDER[nextIdx]
      })
    }, 3200)
    return () => clearInterval(timer)
  }, [autoPlay])

  const pose = POSES[activePoseId]
  const palmPointsAttr = PALM_POLY.map((idx) => pose.points[idx].join(',')).join(' ')

  const pinchCenter =
    pose.pinchPoints.length > 0
      ? pose.pinchPoints
          .reduce(
            (acc, idx) => [acc[0] + pose.points[idx][0], acc[1] + pose.points[idx][1]],
            [0, 0]
          )
          .map((sum) => sum / pose.pinchPoints.length)
      : null

  return (
    <div className="relative glass-panel rounded-3xl p-5 sm:p-6 overflow-hidden">
      {/* Decorative corner glow */}
      <div
        className="absolute -top-20 -right-20 w-56 h-56 rounded-full bg-brand-400/15 blur-3xl pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-24 -left-16 w-56 h-56 rounded-full bg-emerald-500/12 blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      {/* Top viewport bar */}
      <div className="relative z-10 flex items-center justify-between mb-3">
        <div className="flex items-center space-x-2">
          <div className="w-7 h-7 rounded-lg bg-brand-500/15 border border-brand-400/30 flex items-center justify-center text-brand-300">
            <Scan className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-300 font-semibold">
              Geometric Pose Preview
            </div>
            <div className="text-[10px] text-slate-500 leading-tight">
              Illustrative 21-landmark topology
            </div>
          </div>
        </div>

        <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-emerald-950/70 border border-emerald-500/30 text-[10px] font-mono font-semibold text-emerald-300">
          <CheckCircle2 className="w-3 h-3" />
          <span>{pose.score}</span>
        </span>
      </div>

      {/* Viewport stage */}
      <div className="relative z-10 aspect-[16/14] rounded-2xl bg-slate-950/90 border border-slate-800/90 overflow-hidden flex items-center justify-center">
        {/* Background radar grid */}
        <div className="absolute inset-0 bg-grid-pattern opacity-100" aria-hidden="true" />
        {/* Scanning line */}
        <div
          className="absolute left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-brand-400/70 to-transparent animate-scan-sweep pointer-events-none"
          aria-hidden="true"
        />

        {/* Targeting corner brackets */}
        <div className="absolute top-3 left-3 w-5 h-5 border-t-2 border-l-2 border-brand-400/60 rounded-tl-md" />
        <div className="absolute top-3 right-3 w-5 h-5 border-t-2 border-r-2 border-brand-400/60 rounded-tr-md" />
        <div className="absolute bottom-3 left-3 w-5 h-5 border-b-2 border-l-2 border-brand-400/60 rounded-bl-md" />
        <div className="absolute bottom-3 right-3 w-5 h-5 border-b-2 border-r-2 border-brand-400/60 rounded-br-md" />

        {/* Live Telemetry Floating Tag */}
        <div className="absolute top-3.5 left-10 right-10 flex items-center justify-between text-[10px] font-mono text-slate-400 pointer-events-none">
          <span>LM: 0..20 (3D)</span>
          <span className="text-brand-300">{pose.metric}</span>
        </div>

        {/* SVG Hand Skeleton */}
        <svg viewBox="0 0 320 300" className="w-full h-full max-w-[320px] relative z-10" role="img" aria-label={`Illustrative 21-landmark hand pose for ${pose.label}`}>
          <defs>
            <linearGradient id="boneGlow" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#22d3ee" />
              <stop offset="55%" stopColor="#34d399" />
              <stop offset="100%" stopColor="#818cf8" />
            </linearGradient>
            <radialGradient id="tipHalo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="pinchHalo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Translucent Palm Surface */}
          <polygon
            points={palmPointsAttr}
            fill="rgba(6, 182, 212, 0.08)"
            stroke="rgba(34, 211, 238, 0.2)"
            strokeWidth="1"
            style={{ transition: 'all 550ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          />

          {/* Pinch highlight ring for Okay / No */}
          {pinchCenter && (
            <g>
              <circle
                cx={pinchCenter[0]}
                cy={pinchCenter[1]}
                r="28"
                fill="url(#pinchHalo)"
                style={{ transition: 'all 550ms cubic-bezier(0.22, 1, 0.36, 1)' }}
              />
              <circle
                cx={pinchCenter[0]}
                cy={pinchCenter[1]}
                r="17"
                fill="none"
                stroke="#34d399"
                strokeWidth="1.5"
                strokeDasharray="4 3"
                style={{ transition: 'all 550ms cubic-bezier(0.22, 1, 0.36, 1)' }}
              />
            </g>
          )}

          {/* Bone Connections */}
          {BONES.map(([a, b]) => (
            <line
              key={`${a}-${b}`}
              x1={pose.points[a][0]}
              y1={pose.points[a][1]}
              x2={pose.points[b][0]}
              y2={pose.points[b][1]}
              stroke="url(#boneGlow)"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeOpacity="0.9"
              style={{ transition: 'all 550ms cubic-bezier(0.22, 1, 0.36, 1)' }}
            />
          ))}

          {/* Landmark Joints */}
          {pose.points.map(([x, y], idx) => {
            const isTip = TIPS.has(idx)
            const isWrist = idx === 0
            return (
              <g key={idx}>
                {(isTip || isWrist) && (
                  <circle
                    cx={x}
                    cy={y}
                    r={isWrist ? 13 : 11}
                    fill="url(#tipHalo)"
                    style={{ transition: 'all 550ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                  />
                )}
                <circle
                  cx={x}
                  cy={y}
                  r={isTip ? 5.2 : isWrist ? 5.5 : 3.4}
                  fill={isTip ? '#34d399' : isWrist ? '#818cf8' : '#38bdf8'}
                  stroke="#030712"
                  strokeWidth="1.6"
                  style={{ transition: 'all 550ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                />
              </g>
            )
          })}
        </svg>

        {/* Bottom bilingual badge overlay */}
        <div className="absolute bottom-3 left-3 right-3 z-20 flex items-center justify-between bg-slate-900/85 backdrop-blur-md border border-slate-700/70 rounded-xl px-3.5 py-2.5">
          <div className="flex items-center space-x-2.5">
            <Sparkles className="w-4 h-4 text-brand-400 flex-shrink-0" />
            <div>
              <div className="text-[10px] uppercase tracking-wider font-mono text-slate-400 leading-none">
                Bilingual Output
              </div>
              <div className="flex items-baseline space-x-2 mt-0.5">
                <span className="text-base font-extrabold text-white">{pose.label}</span>
                <span className="text-sm font-semibold text-brand-300">{pose.mr}</span>
              </div>
            </div>
          </div>

          <span className="text-[10px] font-mono text-slate-400 px-2 py-0.5 rounded-md bg-slate-950/90 border border-slate-800">
            ASL &bull; ISL &bull; BSL
          </span>
        </div>
      </div>

      {/* Interactive Pose Switcher Buttons */}
      <div className="relative z-10 mt-4 grid grid-cols-4 gap-2">
        {POSE_ORDER.map((id) => {
          const item = POSES[id]
          const isActive = activePoseId === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setAutoPlay(false)
                setActivePoseId(id)
              }}
              className={`px-2 py-2 rounded-xl text-xs font-bold transition-all duration-200 border cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-brand-600/30 to-emerald-600/20 text-white border-brand-400/60 shadow-md shadow-brand-500/20'
                  : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-100 hover:border-slate-600'
              }`}
            >
              <div>{item.label}</div>
              <div className={`text-[10px] font-normal mt-0.5 ${isActive ? 'text-brand-300' : 'text-slate-500'}`}>
                {item.mr}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
