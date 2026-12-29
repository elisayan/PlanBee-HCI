import { useState, type ReactNode } from 'react'
import { Photo } from '../components/UI'
import { routes } from '../data'
import { type Route } from '../community'
import { cityFor } from '../trips'
import './community.css'
type Heart = (name: string) => ReactNode
export function RouteGrid({ items, heart }: { items: Route[]; heart: Heart }) {
  return (
    <div className="discoverGrid">
      {items.map((r) => (
        <article key={r.city}>
          <a href={'#community/' + r.city}>
            {r.crop ? (
              <Photo crop={r.crop} />
            ) : (
              <img src="/figma/discoverFrame.jpg" alt="" />
            )}
            <strong>{r.city}</strong>
            <small>
              By {r.author} · {r.stops.length} stops
            </small>
          </a>
          {heart(r.city)}
        </article>
      ))}
    </div>
  )
}
export function Favorites({
  favorites,
  heart,
}: {
  favorites: string[]
  heart: Heart
}) {
  const [places, setPlaces] = useState(!!history.state?.places)
  const saved = routes.filter((r) => favorites.includes(r.city))
  const stops = favorites.filter((t) => !routes.some((r) => r.city === t))
  return (
    <div className="favorites">
      <div className="favoriteTabs">
        {['Itineraries', 'Places'].map((t, i) => (
          <button
            key={t}
            aria-pressed={places === !!i}
            onClick={() => {
              setPlaces(!!i)
              history.replaceState({ ...history.state, places: !!i }, '')
            }}
          >
            {t}
          </button>
        ))}
      </div>
      {places ? (
        <>
          {stops.length === 0 && <p>No favorite places yet.</p>}
          {stops.map((t) => (
            <div className="row" key={t}>
              <a href={'#city/' + cityFor(t)}>
                <span>{t}</span>
                <small>{cityFor(t)}</small>
              </a>
              {heart(t)}
            </div>
          ))}
          <a className="outline" href="#search">
            Explore places →
          </a>
        </>
      ) : (
        <>
          {!saved.length && <p>No favorite itineraries yet.</p>}
          <RouteGrid items={saved} heart={heart} />
          <a className="outline" href="#discover">
            Explore community trips  →
          </a>
        </>
      )}
    </div>
  )
}
