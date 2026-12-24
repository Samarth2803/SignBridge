import React, { useEffect, useRef } from 'react'

const HAND_CONNECTIONS = [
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

const PALM_POLYGON = [0, 1, 5, 9, 13, 17]
const TIPS = new Set([4, 8, 12, 16, 20])

function drawHand(ctx, landmarks, width, height, { isPrimary, isStabilized }) {
  if (!landmarks || landmarks.length < 21) return

  const pts = {}
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity

  landmarks.forEach((lm) => {
    // In mirrored video mode (scaleX(-1)), flip X coordinate to align overlay
    const px = (1.0 - lm.x) * width
    const py = lm.y * height
    pts[lm.index] = { x: px, y: py }
    minX = Math.min(minX, px)
    maxX = Math.max(maxX, px)
    minY = Math.min(minY, py)
    maxY = Math.max(maxY, py)
  })

  if (!isPrimary) {
    // Secondary hand: subtle dimmed slate/indigo outline
    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineWidth = 2
    ctx.strokeStyle = 'rgba(129, 140, 248, 0.45)'
    HAND_CONNECTIONS.forEach(([s, e]) => {
      if (pts[s] && pts[e]) {
        ctx.beginPath()
        ctx.moveTo(pts[s].x, pts[s].y)
        ctx.lineTo(pts[e].x, pts[e].y)
        ctx.stroke()
      }
    })
    landmarks.forEach((lm) => {
      const pt = pts[lm.index]
      if (!pt) return
      ctx.beginPath()
      ctx.arc(pt.x, pt.y, TIPS.has(lm.index) ? 3.5 : 2.3, 0, 2 * Math.PI)
      ctx.fillStyle = 'rgba(165, 180, 252, 0.65)'
      ctx.fill()
    })
    ctx.restore()
    return
  }

  const accent = isStabilized ? '#34d399' : '#22d3ee'
  const glow = isStabilized ? 'rgba(52, 211, 153, 0.45)' : 'rgba(34, 211, 238, 0.4)'

  // 1. Subtle bounding-box corner reticle around the primary hand
  const pad = 18
  const bx1 = Math.max(6, minX - pad)
  const by1 = Math.max(6, minY - pad)
  const bx2 = Math.min(width - 6, maxX + pad)
  const by2 = Math.min(height - 6, maxY + pad)
  const corner = Math.min(18, (bx2 - bx1) * 0.25, (by2 - by1) * 0.25)

  ctx.save()
  ctx.strokeStyle = glow
  ctx.lineWidth = 2
  ctx.lineCap = 'round'
  const corners = [
    [[bx1, by1 + corner], [bx1, by1], [bx1 + corner, by1]],
    [[bx2 - corner, by1], [bx2, by1], [bx2, by1 + corner]],
    [[bx1, by2 - corner], [bx1, by2], [bx1 + corner, by2]],
    [[bx2 - corner, by2], [bx2, by2], [bx2, by2 - corner]],
  ]
  corners.forEach(([p1, p2, p3]) => {
    ctx.beginPath()
    ctx.moveTo(p1[0], p1[1])
    ctx.lineTo(p2[0], p2[1])
    ctx.lineTo(p3[0], p3[1])
    ctx.stroke()
  })
  ctx.restore()

  // 2. Translucent palm polygon fill
  ctx.save()
  ctx.beginPath()
  PALM_POLYGON.forEach((idx, i) => {
    const p = pts[idx]
    if (!p) return
    if (i === 0) ctx.moveTo(p.x, p.y)
    else ctx.lineTo(p.x, p.y)
  })
  ctx.closePath()
  ctx.fillStyle = isStabilized ? 'rgba(16, 185, 129, 0.11)' : 'rgba(6, 182, 212, 0.09)'
  ctx.fill()
  ctx.restore()

  // 3. Draw connection bones with subtle luminous glow
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  ctx.lineWidth = 6
  ctx.strokeStyle = isStabilized ? 'rgba(16, 185, 129, 0.25)' : 'rgba(34, 211, 238, 0.24)'
  HAND_CONNECTIONS.forEach(([start, end]) => {
    if (pts[start] && pts[end]) {
      ctx.beginPath()
      ctx.moveTo(pts[start].x, pts[start].y)
      ctx.lineTo(pts[end].x, pts[end].y)
      ctx.stroke()
    }
  })

  ctx.lineWidth = 2.6
  ctx.strokeStyle = accent
  HAND_CONNECTIONS.forEach(([start, end]) => {
    if (pts[start] && pts[end]) {
      ctx.beginPath()
      ctx.moveTo(pts[start].x, pts[start].y)
      ctx.lineTo(pts[end].x, pts[end].y)
      ctx.stroke()
    }
  })
  ctx.restore()

  // 4. Draw landmark joints & glowing fingertips
  landmarks.forEach((lm) => {
    const pt = pts[lm.index]
    if (!pt) return

    const isTip = TIPS.has(lm.index)
    const isWrist = lm.index === 0

    if (isTip || isWrist) {
      const grad = ctx.createRadialGradient(pt.x, pt.y, 2, pt.x, pt.y, 12)
      grad.addColorStop(0, isWrist ? 'rgba(129, 140, 248, 0.65)' : glow)
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
      ctx.beginPath()
      ctx.arc(pt.x, pt.y, 12, 0, 2 * Math.PI)
      ctx.fillStyle = grad
      ctx.fill()
    }

    ctx.beginPath()
    ctx.arc(pt.x, pt.y, isTip ? 5.5 : isWrist ? 5.5 : 3.6, 0, 2 * Math.PI)
    ctx.fillStyle = isWrist ? '#818cf8' : isTip ? '#34d399' : '#38bdf8'
    ctx.fill()
    ctx.strokeStyle = '#030712'
    ctx.lineWidth = 1.6
    ctx.stroke()
  })
}

export default function LandmarkCanvas({
  landmarks,
  hands = [],
  width = 640,
  height = 480,
  isStabilized = false,
}) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    // Draw secondary hands first so primary stays crisp on top
    if (Array.isArray(hands) && hands.length > 1) {
      hands.slice(1).forEach((hand) => {
        drawHand(ctx, hand.landmarks, canvas.width, canvas.height, {
          isPrimary: false,
          isStabilized: false,
        })
      })
    }

    // Draw primary hand
    const primaryLandmarks =
      landmarks && landmarks.length >= 21 ? landmarks : hands?.[0]?.landmarks || []
    if (primaryLandmarks.length >= 21) {
      drawHand(ctx, primaryLandmarks, canvas.width, canvas.height, {
        isPrimary: true,
        isStabilized,
      })
    }
  }, [landmarks, hands, width, height, isStabilized])

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="absolute top-0 left-0 w-full h-full pointer-events-none z-10"
    />
  )
}
