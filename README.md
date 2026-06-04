# Ethan Tennis Match Tracker (Mobile-First Web App)

A modern, mobile-first web application designed for real-time, courtside tracking of a junior tennis player's matches (specifically for "Ethan"). The app enables capturing high-granularity point data (serve properties, rally lengths, and point-termination details) with minimal screen taps and generates professional-level analytics.

---

## 🚀 Key Features Implemented

### 1. Match Setup Form
- **Opponent Profile Info**: Inputs for Name, Age, Height (cm), UTR Level, and Play Style (Baseliner, Serve & Volley, All-Court, etc.).
- **Flexible Formats**: Supports 1-set or best-of-3-set matches, 4-game sets (Fast4) or 6-game sets (Standard).
- **3rd Set Configurations**: Choose between a standard **Full Set**, a **10-Point Match Tiebreaker**, or a **7-Point Match Tiebreaker**.
- **Coin Toss**: Selection of who serves first before starting the match.

### 2. State-Driven Scoring Engine
- **ITF Rule Compliance**: Calculates scores (sets won, games in active sets, points) on standard tennis deuce/advantage loops and tiebreaker thresholds.
- **ITF ABBA Tiebreaker Rotations**: Automates service rotations during tiebreakers (Player A serves 1 point, Player B serves 2, etc.) and rotates next-set serving rights to the player who received first.
- **100% Deterministic Undo**: The state is derived functionally from the point log list, enabling bug-free "Undo" operations by popping the last point and re-evaluating.

### 3. Courtside Tracking Console
- **Single-Page State Machine**: Updates components in-place to prevent touch latency or page transitions.
- **Serve Selector**: State A controls pre-point events (1st Serve In, 2nd Serve In, Aces, and Double Faults).
- **Rally Selector**: State B tracks rally length categories (`0-4`, `5-8`, or `9+` shots) once the serve is in play.
- **Dynamic Action Board**: Sequential point-termination selector with optimized shortcuts:
  - **Level 1 (Who/How)**: Ethan or Opponent (`Winner`, `Forced Error (FE)`, `Unforced Error (UE)`).
  - **Opponent UE Shortcut**: Clicking **Opponent UE** logs the point immediately (bypassing stroke and miss pattern selections).
  - **Opponent Winner / Ethan FE Shortcut**: Selecting either **Opponent Winner** or **Ethan FE** skips Level 2 (Stroke) and Level 3 (Pattern/Miss Location) completely, going straight to the **Opportunity Given by Ethan** options panel.
  - **Standard Sub-flows**:
    - **Ethan's Winner**: Level 1 (Winner) $\rightarrow$ Level 2 (Stroke) $\rightarrow$ Level 3 (Pattern) $\rightarrow$ Level 4 (Zone: Green/Yellow/Red, Side: Deuce/Ad) $\rightarrow$ Level 5 (Winner Construction) $\rightarrow$ Log point.
    - **Ethan's UE**: Level 1 (UE) $\rightarrow$ Level 2 (Stroke) $\rightarrow$ Level 3 (Miss) $\rightarrow$ Level 4 (UE Reason) $\rightarrow$ Log point.
    - **Opponent FE**: Level 1 (FE) $\rightarrow$ Level 2 (Stroke) $\rightarrow$ Level 3 (Miss) $\rightarrow$ Log point.
  - *Note*: Tapping the final option automatically saves the point, updates the scoreboard, and resets selectors. Simple inputs (e.g. Opponent UE) bypass sub-flows for speed.

