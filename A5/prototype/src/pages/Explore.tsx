import { useStored } from '../useStored'
import { type ReactNode } from 'react'
import { Header, Icon, Photo } from '../components/UI'
import { Dialog } from './Planner'
import { places } from '../data'
import { cities, results, groups, notes } from '../catalog'
import './explore.css'
type Props = {
  draftId: string
  heart: (name: string) => ReactNode
  plan: (city: string, stops: string[], removed?: string[]) => void
  selected: string[]
  city: string
}
function CityPhoto({
  city,
  square = false,
}: {
  city: string
  square?: boolean
}) {
  const crop = square ? cities[city].square : cities[city].wide
  return crop ? (
    <Photo crop={crop} />
  ) : (
    <img
      alt=""
      src={
        city === 'Paris' ? '/figma/discoverFrame.jpg' : '/figma/barcelona.jpg'
      }
    />
  )
}
export function Search({
  query,
  setQuery,
  abroad,
  setAbroad,
}: {
  query: string
  setQuery: (q: string) => void
  abroad: boolean
  setAbroad: (b: boolean) => void
}) {
  const q = query.trim().toLowerCase()
  const matches = Object.keys(cities).filter((c) =>
    q ? c.toLowerCase().startsWith(q) : cities[c].abroad === abroad,
  )
  return (
    <>
      <Header title="Explore cities" />
      <section className="explore">
        <label className="citySearch">
          <Icon name="imgSearch" />
          <input
            type="search"
            aria-label="Search destinations"
            placeholder="Search destinations"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <div className="regions">
          <h2>{q ? 'Results' : 'Most searched'}</h2>
          {['Italy', 'Abroad'].map((t, i) => (
            <button
              key={t}
              aria-pressed={!q && abroad === !!i}
              onClick={() => {
                setAbroad(!!i)
                setQuery('')
              }}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="cities">
          {matches.map((city) => (
            <a key={city} href={'#city/' + city}>
              <CityPhoto city={city} />
              {city}
            </a>
          ))}
        </div>
        {!matches.length && (
          <p role="status">No destinations found. Try another city.</p>
        )}
      </section>
    </>
  )
}
export function ExploreInterests() {
  return (
    <>
      <Header title="Explore interests" />
      <section className="allInterests">
        <a className="locals" href="#interest/Local%20picks">
          <Photo crop={cities.Venice.wide!} />
          <div>
            Local picks<small>Neighborhood tips for your trip</small>
          </div>
          ›
        </a>
        {Object.entries(groups).map(([title, tags]) => (
          <div key={title}>
            <h2>{title}</h2>
            <div className="tags">
              {tags.map((t) => (
                <a key={t} href={'#interest/' + encodeURIComponent(t)}>
                  {t}
                </a>
              ))}
            </div>
          </div>
        ))}
      </section>
    </>
  )
}
function Review({
  storageKey,
  city,
  items,
  close,
  plan,
  choices = items,
}: {
  city: string
  storageKey: string
  items: string[]
  choices?: string[]
  close: () => void
  plan: Props['plan']
}) {
  const [pending, setKept] = useStored<string[] | null>(
    storageKey + ':review',
    null,
  )
  const kept = pending ?? items
  return (
    <Dialog
      title="Your stops"
      close={() => {
        setKept(null)
        close()
      }}
    >
      <div className="reviewStops">
        <h2>Your stops</h2>
        <h3>{city}</h3>
        <p>Choose your must-sees. Bee will fill the rest of your trip.</p>
        {choices.map((t) => (
          <button
            key={t}
            aria-pressed={kept.includes(t)}
            onClick={() =>
              setKept(
                kept.includes(t) ? kept.filter((x) => x !== t) : [...kept, t],
              )
            }
          >
            {t}
            <span>{kept.includes(t) ? '✓' : '+'}</span>
          </button>
        ))}
        <button
          className="primary"
          disabled={!kept.length}
          onClick={() => {
            setKept(null)
            plan(
              city,
              choices.filter((t) => kept.includes(t)),
              items.filter((t) => !kept.includes(t)),
            )
          }}
        >
          Done
        </button>
      </div>
    </Dialog>
  )
}
export function CityPlaces({ draftId, city, selected, heart, plan }: Props) {
  const key = 'places:' + draftId + ':' + city
  const [pending, select] = useStored<string[] | null>(key, null)
  const chosen = pending ?? selected
  const [review, open] = useStored(key + ':open', false)
  return (
    <div className="placesPage">
      <Header title="Add stops to your trip" />
      <section>
        <div className="cityIntro">
          <div>
            <h1>{city}</h1>Most visited
          </div>
          <CityPhoto city={city} square />
        </div>
        <small className="placeCount">{places[city].length} PLACES</small>
        {places[city].map((t, i) => {
          const picked = chosen.includes(t)
          return (
            <div className="placeRow" key={t}>
              <span>{String(i + 1).padStart(2, '0')}</span>
              <div>
                {t}
                <small>{notes[i]}</small>
              </div>
              <button
                className="chooseStop"
                aria-label={'Select ' + t}
                aria-pressed={picked}
                onClick={() =>
                  select(
                    picked ? chosen.filter((x) => x !== t) : [...chosen, t],
                  )
                }
              >
                {picked ? '✓' : '+'}
              </button>
              {heart(t)}
            </div>
          )
        })}
      </section>
      <footer className="nextBar">
        <button
          className="primary"
          disabled={!chosen.length}
          onClick={() => open(true)}
        >
          Add to itinerary ({chosen.length})
        </button>
      </footer>
      {review && (
        <Review
          storageKey={key}
          city={city}
          items={chosen}
          plan={(town, items, removed) => {
            select(null)
            open(false)
            plan(town, items, removed)
          }}
          close={() => open(false)}
        />
      )}
    </div>
  )
}
export function ByInterest({
  draftId,
  tag,
  heart,
  city,
  selected,
  plan,
}: Props & { tag: string }) {
  const key = 'interest:' + draftId + ':' + tag
  const [pick, setPick] = useStored<{ city: string; name: string } | null>(
    key,
    null,
  )
  return (
    <>
      <Header title="Places by interest" />
      <section className="byInterest">
        <h1>{tag}</h1>
        <p>Tap + to review stops in the same city.</p>
        {results[tag].map(([town, name, label]) => (
          <div className="placeRow" key={town + name}>
            <a href={'#city/' + town}>
              <CityPhoto city={town} square />
              <div>
                {name}
                <small>{town}</small>
                <small>{label}</small>
              </div>
            </a>
            <button
              className="chooseStop"
              aria-label={'Select ' + name}
              onClick={() => setPick({ city: town, name })}
            >
              +
            </button>
            {heart(name)}
          </div>
        ))}
      </section>
      {pick && (
        <Review
          storageKey={key}
          city={pick.city}
          choices={[
            ...new Set([
              pick.name,
              ...(pick.city === city ? selected : []),
              ...results[tag]
                .filter(([town]) => town === pick.city)
                .map(([, name]) => name),
            ]),
          ]}
          items={[
            ...new Set([...(pick.city === city ? selected : []), pick.name]),
          ]}
          close={() => setPick(null)}
          plan={(town, items, removed) => {
            setPick(null)
            plan(town, items, removed)
          }}
        />
      )}
    </>
  )
}
