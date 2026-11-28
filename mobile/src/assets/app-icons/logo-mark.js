// JejakPlastik mark, drawn in a 1024 x 1024 box: a PET bottle with a dotted trail inside it that
// climbs from the first deposit (bottom), through a handover, to the recycler (the yellow end point).
// Shared by scripts/generate-icons.js (PNG app icons) and components/atoms/Logo (in-app SVG).
module.exports = {
  viewBox: 1024,
  center: { x: 512, y: 510 },
  colors: {
    bottle: '#FFFFFF',
    trail: '#1E7F55',
    accent: '#F2B705',
    gradientFrom: '#26985F',
    gradientTo: '#0F3D2A',
  },
  cap: { x: 452, y: 120, width: 120, height: 70, rx: 18 },
  collar: { x: 436, y: 200, width: 152, height: 24, rx: 12 },
  bottle:
    'M470 222 H554 V262 C554 300 680 318 680 400 V520 C680 548 662 560 662 590 C662 620 680 632 680 660 V836 Q680 900 616 900 H408 Q344 900 344 836 V660 C344 632 362 620 362 590 C362 560 344 548 344 520 V400 C344 318 470 300 470 262 Z',
  sheen: { x: 380, y: 410, width: 24, height: 110, rx: 12, opacity: 0.18 },
  trail: 'M420 822 C420 752 604 772 604 702 C604 612 512 572 512 452',
  trailWidth: 24,
  trailDash: '0.1 44',
  trailOffset: -42,
  stops: [
    { x: 420, y: 822, r: 34 },
    { x: 604, y: 702, r: 34 },
  ],
  end: { x: 512, y: 446, r: 54, ring: 16 },
};
