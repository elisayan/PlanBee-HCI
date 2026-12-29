import { Avatar, type User } from './Account'
import { Header, Icon } from '../components/UI'

export function Start({ create }: { create: () => void }) {
  return (
    <>
      <Header title="PlanBee" />
      <section className="startPage">
        <Icon name="startPlanBee" />
        <h1>Let’s plan a trip</h1>
        <p>Start a new itinerary or join your friends with a trip code.</p>
        <a href="#plan" onClick={create}>
          Create a new trip<small>Choose your destination and dates.</small>
        </a>
        <a href="#join">
          Join a trip<small>Enter a code from a friend.</small>
        </a>
      </section>
    </>
  )
}
const profileLinks = [
  ['trips', 'Trip history', 'Your trips and drafts'],
  ['friends', 'Friends', 'Travel buddies'],
  ['favorites', 'Favorites', 'Trips & places'],
  ['settings', 'Settings', 'Edit your profile'],
]
export function Profile({ user }: { user: User }) {
  return (
    <>
      <header>Profile</header>
      <section className="profilePage">
        <Avatar photo={user.photo} />
        <h1>{user.name}</h1>
        <p>User ID · PB-12345</p>
        <div className="myTags">
          {user.interests.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
        <div className="profileLinks">
          {profileLinks.map(([id, label, description], i) => (
            <a key={id} href={'#' + id}>
              <Icon name={'profileFrame' + (i || '')} />
              {label}
              <small>{description}</small>
            </a>
          ))}
        </div>
      </section>
    </>
  )
}
