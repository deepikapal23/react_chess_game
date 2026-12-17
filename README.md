# Offline Chess — React Mini Project

A two-player chess game that runs locally in the browser. It is built with React and plain JavaScript. No chess engine or chess rules library is used.

## Features

- Standard 8 × 8 chessboard and initial piece arrangement.
- Two-player, same-device turn-based play.
- Legal move validation for pawns, rooks, knights, bishops, queens and kings.
- Prevents moves that leave the moving player's king in check.
- Check, checkmate and stalemate detection.
- Castling, en passant and pawn promotion (queen, rook, bishop or knight).
- Per-player countdown clocks. Only the player whose turn it is loses time.
- Move history in standard algebraic notation (SAN), including check (`+`) and checkmate (`#`).
- Threefold repetition, 50-move rule and basic insufficient-material draw detection.
- Responsive layout and new-game / pause / resume controls.
- Works offline after the project dependencies have been installed and built.

## Requirements

- Node.js 18 or later
- npm

## Run the project

1. Extract the ZIP file.
2. Open the extracted `React_Offline_Chess` folder in VS Code.
3. Open the VS Code terminal in that folder.
4. Install dependencies:

   ```bash
   npm install
   ```

5. Start the development server:

   ```bash
   npm run dev
   ```

6. Open the local URL printed in the terminal (usually `http://localhost:5173`).

## Create a production build

```bash
npm run build
```

Vite creates the production files in the `dist` folder. Preview the build with:

```bash
npm run preview
```

## How to play

- White moves first.
- Click a piece to see its legal destination squares.
- Click a highlighted square to move.
- When a pawn reaches the final rank, select the piece to promote to.
- The move list is displayed in algebraic notation.
- Use **Pause / Resume** to control the clocks and **New game** to restart.
- Change the time per player in Game Settings. Changing the time resets both clocks.

## Project structure

```text
React_Offline_Chess/
├── index.html
├── package.json
├── vite.config.js
├── README.md
└── src/
    ├── App.jsx
    ├── chess.js
    ├── main.jsx
    └── style.css
```

## Notes

- The app is designed for two people sharing one device; it does not include online multiplayer.
- The chess rules are implemented in `src/chess.js` without importing a chess library.
- Internet access is not needed to play once dependencies have been installed. The CSS includes a Google Fonts import as a visual enhancement; if offline, the browser falls back to system fonts.