### 4. Live Pro-style Scoreboard
- Renders sets won, completed set scores (with the loser's tiebreak score shown in superscript), current set games, and live points (`AD`, `40`, `30`, `15`, `0` or tiebreak numbers).
- Highlights the current server and active set.
- Displays match status dynamically (e.g. "Set 1 - Game 3", "Match Completed", etc.).

### 5. Retirement Support
- **End Match (Retire)**: Handles match termination when a player has to retire.
- **Retirement Confirmation Modal**: Requires selecting who retired to prevent accidental taps.
- **Undo Retirement**: Reverting a retirement via the "Undo" button restores the match to active tracking.
- **Reporting**: Displays the retired set score in parentheses followed by `(Ret.)` (e.g., `6-4, (3-2) (Ret.)`) in the scoreboard and analytics.

### 6. Professional Analytics Dashboard
- **Macro Stats**: 1st Serve %, 1st Serve Win %, and 2nd Serve Win % (using custom SVG Donut Charts).
- **Aggressive Margin**: Evaluates aggressive play using the formula `(Ethan Winners + Opponent Forced Errors) - Ethan Unforced Errors` (with Aces/winners and Double Faults/UEs included).
- **Clutch Factor**: Win % on key points (Deuce, 40-30, 30-40, or Advantage).
- **Break Points**: Detailed stats for Break Points Won vs. Break Points Saved.
- **Rally & Error Breakdown**: Analyzes rally lengths and compares Forehand vs. Backhand unforced errors and Net vs. Out errors.
- **New Advanced Profiles**:
  - **Ethan's Winner Profile**: Displays winner hits from Green/Yellow/Red zones and Deuce/Ad sides, alongside a frequency-ranked list of Winner Construction patterns.
  - **Error Root Causes**: Ranks Ethan's UE reasons and logs how Ethan set up opponent winners or committed forced errors (Opportunities Allowed).

### 7. Data Safety & Export
- **Auto-Save**: Serializes the Match Object to `localStorage` immediately after every point recorded or undone.
- **Resume Dialog**: Checks for incomplete matches on load and prompts the user to resume or discard.
- **JSON Share/Export**: Serializes match data into a JSON file and opens the native mobile share sheet (`navigator.share()`) for email exporting.
- **Fallback Export**: Automatically triggers a local file download and copies JSON text to the clipboard if Web Share is unsupported (e.g. on desktop browsers).

---

## 🛠️ Architecture & File Structure

The project code is located in the following key directories:

```
├── README.md                          # Developer guide and documentation
├── index.html                         # Entry HTML viewport
├── src/
│   ├── main.jsx                       # React DOM mounter
│   ├── App.jsx                        # Screen router, localStorage, and sharing state
│   ├── index.css                      # Design system (glassmorphism, variables, animations)
│   ├── components/
│   │   ├── MatchSetup.jsx             # Setup form and coin toss
│   │   ├── ScoreBoard.jsx             # Live pro-style scoreboard grid
│   │   ├── TrackingConsole.jsx        # Tracking state machine and point termination boards
│   │   └── Analytics.jsx              # Custom SVG/CSS analytics dashboard and export trigger
│   └── utils/
│       └── scoring.js                 # Pure functional tennis score state calculator
```

---

## 📊 JSON Data Schema
The match data is serialized in the browser memory and exported in this structure:

```json
{
  "match_id": "uuid-string",
  "timestamp": "ISO-8601 String",
  "opponent": {
    "name": "Alex Smith",
    "age": 14,
    "height_cm": 165,
    "utr_level": 6.50,
    "play_style": "Counterpuncher"
  },
  "format": {
    "sets": 3,
    "games_per_set": 6,
    "third_set_format": "tiebreak_10"
  },
  "match_score": {
    "ethan_sets": 1,
    "opponent_sets": 0,
    "current_set_score": "3-2"
  },
  "points": [
    {
      "point_id": "uuid-string",
      "set_num": 1,
      "game_num": 1,
      "score_before_point": "15-30",
      "server": "Ethan",
      "serve_type": "1st",
      "rally_length": "5-8",
      "winner": "Ethan",
      "ending_type": "Winner",
      "stroke": "Forehand",
      "shot_pattern": "Crosscourt",
      "winner_zone": "Green",
      "winner_side": "Deuce",
      "winner_construction": "Inside-Out FH",
      "ue_reason": null,
      "opportunity_given": null
    }
  ],
  "initial_server": "Ethan",
  "retirement": null
}
```

---

## 💻 Local Development Setup

Ensure you have [Node.js](https://nodejs.org/) installed.

### 1. Install dependencies
```bash
npm install
```

### 2. Run the development server
```bash
npm run dev
```
Open **[http://localhost:5173/](http://localhost:5173/)** in your browser. Use the responsive mobile view (e.g. iPhone 13 mockup, 390x844px) for the optimized mobile-first layout.

### 3. Build for production
```bash
npm run build
```

---

## 🎨 Design System CSS Variables

Styles are fully customizable in `src/index.css` via CSS variables:
- `--color-primary`: Tennis ball volt yellow (`#d4fc34`)
- `--color-secondary`: Neon cyan/teal (`#00f5d4`)
- `--color-accent`: Electric blue (`#00d4ff`)
- `--card-bg`: Dark semi-transparent slate (`rgba(22, 28, 33, 0.7)`)
- `--font-display`: Outfit (Google Fonts)
- `--font-body`: Inter (Google Fonts)
