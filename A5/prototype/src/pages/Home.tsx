import { groups, results, cities } from '../catalog'
import { communityStop } from '../community'
import { interests } from '../data'
import { Icon, Photo } from '../components/UI'

const shortcuts = [
  ['alternatives', 'Find Alternatives', 'imgIconExclamationTriangle'],
  ['trips', 'Trips', 'imgIconWatchHistory'],
  ['friends', 'Friends', 'imgIconPersonTick'],
  ['favorites', 'Favorites', 'imgIconLike'],
]
const more = ['Local picks', ...Object.values(groups).flat()].filter(
  (name) => !interests.some((t) => t.name.toLowerCase() === name.toLowerCase()),
)
const used = new Set(interests.map((t) => t.crop.join()))
const tiles = [
  ...interests,
  ...more.map((name) => {
    const matches = results[name]
    const options = matches
      .flatMap(([city, place]) => {
        const stop = communityStop(city, place)
        return stop ? [stop.crop] : []
      })
      .concat(matches.map(([city]) => cities[city].square))
    const crop = options.find((c) => !used.has(c.join())) ?? options[0]
    used.add(crop.join())
    return { name, crop }
  }),
]
export function InterestGrid() {
  return (
    <div className="interests">
      {tiles.map(({ name, crop }) => (
        <a key={name} href={'#interest/' + encodeURIComponent(name)}>
          <Photo crop={crop} />
          {name}
        </a>
      ))}
    </div>
  )
}
export default function Home() {
  return (
    <div className="homePage">
      <a href="#search" className="search">
        <Icon name="imgSearch" />
        Search destinations
      </a>
      <div className="shortcuts">
        {shortcuts.map(([id, name, icon]) => (
          <a key={id} href={'#' + id}>
            <Icon name={icon} />
            {name}
          </a>
        ))}
      </div>
      <a href="#map" className="homeMap" aria-label="Explore the map">
        <img
          className="map"
          src="/figma/imgBanner.jpg"
          alt="City map with a location pin"
        />
        <span>Explore map　›</span>
      </a>
      <a href="#interests" className="heading">
        What are your interests?
        <Icon name="imgChevron" />
      </a>
      <InterestGrid />
    </div>
  )
}
