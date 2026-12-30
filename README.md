# Lights Off Games

A small site for browser games. Horror: Deep End, Under the Bed, Zielona Linia, Outpost Nine and Lost Child. Action: Slipline, Long Shadow and Neon Freefall.

The action games’ models and pictures are fetched and shrunk by `npm run build`. Slipline’s are all public domain: skies and materials from Poly Haven, murals from the Art Institute of Chicago. Its city is in `world.js` and its movement in `sim.js`; `node tools/slip-bot.js` lets a robot play it. Their scoreboards are in `scores.js`, which keeps scores in `/data` (a Railway volume) or in `.data` on your own computer.

## Put it on Railway from this folder

    npm install -g @railway/cli
    railway login
    railway init
    railway up
    railway domain

The last command prints the public address. After a change, run `railway up` again.

## Add a game

1. Put its folder in `public/`, next to `deep-end`.
2. Put a cover picture in `public/art/`, with the same name as the folder.
3. Add a block for it in `public/games.js`, with the heading it belongs under (`kind`).

## Try it on your own computer

`npm install`, `npm run build`, `npm start`, then open http://localhost:3000
