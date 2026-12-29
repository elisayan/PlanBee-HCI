import { WorldMap } from './WorldMap'
import { Dialog } from './Planner'
import { friends, travelers } from '../group'
import { useRef, useState } from 'react'
import { Header, Photo } from '../components/UI'
import { cities } from '../catalog'
import { summary, titleOf, type Plan, type Trip } from '../trips'
import './account.css'

export type User = { name: string; photo: string; interests: string[] }
export const defaultPhoto = '/figma/profileChoice0.png'
const emojis = ['😁', '😍', '😎', '🤠']
const tags = [
  'Food',
  'Culture',
  'Nature',
  'Museums',
  'Cafés',
  'Shopping',
  'Nightlife',
  'Photography',
  'Walking',
  'Cycling',
  'Art',
  'Relaxation',
]
export function Avatar({ photo }: { photo: string }) {
  return emojis.includes(photo) ? (
    <div className="avatar emojiAvatar" role="img" aria-label="Profile photo">
      {photo}
    </div>
  ) : (
    <img className="avatar" alt="Profile photo" src={photo} />
  )
}
export function Settings({
  user,
  save,
}: {
  user: User
  save: (u: User) => void
}) {
  const [draft, set] = useState(user),
    [panel, show] = useState(''),
    [name, rename] = useState(user.name),
    [photo, preview] = useState(user.photo),
    [error, fail] = useState(''),
    [loading, busy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  async function upload(file?: File) {
    if (!file) return
    fail('')
    busy(true)
    try {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 15000000)
        throw Error()
      const img = await createImageBitmap(file)
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 384
      const side = Math.min(img.width, img.height)
      canvas
        .getContext('2d')!
        .drawImage(
          img,
          (img.width - side) / 2,
          (img.height - side) / 2,
          side,
          side,
          0,
          0,
          384,
          384,
        )
      img.close()
      preview(canvas.toDataURL('image/jpeg', 0.88))
    } catch {
      fail('Choose a JPG, PNG or WebP photo under 15 MB.')
    } finally {
      busy(false)
    }
  }
  function close() {
    show('')
    fail('')
    document.querySelector('main')?.scrollTo(0, 0)
  }
  if (panel)
    return (
      <div className="accountPanel">
        <Header
          title={panel === 'name' ? 'Edit name' : 'Profile photo'}
          onBack={close}
        />
        {panel === 'name' ? (
          <form
            className="nameForm"
            onSubmit={(e) => {
              e.preventDefault()
              set({ ...draft, name: name.trim() || draft.name })
              close()
            }}
          >
            <label>
              Display name
              <input
                autoFocus
                autoComplete="nickname"
                value={name}
                maxLength={24}
                onChange={(e) => rename(e.target.value)}
              />
            </label>
            <p>Enter a name or keep your current one.</p>
            <button className="primary">Done</button>
          </form>
        ) : (
          <section className="photoForm">
            <h1>Choose a photo</h1>
            <p>Select a photo to preview it on your profile.</p>
            <Avatar photo={photo} />
            <input
              hidden
              ref={input}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label="Photo file"
              onChange={(e) => {
                upload(e.target.files?.[0])
                e.target.value = ''
              }}
            />
            <button
              disabled={loading}
              className="uploadPhoto"
              onClick={() => input.current?.click()}
            >
              <img src="/profile/upload.svg" alt="" />
              {loading ? 'Loading…' : 'Upload photo'}
            </button>
            {error && <p role="alert">{error}</p>}
            <h2>Or choose an emoji</h2>
            <div className="emojis">
              {emojis.map((t) => (
                <button
                  key={t}
                  disabled={loading}
                  aria-pressed={t === photo}
                  onClick={() => {
                    preview(t)
                    fail('')
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
            {photo !== defaultPhoto && (
              <button
                className="restore"
                onClick={() => {
                  preview(defaultPhoto)
                  fail('')
                }}
              >
                Use default photo
              </button>
            )}
            <button
              className="primary"
              disabled={loading}
              onClick={() => {
                set({ ...draft, photo })
                close()
              }}
            >
              Done
            </button>
          </section>
        )}
      </div>
    )
  return (
    <div className="accountPanel">
      <Header title="Settings" />
      <section className="settingsForm">
        <Avatar photo={draft.photo} />
        <button
          className="changePhoto"
          onClick={() => {
            preview(draft.photo)
            show('photo')
          }}
        >
          Change photo
        </button>
        <strong>Display name</strong>
        <button
          className="nameField"
          aria-label="Edit display name"
          onClick={() => {
            rename(draft.name)
            show('name')
          }}
        >
          {draft.name}
          <img src="/profile/edit.svg" alt="" />
        </button>
        <strong>User ID</strong>
        <div className="idField">
          PB-12345<small>Read only</small>
        </div>
        <h2>Travel interests</h2>
        <p>Select all that apply.</p>
        <div className="accountTags">
          {tags.map((t) => (
            <button
              key={t}
              aria-pressed={draft.interests.includes(t)}
              onClick={() =>
                set({
                  ...draft,
                  interests: draft.interests.includes(t)
                    ? draft.interests.filter((x) => x !== t)
                    : [...draft.interests, t],
                })
              }
            >
              {t}
            </button>
          ))}
        </div>
        <button className="primary" onClick={() => save(draft)}>
          Save changes
        </button>
      </section>
    </div>
  )
}

const crops = [
  [229.35, -26.46, -54.99, 152.92],
  [169.44, -10.38, -12.14, 112.97],
  [263.71, -60.24, -63.67, 174.82],
  [403.58, -83.66, -103.9, 293.81],
]
export function Friends({
  removed,
  update,
}: {
  removed: string[]
  update: (list: string[]) => void
}) {
  const [last, undo] = useState('')
  return (
    <>
      <Header title="Friends" />
      <section className="buddyList">
        <h1>Travel buddies</h1>
        <p>People you’ve invited to a trip appear here.</p>
        {Object.keys(friends).map((name, i) => {
          const [h, x, y, w] = crops[i]
          return (
            !removed.includes(name) && (
              <div className="buddy" key={name}>
                <span className="crop">
                  <img
                    alt=""
                    src={'/profile/' + name.toLowerCase() + '.png'}
                    style={{
                      height: h + '%',
                      left: x + '%',
                      top: y + '%',
                      width: w + '%',
                    }}
                  />
                </span>
                <div>
                  {name}
                  <small>{friends[name].tags}</small>
                </div>
                <button
                  aria-label={'Remove ' + name}
                  onClick={() => {
                    update([...removed, name])
                    undo(name)
                  }}
                >
                  <img src="/profile/remove.svg" alt="" />
                </button>
              </div>
            )
          )
        })}
        {last && (
          <div className="tripNotice" role="status">
            {last} removed
            <button
              onClick={() => {
                update(removed.filter((t) => t !== last))
                undo('')
              }}
            >
              Undo
            </button>
          </div>
        )}
        <small>Invite someone from a group trip to add them here.</small>
      </section>
    </>
  )
}
export function displayDate(date: string) {
  return new Date(date + 'T12:00:00Z')
    .toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    })
    .replace(' Sept ', ' Sep ')
}
const locations: Record<string, [number, number, string]> = {
  London: [167.3, 45, 'GB'],
  Naples: [180.7, 57, 'IT'],
  Venice: [178.9, 51.8, 'IT'],
  Rome: [179, 55, 'IT'],
  Milan: [176, 52, 'IT'],
  Florence: [178, 53, 'IT'],
  Bologna: [178, 52, 'IT'],
  Capri: [181, 57, 'IT'],
  Palermo: [180, 59, 'IT'],
  Paris: [170, 48, 'FR'],
  Barcelona: [170, 55, 'ES'],
  Lisbon: [159, 58, 'PT'],
  Amsterdam: [172, 44, 'NL'],
  Berlin: [180, 44, 'DE'],
  Prague: [181, 46, 'CZ'],
  Vienna: [183, 48, 'AT'],
}
type Kind = 'trip' | 'plan' | 'legacy'
export function TripHistory({
  trips,
  plans,
  drafts,
  resume,
  openSaved,
  remove,
}: {
  trips: Trip[]
  plans: Plan[]
  drafts: string[]
  openSaved: (id: string) => void
  resume: (p: Plan) => void
  remove: (id: string, kind: Kind) => void
}) {
  const [pending, confirm] = useState<{
    id: string
    kind: Kind
    title: string
  } | null>(null)
  const today = new Date().toLocaleDateString('sv-SE')
  const towns = new Map<
    string,
    { trip: Trip; visited: boolean; upcoming: boolean }
  >()
  for (const trip of trips) {
    if (!locations[trip.city]) continue
    const town = towns.get(trip.city) ?? {
      trip,
      visited: false,
      upcoming: false,
    }
    if (trip.start) {
      if (trip.start <= today) town.visited = true
      else town.upcoming = true
      // Saved trips are newest first. A date affects the marker, not its link.
    }
    towns.set(trip.city, town)
  }
  const markers = Array.from(towns.values(), ({ trip, visited, upcoming }) => {
    const [x, y] = locations[trip.city]
    const status = visited
      ? upcoming
        ? 'Visited and upcoming'
        : 'Visited'
      : upcoming
        ? 'Upcoming'
        : 'No date'
    return { trip, status, x, y }
  })
  const count = trips.length + plans.length + drafts.length
  function trash(id: string, kind: Kind, title: string) {
    return (
      <button
        className="deleteTrip"
        aria-label={'Delete ' + title}
        onClick={() => confirm({ id, kind, title })}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />
        </svg>
      </button>
    )
  }
  return (
    <>
      <Header title="Trip history" onBack={() => location.replace('#home')} />
      <section className="historyPage">
        <div className="world">
          <WorldMap markers={markers} />
          {markers.length > 0 && (
            <div className="mapLegend">
              {['Visited', 'Upcoming', 'No date'].map((label) => (
                <span key={label} data-status={label}>
                  {label}
                </span>
              ))}
            </div>
          )}
          <div className="towns">
            {markers.map(({ trip: t, status }) => (
              <a
                key={t.id}
                data-status={status}
                aria-label={t.city + ' · ' + status}
                onClick={() => openSaved(t.id)}
                href={'#itinerary/' + t.id + '/0/history'}
              >
                {t.city}
              </a>
            ))}
          </div>
        </div>
        <h2>
          My trips
          <small>
            {count} {count === 1 ? 'trip' : 'trips'}
          </small>
        </h2>
        {!count && (
          <>
            <p>Your trips will appear here.</p>
            <a className="primary" href="#start">
              Start a trip
            </a>
          </>
        )}
        {[...plans, ...trips].map((t) => {
          const ready = 'schedule' in t
          const title = ready ? titleOf(t) : t.title || summary(t)
          const body = (
            <>
              <Photo crop={cities[t.city].square} />
              <div>
                <strong>{title}</strong>
                <small>
                  {ready ? summary(t) : 'Draft · Continue planning'}
                </small>
                {ready && (
                  <small>
                    {travelers(t)
                      .map((p) => p.name)
                      .join(' & ')}
                  </small>
                )}
                {t.start && <time>{displayDate(t.start)}</time>}
              </div>
            </>
          )
          return (
            <div className="historyItem" key={(ready ? 'trip' : 'plan') + t.id}>
              {ready ? (
                <a
                  className="historyCard"
                  onClick={() => openSaved(t.id)}
                  href={'#itinerary/' + t.id + '/0/history'}
                >
                  {body}
                </a>
              ) : (
                <button className="historyCard" onClick={() => resume(t)}>
                  {body}
                </button>
              )}
              {trash(t.id, ready ? 'trip' : 'plan', title)}
            </div>
          )
        })}
        {drafts.map((t) => (
          <div className="historyItem" key={t}>
            <div className="historyCard">{t}</div>
            {trash(t, 'legacy', t)}
          </div>
        ))}
        {pending && (
          <Dialog title="Delete trip" close={() => confirm(null)}>
            <h2>Delete trip?</h2>
            <p>
              “{pending.title}” will be removed from this device. This can’t be
              undone.
            </p>
            <button
              className="primary danger"
              onClick={() => {
                remove(pending.id, pending.kind)
                confirm(null)
              }}
            >
              Delete trip
            </button>
            <button className="outline" onClick={() => confirm(null)}>
              Cancel
            </button>
          </Dialog>
        )}
      </section>
    </>
  )
}
