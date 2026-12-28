# Critterdoku

An ad-free, offline-capable, mobile-first cozy logic puzzle PWA inspired by *Penguindoku* and *Meowdoku*.

## Features
- **Core Rules (1-Star Star Battle / Queens)**: One critter per color patch, row, and column — critters can't touch orthogonally or diagonally.
- **Touch-First Controls**: Tap or drag to mark/erase `×`, quick double-tap to place a critter.
- **Teaching Hint System**: Explains the next logical deduction (direct elimination, naked singles, line–patch locks, neighbor squeezes, patch pairs/triples, and lookahead) instead of spoiling answers.
- **Gamification**: Clean Solve bonuses (+50% Flawless, +25% Pure Logic), consecutive win multiplier (`1×` → `5×`), Daily & Win Streaks, Streak Shields, and 8 simulated Weekly Leagues.
- **8 Unlockable Cozy Themes**: Each theme changes the critter, the 3 lives/treat icons, colors, and flavor text (*Otter Cove, Fox Hollow, Capybara Springs, Frog Pond, Owl Perch, Honey Meadow, Penguin Drift, Cat Nook*).
- **All Modes**: Endless Campaign, Daily Challenge + Calendar Archive + Wordle-style Share Card, Free Play (5×5 to 10×10), and Interactive 4×4 Tutorial.
- **Offline PWA + Sync Codes**: Add to Home Screen on iOS/Android for full-screen offline play, with portable backup/restore Sync Codes.

## Development
```bash
npm install
npm run dev
npm test
npm run build
```
