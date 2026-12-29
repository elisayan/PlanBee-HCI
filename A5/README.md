# PlanBee | Assignment 5

PlanBee is an English-language mobile web prototype. Use it to plan a city trip with friends and change plans on the go. It builds on the [A4 prototype](../A4/README.md) and [three A2 tasks](../A2/HCI-Assignment-2.pdf) (page 4).

## Run locally

We used Node.js 22.16 and npm 10.9. From the repository root, run

```sh
cd A5/prototype
npm ci
npm run dev -- --host 127.0.0.1 --port 5173
```

Open [PlanBee](http://127.0.0.1:5173/) in Chrome on the same computer. To compare it with Figma, use portrait mode at 375 × 812 CSS pixels. On a phone, use an HTTPS site so `randomUUID` and clipboard access work.

Install Google Chrome for Playwright. Run these checks from `A5/prototype`.

```sh
npm run build
npm test -- --workers=3
```

## Reviewer tasks

Keep this guide separate from the participant tasks in the [test protocol](usability-test/Test-Protocol.pdf).

### Task 1 | Check a ticket and route

Tap **+** and create a one-day solo trip to Rome. Skip interests and places. Check the Colosseum ticket time and price. Return to the schedule, open **Directions** to the Roman Forum, start the route, follow the steps and return to the schedule.

### Task 6 | Change plans in the rain

Start a new solo trip to Rome. For the Colosseum, select **Find alternatives → Weather**. Discuss an indoor option with Bee, apply it and check the new visit. Save and reopen the trip from **Trips**. Groups of two or more vote before a change takes effect.

### Task 7 | Plan a group trip

1. Tap **+** and plan five days in Rome. Skip interests and places.
2. Choose **Group trip**, continue, then tap **Invite PlanBee friends → Maya → Invite (1) → Done**.
3. Select **Up to €40**, **All day** and **Culture**. Maya prefers food, is free in the afternoon and can spend €40 a day.
4. Generate the trip. Check daily costs and who joins each visit. Both travelers can join the Monti food walk on Day 2 at 13:00. Save and reopen the trip.

To join, select **Join a trip**. Enter `12345` or a group code created in the same browser.

## How it works

React reuses screens for generated and copied trips. TypeScript defines trips, votes and preferences. Vite runs and builds the app. CSS adapts Figma layouts to phones. Playwright tests actions and saved data in Chrome.

**Storage.** The browser saves trips, drafts, selections, votes, favorites and profile edits locally for each site. Use a separate browser profile per participant. Avoid real personal data and participant photos.

**Demo data.** The app includes 16 cities, six community trips, sample friends and one Rome trip you can delete. Bee uses local rules and preset options. Groups start with the organizer. Invited friends accept instantly. Codes and votes are simulated, with no server or syncing across devices.

**Maps and tickets.** Open the Home map, choose a city and tap a numbered stop to save it, start a trip or add it to an existing day. Nearby suggestions use the last stop or first city landmark as a rough starting point. Bee compares sample travel times for the selected day. Maps are static and sometimes simplified. There is no live GPS, ticket purchase or real booking. Passes and barcodes are samples.

## Planning and budgets

Bee keeps your chosen places and fills gaps with different stops, usually up to three visits per full day or two per shorter day. It skips removed picks. Options depend on the city and budget.

Bee checks start times and estimated entry fees per traveler. It does not check opening hours, full visit lengths or live travel conditions.

- **€40–80** caps spending at €80. **€80+** has no cap.
- London prices use €1.20 per pound, rounded up per visit.
- Totals exclude transport, accommodation and stops without prices.

## Edit a trip

Tap the duration below the trip name.

- **Add days.** Bee uses unused places and leaves earlier days unchanged. **Daily plan** shows only new days. Uncheck visits to leave gaps or a whole day free. Bee will not replace them or move other visits.
- **Remove days.** Bee keeps your picks, manually added visits, booked stops and older stops of unknown origin. It ranks other suggestions by interest, availability and daily budget.
- **Review.** Select visits in **Bee picks**. Expand each day in **Daily plan** to check stops, busy days and possible overspending. **Reset** restores Bee’s plan. Restored suggestions become personal picks. Removed suggestions stay out of future extensions. Only **Apply changes** updates the trip.

Invite more friends from **Group members** after planning. **Trip history** lists saved trips and drafts together and asks before deleting them.

## Usability test

[Italian questionnaire](usability-test/PlanBee-Test-di-usabilita.pdf)

Record verbal consent and photo permission separately. A5 asks for completed consent forms. Before testing, ask the instructor if you can record verbal consent on the observation sheet instead. Use only approved photos in the report.
