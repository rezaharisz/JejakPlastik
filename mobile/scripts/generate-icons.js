// Renders the app icons and splash image from src/assets/app-icons/logo-mark.js:  npm run icons
// Output (src/assets/app-icons/):
//   icon-{prod,staging}.png                  1024 full icon (iOS, legacy Android)
//   adaptive-foreground-{prod,staging}.png   Android adaptive foreground (inside the 66dp safe zone)
//   adaptive-background.png                  Android adaptive background (green gradient)
//   adaptive-monochrome.png                  Android 13 themed icon
//   splash.png                               splash mark (on the green splash background)
//   favicon.png                              web
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');
const mark = require('../src/assets/app-icons/logo-mark');

const OUT = path.join(__dirname, '..', 'src', 'assets', 'app-icons');
const FONT = path.join(__dirname, '..', 'src', 'assets', 'fonts', 'Poppins-Bold.ttf');
const S = mark.viewBox;
const { colors: c } = mark;

const gradient = `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="${c.gradientFrom}"/><stop offset="1" stop-color="${c.gradientTo}"/></linearGradient></defs>`;

// The mark, scaled around the box center. `trail` is the color of the cut-out trail.
const markSvg = (scale, { trail = c.trail, bottle = c.bottle, accent = c.accent, sheen = true, dy = 0 } = {}) => {
  const t = `translate(${S / 2} ${S / 2 + dy}) scale(${scale}) translate(${-mark.center.x} ${-mark.center.y})`;
  const rect = (r, fill, extra = '') =>
    `<rect x="${r.x}" y="${r.y}" width="${r.width}" height="${r.height}" rx="${r.rx}" fill="${fill}" ${extra}/>`;
  const e = mark.end;
  return `<g transform="${t}">
    ${rect(mark.cap, bottle)}
    ${rect(mark.collar, bottle)}
    <path d="${mark.bottle}" fill="${bottle}"/>
    ${sheen ? rect(mark.sheen, trail, `opacity="${mark.sheen.opacity}"`) : ''}
    <path d="${mark.trail}" fill="none" stroke="${trail}" stroke-width="${mark.trailWidth}" stroke-linecap="round"
          stroke-dasharray="${mark.trailDash}" stroke-dashoffset="${mark.trailOffset}"/>
    ${mark.stops.map(s => `<circle cx="${s.x}" cy="${s.y}" r="${s.r}" fill="${trail}"/>`).join('')}
    <circle cx="${e.x}" cy="${e.y}" r="${e.r}" fill="${accent}" stroke="${trail}" stroke-width="${e.ring}"/>
  </g>`;
};

const betaPill = (cy, width, height) => `
  <rect x="${S / 2 - width / 2}" y="${cy - height / 2}" width="${width}" height="${height}" rx="${height / 2}"
        fill="${c.accent}" stroke="${c.gradientTo}" stroke-width="${height * 0.08}"/>
  <text x="${S / 2}" y="${cy + height * 0.2}" text-anchor="middle" font-family="Poppins" font-weight="700"
        font-size="${height * 0.56}" letter-spacing="${height * 0.04}" fill="${c.gradientTo}">BETA</text>`;

const svg = body => `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">${body}</svg>`;

const files = {
  'icon-prod.png': svg(`${gradient}<rect width="${S}" height="${S}" fill="url(#bg)"/>${markSvg(0.86)}`),
  'icon-staging.png': svg(`${gradient}<rect width="${S}" height="${S}" fill="url(#bg)"/>${markSvg(0.8, { dy: -24 })}${betaPill(866, 330, 112)}`),
  'adaptive-foreground-prod.png': svg(markSvg(0.74)),
  'adaptive-foreground-staging.png': svg(`${markSvg(0.64, { dy: -38 })}${betaPill(764, 236, 76)}`),
  'adaptive-background.png': svg(`${gradient}<rect width="${S}" height="${S}" fill="url(#bg)"/>`),
  // Themed icons use only the alpha channel: punch the trail out of the bottle with a mask.
  'adaptive-monochrome.png': svg(`<defs><mask id="m">${markSvg(0.74, { bottle: '#fff', trail: '#000', accent: '#000', sheen: false })}</mask></defs>
    <rect width="${S}" height="${S}" fill="#fff" mask="url(#m)"/>`),
  'splash.png': svg(markSvg(0.92)),
  'favicon.png': svg(`${gradient}<rect width="${S}" height="${S}" rx="${S * 0.22}" fill="url(#bg)"/>${markSvg(0.82)}`),
};

const SIZES = { 'favicon.png': 64 };

fs.mkdirSync(OUT, { recursive: true });
for (const [name, source] of Object.entries(files)) {
  const resvg = new Resvg(source, {
    fitTo: { mode: 'width', value: SIZES[name] ?? S },
    font: { fontFiles: [FONT], loadSystemFonts: false, defaultFontFamily: 'Poppins' },
  });
  fs.writeFileSync(path.join(OUT, name), resvg.render().asPng());
  console.log(`  ${name}`);
}
console.log(`Icons written to ${path.relative(process.cwd(), OUT)}`);
