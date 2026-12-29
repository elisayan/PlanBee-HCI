import { communityStop } from '../community'

import { maps } from '../maps'
import type { Trip } from '../trips'
import { point as pin } from '../route'
export function DayMap({
  trip,
  day,
  route,
  explore,
}: {
  explore?: { selected: string; pick: (s: string) => void }
  route?: { from: number; to: number; pick?: (index: number) => void }
  trip: Pick<Trip, 'city' | 'schedule'>
  day: number
}) {
  const stops = trip.schedule[day],
    city = trip.city
  const schematic = !!route && stops.some((s) => !pin(city, s))
  const first =
    city === 'Rome' &&
    stops.join('|') === 'Colosseum|Roman Forum|Monti food walk'
  // Offset only the displayed pins. Travel estimates use the original coordinates.
  const positions = stops.map((name) => pin(city, name)?.slice())
  if (city === 'Rome' && !first && !schematic) {
    for (let pass = 0; pass < 12; pass++) {
      positions.forEach((a, i) => {
        if (!a) return
        for (let j = 0; j < i; j++) {
          const b = positions[j]
          if (!b) continue
          const dx = a[0] - b[0],
            dy = a[1] - b[1]
          const distance = Math.hypot(dx, dy)
          if (distance >= 36) continue
          const shift = (36 - distance) / 2
          const sx = distance ? (shift * dx) / distance : shift,
            sy = distance ? (shift * dy) / distance : 0
          a[0] += sx
          a[1] += sy
          b[0] -= sx
          b[1] -= sy
        }
        a[0] = Math.max(17, Math.min(318, a[0]))
        a[1] = Math.max(17, Math.min(157, a[1]))
      })
    }
  }
  const { file, rect } = schematic ? maps.Bologna : (maps[city] ?? maps.Bologna)
  const [height, left, top, width] = rect
  return (
    <div className="routeMap" data-city={city}>
      {first ? (
        <>
          <img className="mapBase" src="/planner/romeRouteMap.png" alt="Rome" />
          <img className="mapLine" src="/planner/romeVisitOrder.svg" alt="" />
        </>
      ) : (
        <img
          className="mapBase"
          alt={city}
          src={'/maps/' + file}
          style={{
            width: width + '%',
            height: height + '%',
            left: left + '%',
            top: top + '%',
          }}
        />
      )}
      {stops.map((s, i) => {
        if (schematic || first || explore) return null
        const line = communityStop(city, s, stops[i + 1])?.line
        if (!stops[i + 1]) return null
        const [x, y] = positions[i] ?? []
        const [u, v] = positions[i + 1] ?? []
        if (x === undefined || u === undefined) return null
        if (!line)
          return (
            <svg
              key={s + '-connection'}
              aria-hidden="true"
              viewBox="0 0 335 174"
              className="connection"
            >
              <line
                x1={x}
                y1={y}
                x2={u}
                y2={v}
                stroke="#273440"
                strokeWidth="1.5"
                strokeDasharray="5 4"
              />
            </svg>
          )
        return (
          <img
            key={line}
            alt=""
            className="routeSegment"
            src={'/community/' + line}
            style={{
              left: (x / 335) * 100 + '%',
              top: (y / 174) * 100 + '%',
              width: (Math.hypot(u - x, v - y) / 335) * 100 + '%',
              height: '1.32%',
              transformOrigin: 'left center',
              transform: 'rotate(' + Math.atan2(v - y, u - x) + 'rad)',
            }}
          />
        )
      })}
      {stops.map((s, i) => {
        const point = schematic
          ? [40 + (i % 3) * 120, 45 + Math.floor(i / 3) * 70]
          : first
            ? [
                [224, 137],
                [111, 87],
                [198, 27],
              ][i]
            : positions[i]
        return (
          point && (
            <button
              key={s}
              aria-label={(route ? 'Stop ' + (i + 1) + ' · ' : 'Show ') + s}
              aria-pressed={explore ? explore.selected === s : undefined}
              disabled={!!route && (!route.pick || i === route.from)}
              data-endpoint={
                route
                  ? i === route.to
                    ? 'to'
                    : i === route.from
                      ? 'from'
                      : 'other'
                  : undefined
              }
              style={{
                left: (point[0] / 335) * 100 + '%',
                top: (point[1] / 174) * 100 + '%',
              }}
              onClick={() =>
                explore
                  ? explore.pick(s)
                  : route
                    ? route.pick?.(i)
                    : document.getElementById('visit-' + i)?.scrollIntoView({
                        block: 'center',
                        behavior: 'smooth',
                      })
              }
            >
              {i + 1}
            </button>
          )
        )
      })}
      {!explore && <span>Day {day + 1}</span>}
      <small>
        {file.endsWith('.svg')
          ? 'Illustrative route'
          : '© OpenStreetMap contributors'}
      </small>
    </div>
  )
}
