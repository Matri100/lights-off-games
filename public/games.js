// To add a game: put its folder next to deep-end and under-the-bed, its picture in /art, and a block here.
// kind: the heading it goes under. A new heading gets a block in KINDS too.
const KINDS = [
  { id: 'action', title: 'Action', note: 'Play solo, then compare scores with friends.' },
  { id: 'horror', title: 'Horror', note: 'Sudden, very loud scares. Not for young children.' }
];
const GAMES = [
  { slug: 'slipline', kind: 'action', title: 'Slipline', font: 'Bricolage Grotesque', color: '#ffb02e',
    pitch: 'Swing through an endless city above the clouds, with a storm on your heels. Hold to throw a line, let go to fly.',
    facts: ['Endless swinging', 'Shared scoreboard', 'Phones and computers'] },
  { slug: 'long-shadow', kind: 'action', title: 'Long Shadow', font: 'Big Shoulders Display', color: '#ff9a3c',
    pitch: 'The sun kills you, and the only shade is moving. Surf the dunes, bring down walking giants, and find the next shadow before you burn.',
    facts: ['Endless, and hotter every day', 'Shared scoreboard', 'Computer and mouse only'] },
  { slug: 'neon-freefall', kind: 'action', title: 'Neon Freefall', font: 'Saira Extra Condensed', color: '#ff5fae',
    pitch: 'Jump from plane to plane high over a neon city and shoot your way across. If you stop moving, your combo dies.',
    facts: ['First-person shooter', 'Shared scoreboard', 'Computer and mouse only'] },
  { slug: 'lost-child', kind: 'horror', title: 'Lost Child', font: 'Caprasimo', color: '#f3cd63',
    pitch: 'You run the lost children’s desk at a closed amusement park. Check who comes to the window. Some of them aren’t children.',
    facts: ['Check, question, decide', 'Five endings', 'Loud jump scares'] },
  { slug: 'outpost-nine', kind: 'horror', title: 'Outpost Nine', font: 'Chakra Petch', color: '#ff9a4a',
    pitch: 'Three nights alone in the Arctic, and never enough power. Someone is outside in Jonas’s parka. Jonas is dead.',
    facts: ['Three nights, each with a new problem', 'Heat, lights, cameras, locks or radio', 'Loud jump scares'] },
  { slug: 'zielona-linia', kind: 'horror', title: 'Zielona Linia', font: 'Archivo Narrow', color: '#a4cf4e',
    pitch: 'You’re the last dispatcher in the Warsaw metro. The matcha monster never runs, but it can’t walk through your train.',
    facts: ['Drive a train to block him', 'Polish voices, English subtitles', 'Loud jump scares'] },
  { slug: 'under-the-bed', kind: 'horror', title: 'Under the Bed', font: 'Gochi Hand', color: '#f0c987',
    pitch: 'Your little brother wants you to check for monsters. Tonight you have to get him out of the house before he cries.',
    facts: ['Keep Sam calm and quiet', 'Headphones make it worse', 'Loud jump scares'] },
  { slug: 'deep-end', kind: 'horror', title: 'Deep End', font: 'Barlow Condensed', color: '#8fe0c4',
    pitch: 'You’re the night cleaner, and you have to drain the pool. It lives in there. When the water’s gone, run.',
    facts: ['Jump, turn valves, run', 'A new route every time', 'Jump scares'] }
];
