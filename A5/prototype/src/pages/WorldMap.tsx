import { useRef, useState, type PointerEvent } from 'react'

type Point = { x: number; y: number }
type Marker = Point & { trip: { id: string; city: string }; status: string }
const overview = { x: 0, y: 0, zoom: 1 }
const center = { x: 167.5, y: 92 }

function gesture(points: Map<number, Point>) {
  const [a, b] = points.values()
  if (!b) return { ...a, distance: 0 }
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    distance: Math.hypot(a.x - b.x, a.y - b.y),
  }
}

export function WorldMap({ markers }: { markers: Marker[] }) {
  const [view, setView] = useState(overview)
  const pointers = useRef(new Map<number, Point>())
  const { x, y, zoom } = view
  function move(factor: number, from: Point, to: Point) {
    setView((prev) => {
      const scale = Math.min(32, Math.max(1, prev.zoom * factor))
      if (scale === 1) return overview
      const axis = (key: 'x' | 'y', size: number) =>
        Math.min(
          0,
          Math.max(
            size * (1 - scale),
            to[key] - ((from[key] - prev[key]) * scale) / prev.zoom,
          ),
        )
      return { zoom: scale, x: axis('x', 335), y: axis('y', 184) }
    })
  }
  function point(e: PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    return {
      x: ((e.clientX - box.left) * 335) / box.width,
      y: ((e.clientY - box.top) * 184) / box.height,
    }
  }
  function down(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || pointers.current.size >= 2) return
    e.currentTarget.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, point(e))
  }
  function drag(e: PointerEvent<HTMLDivElement>) {
    const active = pointers.current
    if (!active.has(e.pointerId)) return
    const before = gesture(active)
    active.set(e.pointerId, point(e))
    const after = gesture(active)
    move(before.distance ? after.distance / before.distance : 1, before, after)
  }
  function end(e: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(e.pointerId)
  }
  function zoomIn() {
    const focus =
      zoom === 1 && markers.length
        ? {
            x: markers.reduce((sum, m) => sum + m.x, 0) / markers.length,
            y: markers.reduce((sum, m) => sum + m.y, 0) / markers.length,
          }
        : center
    move(2, focus, center)
  }
  const dots = markers.map((m) => {
    const px = x + m.x * zoom,
      py = y + m.y * zoom
    return { ...m, px, py, cx: px, cy: py }
  })
  // Separate pins in screen space, so they settle on their anchors as the map enlarges.
  for (let pass = 0; pass < 24; pass++) {
    dots.forEach((a, i) => {
      for (let j = 0; j < i; j++) {
        const b = dots[j],
          dx = a.cx - b.cx,
          dy = a.cy - b.cy
        const distance = Math.hypot(dx, dy)
        if (distance >= 13) continue
        const shift = (13 - distance) / 2
        const sx = distance ? (shift * dx) / distance : shift,
          sy = distance ? (shift * dy) / distance : 0
        a.cx += sx
        a.cy += sy
        b.cx -= sx
        b.cy -= sy
      }
    })
  }
  return (
    <div className="worldFrame">
      <div
        className="worldCanvas"
        role="group"
        aria-label="World map"
        tabIndex={0}
        style={{
          touchAction: zoom === 1 ? 'pan-y' : 'none',
          cursor: zoom === 1 ? 'default' : 'grab',
        }}
        onPointerDown={down}
        onPointerMove={drag}
        onPointerCancel={end}
        onPointerUp={end}
        onLostPointerCapture={end}
        onKeyDown={(e) => {
          const arrows: Record<string, Point> = {
            ArrowLeft: { x: 40, y: 0 },
            ArrowRight: { x: -40, y: 0 },
            ArrowUp: { x: 0, y: 40 },
            ArrowDown: { x: 0, y: -40 },
          }
          if (e.key === '+' || e.key === '=') zoomIn()
          else if (e.key === '-') move(0.5, center, center)
          else if (e.key === 'Home') setView(overview)
          else if (zoom > 1 && arrows[e.key]) move(1, overview, arrows[e.key])
          else return
          e.preventDefault()
        }}
      >
        <img
          src="/profile/world.svg"
          alt="World map of trip destinations"
          draggable={false}
          style={{
            width: zoom * 100 + '%',
            left: (x / 335) * 100 + '%',
            top: ((y + 6 * zoom) / 184) * 100 + '%',
          }}
        />
        <svg className="mapLeaders" viewBox="0 0 335 184" aria-hidden="true">
          {dots.map(({ trip, px, py, cx, cy }) => (
            <line key={trip.id} x1={px} y1={py} x2={cx} y2={cy} />
          ))}
        </svg>
        {dots.map(({ trip, status, cx, cy }) => (
          <i
            key={trip.id}
            data-status={status}
            title={trip.city + ' · ' + status}
            style={{
              left: (cx / 335) * 100 + '%',
              top: (cy / 184) * 100 + '%',
            }}
          />
        ))}
      </div>
      <div className="worldControls">
        <button aria-label="Zoom in" disabled={zoom >= 32} onClick={zoomIn}>
          +
        </button>
        <button
          aria-label="Zoom out"
          disabled={zoom === 1}
          onClick={() => move(0.5, center, center)}
        >
          −
        </button>
        {zoom > 1 && (
          <button
            aria-label="Show entire world"
            onClick={() => setView(overview)}
          >
            <svg
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9.5" />
              <ellipse cx="12" cy="12" rx="4" ry="9.5" />
              <path d="M3 12h18" />
            </svg>
          </button>
        )}
      </div>
    </div>
  )
}
