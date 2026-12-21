# Something I Made — A 3D Christmas Adventure for Izzy ♡

A complete, mobile-first 3D browser adventure game built with **Three.js**, **JavaScript**, and **Vite**. No account, installation, paid assets, or backend required — saves progress locally via `localStorage`.

## Quick Start

```bash
npm install
npm run dev
```

Open the local URL in your browser (or your phone on the same Wi-Fi).

## Build for a Shareable Web Link

```bash
npm run build
```

This creates a static `dist/` folder with relative paths (`base: './'`). You can deploy it for free in under 2 minutes on:
- **Netlify Drop**: drag and drop the `dist/` folder
- **Vercel**: connect the repo or run `npx vercel`
- **GitHub Pages**: publish the `dist/` folder

## Customizing Your Personal Romantic Question

Open [`src/data/config.js`](./src/data/config.js) and replace the placeholder string:

```js
export const PERSONAL_QUESTION_PLACEHOLDER =
  '[ PLACEHOLDER: Replace this text in src/data/config.js (PERSONAL_QUESTION_PLACEHOLDER) with your personal romantic question for Izzy. ]';
```

You can preview the ending or scratched kitten photograph anytime with:
- `/?preview=ending`
- `/?preview=photo`

## Controls

- **Mobile / Touch**: Left thumb virtual joystick to move (push to outer edge to run), drag right half of screen to rotate camera, bottom-right buttons for Jump, Interact, Star Bolt, Starlight Dash, Star Shield, Celestial Burst, and Star Sense.
- **Desktop**: `WASD` / Arrow keys to move, `Shift` to run, `Space` to jump, drag mouse to orbit camera, `Click` / `1` / `F` Star Bolt, `2` Starlight Dash, `3` Star Shield, `4` Celestial Burst, `5` / `R` Star Sense, `E` Interact, `I` / `Tab` Satchel & Journal, `Esc` / `P` Pause.

## Five Chapters

1. **The Awakening** — Pastel flower meadow, lily pond stepping stones, 3 Star Fragments, petal pad puzzle, hidden moon cave, Meadow Stalker chase escape, Stranger sighting, and the Two Stars red thread shrine.
2. **The Little Village** — Cozy pastel cottages, 5 animal villagers with conflicting clues about Ramens, 3-stage Moon Chapel lantern puzzle, walkthrough cellar, and the scratched-out ginger kitten photograph.
3. **The Whispering Woods** — Eerie indigo forest, fireflies, shifting path barrier, Light Crystal puzzle, hidden memories, Forest Guardian boss fight, and the Traveller disguise.
4. **The Forgotten Kingdom** — Ruined marble arches, ancient gear mechanisms, hidden study room, Stone Sentinels, multi-stage Forgotten King boss fight, and the Guardian disguise.
5. **The Last Star** — Floating celestial archipelago, constellation-weaving puzzle, collapsing starlight pathway, Eclipse Sovereign final battle, Ramens' reveal, gentle snowfall, and the Christmas Ending.

## Project Structure

- `src/core/` — `SaveSystem.js`, `AudioEngine.js`, `InputManager.js`, `ParticleSystem.js`, `Materials.js`, `UIManager.js`
- `src/entities/` — `CharacterModels.js` (Izzy, Ramens + disguises, villagers, enemies, bosses), `Player.js`, `Enemy.js`, `WorldObjects.js`
- `src/chapters/` — `ChapterBase.js`, `Chapter1.js` – `Chapter5.js`
- `src/engine/` — `GameEngine.js`
- `src/data/` — `config.js`, `dialogues.js`
