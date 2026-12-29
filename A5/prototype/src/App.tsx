import { markEntry } from './navigation'
import { useState, useEffect, useRef, useLayoutEffect } from 'react'
import {
  Friends,
  Settings,
  TripHistory,
  defaultPhoto,
  type User,
} from './pages/Account'
import Home from './pages/Home'
import { HasBottomNavigation, Header, Navigation } from './components/UI'
import { routes, places } from './data'
import { Start, Profile } from './pages/Sections'

import { Changes } from './pages/Changes'
import { Planner } from './pages/Planner'
import { Itinerary } from './pages/Itinerary'
import { fresh, generate, copyRoute, type Plan, type Trip } from './trips'
import './planner.css'
import {
  Search,
  CityPlaces,
  ExploreInterests,
  ByInterest,
} from './pages/Explore'
import { results } from './catalog'
import { ExploreMap } from './pages/TripTools'
import { Favorites, RouteGrid } from './pages/Community'

import { studySession, useStored } from './useStored'
const headings: Record<string, string> = {
  search: 'Search destinations',
  trips: 'Trip history',
  friends: 'Friends',
  favorites: 'Favorites',
  alternatives: 'Find alternatives',
  interests: 'Explore interests',
  settings: 'Settings',
  discover: 'Discover',
}
const example: Trip = {
  ...generate({
    ...fresh(),
    id: 'example',
    members: ['Maya'],
    city: 'Rome',
    title: 'Rome with friends',
    party: 'Group',
    code: '12345',
  }),
  schedule: [['Colosseum', 'Roman Forum', 'Monti food walk']],
  beePicks: ['Colosseum', 'Roman Forum', 'Monti food walk'],
  start: '2026-01-08',
  saved: true,
}
export default function App() {
  const [hash, setHash] = useState(location.hash)
  const [favorites, saveFavorites] = useStored<string[]>('favorites', [
    'Paris',
    'Florence',
  ])
  const [name] = useStored('name', 'Alex')
  const [user, setUser] = useStored<User>('profile', {
    name,
    photo: defaultPhoto,
    interests: ['Food', 'Culture', 'Nature'],
  })
  const [removed, setRemoved] = useStored<string[]>('removedFriends', [])
  const [drafts, setDrafts] = useStored<string[]>('drafts', [])
  const [plan, update] = useStored<Plan>('planning', fresh())
  const [plans, setPlans] = useStored<Plan[]>('plans', [])
  const [stored, setTrips] = useStored<Trip[]>('journeys', [])
  const [hideExample, hide] = useStored('hideExample', studySession)
  // Working copies survive a reload in this tab. Only Save updates history.
  const [working, setWorking] = useStored<Trip[]>('workingTrips', [], true)
  const uniqueTrips = stored.filter(
    (t, i) => stored.findIndex((other) => other.id === t.id) === i,
  )
  const historyTrips =
    studySession || hideExample || stored.some((t) => t.id === example.id)
      ? uniqueTrips
      : [...uniqueTrips, example]
  const trips = [
    ...working,
    ...historyTrips.filter((t) => !working.some((w) => w.id === t.id)),
  ]
  function clearWorking(id: string) {
    setWorking((old) => old.filter((t) => t.id !== id))
  }
  function write(t: Trip) {
    setWorking((old) => [t, ...old.filter((x) => x.id !== t.id)])
  }
  function commit(t: Trip) {
    setPlans((old) => old.filter((p) => p.id !== t.id))
    setTrips((old) => [
      { ...t, saved: true },
      ...old.filter((x) => x.id !== t.id),
    ])
    clearWorking(t.id)
  }
  function begin(city: string, stops: string[], removed: string[] = []) {
    if (plan.city && plan.city !== city)
      setPlans((old) => [plan, ...old.filter((p) => p.id !== plan.id)])
    const base = plan.city === city ? plan : fresh()
    const excluded = [
      ...new Set([...(base.excluded ?? []), ...base.stops, ...removed]),
    ].filter((n) => !stops.includes(n))
    update({ ...base, city, stops, excluded })
    location.hash = 'plan'
  }
  function save() {
    const draft = historyTrips.some((t) => t.id === plan.id)
      ? { ...plan, id: crypto.randomUUID() }
      : plan
    history.replaceState({ ...history.state, returnPlan: draft }, '')
    setPlans((old) => [draft, ...old.filter((t) => t.id !== draft.id)])
    update(fresh())
    location.hash = 'trips'
  }
  function finish(p: Plan) {
    history.replaceState({ ...history.state, returnPlan: p }, '')
    write(
      generate(
        p,
        trips.find((t) => t.id === p.organizerId),
      ),
    )
    setPlans((old) => old.filter((t) => t.id !== p.id))
    update(fresh())
    location.hash = 'itinerary/' + p.id
  }
  const [abroad, setAbroad] = useState(false)
  const [query, setQuery] = useState('')
  const main = useRef<HTMLElement>(null)
  const positions = useRef(new Map<string, number>())
  useLayoutEffect(() => {
    const el = main.current!
    const key = history.state?.entry ?? 'initial'
    el.scrollTop = positions.current.get(key) ?? 0
    el.focus({ preventScroll: true })
  }, [hash])
  useEffect(() => {
    markEntry(true)
    let currentEntry = history.state.entry ?? 'initial'
    function navigate() {
      positions.current.set(currentEntry, main.current?.scrollTop ?? 0)
      markEntry()
      currentEntry = history.state.entry ?? 'initial'
      const { returnPlan, ...state } = history.state
      if (returnPlan) {
        update(returnPlan)
        history.replaceState(state, '')
      }
      setHash(location.hash)
      if (location.hash === '#home' || !location.hash) {
        setQuery('')
        setAbroad(false)
      }
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  const [page, raw = '', dayParam = '0', indexParam = '0'] = hash
    .slice(1)
    .split('/')
  let arg = ''
  try {
    arg = decodeURIComponent(raw)
  } catch {
    /* fall back to the home screen */
  }
  function heart(item: string) {
    const liked = favorites.includes(item)
    return (
      <button
        className="heart"
        aria-label={'Favorite ' + item}
        aria-pressed={liked}
        onClick={() =>
          saveFavorites((old) =>
            old.includes(item) ? old.filter((x) => x !== item) : [...old, item],
          )
        }
      >
        {liked ? '♥' : '♡'}
      </button>
    )
  }
  function content() {
    switch (page) {
      case 'home':
      case '':
        return <Home />
      case 'map':
        return (
          <ExploreMap
            trips={trips}
            plan={plan}
            write={write}
            heart={heart}
            begin={begin}
          />
        )
      case 'profile':
        return <Profile user={user} />
      case 'start':
        return <Start create={() => update(fresh())} />
      case 'bee':
      case 'alternatives':
      case 'vote': {
        const selected =
          trips.find((t) => t.id === arg) ??
          trips.find((t) => t.schedule.some((d) => d.length))
        if (!selected)
          return (
            <>
              <Header
                title={page === 'bee' ? 'Bee Assistant' : 'Find alternatives'}
              />
              <section>
                <h2>No trips yet</h2>
                <p>Create a trip to get suggestions for your schedule.</p>
                <a className="primary" href="#start">
                  Start a trip
                </a>
              </section>
            </>
          )
        return (
          <Changes
            trip={selected}
            journeys={trips}
            write={write}
            initialDay={Number(dayParam)}
            initialIndex={Number(indexParam)}
            screen={page}
          />
        )
      }
      case 'join':
      case 'plan':
      case 'invite':
      case 'travelers':
      case 'preferences':
      case 'group':
        return (
          <Planner
            p={plan}
            update={update}
            step={!plan.city && page !== 'join' ? 'plan' : page}
            save={save}
            finish={finish}
            existing={[...historyTrips, ...trips, plan, ...plans]}
            removed={removed}
          />
        )
      case 'itinerary': {
        const t = trips.find((x) => x.id === arg)
        return t ? (
          <Itinerary
            removed={removed}
            favorites={favorites}
            commit={commit}
            fromHistory={indexParam === 'history'}
            trip={t}
            write={write}
            startDay={Number(dayParam)}
          />
        ) : (
          <Home />
        )
      }
      case 'community': {
        const route = routes.find((r) => r.city === arg)
        if (!route) return <Home />
        return (
          <Itinerary
            trip={{ ...copyRoute(route), title: route.city }}
            write={() => {}}
            preview={{
              author: route.author,
              heart: heart(route.city),
              copy: () => {
                const trip = copyRoute(route)
                write(trip)
                location.hash = 'itinerary/' + trip.id
              },
            }}
          />
        )
      }
      case 'city':
        return Object.hasOwn(places, arg) ? (
          <CityPlaces
            draftId={plan.id}
            city={arg}
            selected={plan.city === arg ? plan.stops : []}
            heart={heart}
            plan={begin}
          />
        ) : (
          <Home />
        )
      case 'interest': {
        const tag = arg === 'Photo Spots' ? 'Photo spots' : arg
        return Object.hasOwn(results, tag) ? (
          <ByInterest
            draftId={plan.id}
            city={plan.city}
            selected={plan.stops}
            tag={tag}
            heart={heart}
            plan={begin}
          />
        ) : (
          <Home />
        )
      }
      case 'interests':
        return <ExploreInterests />
      case 'search':
        return (
          <Search
            query={query}
            setQuery={setQuery}
            abroad={abroad}
            setAbroad={setAbroad}
          />
        )
    }
    let body
    switch (page) {
      case 'discover':
        body = (
          <>
            <h1>Trips by travelers</h1>
            <p>Find a route you like and make it yours.</p>
            <RouteGrid items={routes} heart={heart} />
          </>
        )
        break
      case 'friends':
        return <Friends removed={removed} update={setRemoved} />
      case 'settings':
        return (
          <Settings
            user={user}
            save={(next) => {
              setUser(next)
              location.replace('#profile')
            }}
          />
        )
      case 'trips':
        return (
          <TripHistory
            openSaved={clearWorking}
            trips={historyTrips}
            plans={plans.filter(
              (p, i) =>
                !historyTrips.some((t) => t.id === p.id) &&
                plans.findIndex((other) => other.id === p.id) === i,
            )}
            drafts={drafts}
            remove={(id, kind) => {
              if (kind === 'trip') {
                clearWorking(id)
                setPlans((old) => old.filter((p) => p.id !== id))
                if (plan.id === id) update(fresh())
                if (id === example.id) hide(true)
                setTrips((old) => old.filter((t) => t.id !== id))
              } else if (kind === 'plan') {
                setPlans((old) => old.filter((t) => t.id !== id))
                if (plan.id === id) update(fresh())
              } else setDrafts((old) => old.filter((t) => t !== id))
            }}
            resume={(t) => {
              if (plan.city && plan.id !== t.id)
                setPlans((old) => [
                  plan,
                  ...old.filter((p) => p.id !== plan.id),
                ])
              update(t)
              location.hash = 'plan'
            }}
          />
        )
      case 'favorites':
        body = <Favorites favorites={favorites} heart={heart} />
        break
      default:
        return <Home />
    }
    return (
      <>
        <Header title={headings[page] ?? arg} />
        <section>{body}</section>
      </>
    )
  }
  const hasBottomNavigation = ![
    'start',
    'plan',
    'join',
    'travelers',
    'invite',
    'preferences',
    'group',
    'itinerary',
    'community',
    'favorites',
    'trips',
    'friends',
    'settings',
    'map',
    'city',
    'interest',
    'interests',
    'alternatives',
    'vote',
  ].includes(page)
  return (
    <div className="app">
      <main tabIndex={-1} ref={main} key={hash}>
        <HasBottomNavigation.Provider value={hasBottomNavigation}>
          {content()}
        </HasBottomNavigation.Provider>
      </main>
      {hasBottomNavigation && (
        <Navigation page={page === 'search' ? 'home' : page || 'home'} />
      )}
    </div>
  )
}
