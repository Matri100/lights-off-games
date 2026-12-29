# Lights Off Games

A small site for browser horror games: Deep End, Under the Bed, Zielona Linia, Outpost Nine and Lost Child.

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
3. Add a block for it in `public/games.js`.

## Try it on your own computer

`npm start`, then open http://localhost:3000
