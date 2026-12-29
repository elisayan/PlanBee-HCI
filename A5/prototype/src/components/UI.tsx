import { createContext, useContext } from 'react'
import { goBack } from '../navigation'
import type { Crop } from '../data'

export function Icon({ name }: { name: string }) {
  return <img alt="" src={'/figma/' + name + '.svg'} draggable={false} />
}
export function Photo({ crop }: { crop: Crop }) {
  const [width, left, top, height = width] = crop
  return (
    <span className="crop">
      <img
        alt=""
        src="/figma/imgImage.jpg"
        style={{
          width: width + '%',
          height: height + '%',
          left: left + '%',
          top: top + '%',
        }}
      />
    </span>
  )
}
export const HasBottomNavigation = createContext(false)

export function HomeLink() {
  if (useContext(HasBottomNavigation)) return null
  return (
    <a className="homeLink" href="#home" aria-label="Home">
      <Icon name="discoverIconTabHomeOutline" />
    </a>
  )
}

export function Header({
  title,
  onBack = goBack,
}: {
  title: string
  onBack?: () => void
}) {
  return (
    <header>
      <button aria-label="Back" onClick={onBack}>
        ‹
      </button>
      {title}
      <HomeLink />
    </header>
  )
}
const tabs = [
  ['home', 'Home', 'discoverIconTabHomeOutline', 'imgTabBarItem'],
  ['discover', 'Discover', 'imgDiscoverWhite', 'discoverTabBarItem'],
  ['start', 'Start a trip', 'imgAkarIconsCirclePlus', 'imgAkarIconsCirclePlus'],
  [
    'bee',
    'Bee Assistant',
    'imgSelfhstNytSpellingBeeDark',
    'chatSelfhstNytSpellingBeeDark',
  ],
  ['profile', 'Profile', 'imgProfileWhite', 'profileTabBarItem'],
]
export function Navigation({ page }: { page: string }) {
  return (
    <nav aria-label="Main navigation">
      {tabs.map(([id, label, idle, selected]) => {
        const active = page === id
        return (
          <a
            key={id}
            href={'#' + id}
            aria-label={label}
            aria-current={active ? 'page' : undefined}
            className={'tab ' + id}
          >
            {id === 'bee' && active && <Icon name="chatActiveTab36Px" />}
            <Icon
              name={
                active
                  ? selected
                  : id === 'start' && page === 'bee'
                    ? 'chatAkarIconsCirclePlus'
                    : idle
              }
            />
          </a>
        )
      })}
    </nav>
  )
}
