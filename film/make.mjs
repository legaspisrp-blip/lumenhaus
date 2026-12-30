// Writes index.html, the HyperFrames composition for the homepage film.
import { writeFileSync } from 'node:fs';
const lamp = (id, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><g id="${id}">
  <ellipse cx="200" cy="592" rx="92" ry="13" fill="#000" opacity=".3"/><path d="M118 578v7c0 7 37 12 82 12s82-5 82-12v-7z" fill="url(#base)"/><ellipse cx="200" cy="578" rx="82" ry="11" fill="#b98a3e"/>
  <ellipse class="lit" cx="200" cy="577" rx="82" ry="11" fill="#f0d49a" opacity="0"/><rect x="196.5" y="328" width="7" height="250" fill="url(#stem)"/>
  <circle cx="200" cy="200" r="130" fill="none" stroke="url(#metal)" stroke-width="17"/><circle cx="200" cy="200" r="120.5" fill="none" stroke="#6f6a60" stroke-width="8"/>
  <circle class="lit" cx="200" cy="200" r="122" fill="none" stroke="#ffb54d" stroke-width="26" filter="url(#glow)" opacity="0"/>
  <circle class="ring" cx="200" cy="200" r="120.5" fill="none" stroke="#fff3da" stroke-width="7" stroke-linecap="round" pathLength="100" stroke-dasharray="0 100" transform="rotate(90 200 200)"/></g></g>`;
const lights = [[330, 150, 135], [150, 92, 120], [640, 80, 130], [590, 296, 150], [455, 330, 95], [120, 330, 95]];
writeFileSync('index.html', `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Lumenhaus film</title>
<script src="assets/gsap.min.js"></script>
<style>
@font-face { font-family: Marcellus; src: url(assets/marcellus.woff2) format('woff2'); }
* { margin: 0; box-sizing: border-box; } body { background: #14171b; }
#root { position: relative; width: 1920px; height: 1080px; overflow: hidden; background: #14171b; font-family: Marcellus, serif; color: #f8f7f4; }
.scene { position: absolute; inset: 0; width: 1920px; height: 1080px; } .scene svg { position: absolute; inset: 0; width: 1920px; height: 1080px; }
.line { position: absolute; font-size: 112px; line-height: 1.08; letter-spacing: -.015em; } #plan, #end { opacity: 0; }
</style></head><body>
<div id="root" data-composition-id="root" data-start="0" data-duration="12" data-width="1920" data-height="1080">
<div class="scene" id="room"><svg viewBox="0 0 1920 1080"><defs>
  <linearGradient id="metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0d49a"/><stop offset=".5" stop-color="#b98a3e"/><stop offset="1" stop-color="#6d4d1c"/></linearGradient>
  <linearGradient id="stem"><stop offset="0" stop-color="#6d4d1c"/><stop offset=".35" stop-color="#f0d49a"/><stop offset="1" stop-color="#6d4d1c"/></linearGradient>
  <linearGradient id="base"><stop offset="0" stop-color="#6d4d1c"/><stop offset=".4" stop-color="#f0d49a"/><stop offset=".65" stop-color="#b98a3e"/><stop offset="1" stop-color="#6d4d1c"/></linearGradient>
  <filter id="glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="16"/></filter>
  <radialGradient id="pool" gradientUnits="userSpaceOnUse" cx="1380" cy="440" r="1080"><stop offset="0" stop-color="#ffd48a"/><stop offset=".16" stop-color="#e9ab58" stop-opacity=".86"/><stop offset=".42" stop-color="#a96f35" stop-opacity=".55"/><stop offset="1" stop-color="#4a3524" stop-opacity="0"/></radialGradient>
  <linearGradient id="oak"><stop offset="0" stop-color="#2a211b"/><stop offset=".55" stop-color="#7a5836"/><stop offset="1" stop-color="#38291e"/></linearGradient>
  <radialGradient id="pl"><stop offset="0" stop-color="#ffe0a3"/><stop offset=".35" stop-color="#f0b257" stop-opacity=".7"/><stop offset="1" stop-color="#d18f35" stop-opacity="0"/></radialGradient>
  <radialGradient id="pool2" gradientUnits="userSpaceOnUse" cx="960" cy="400" r="900"><stop offset="0" stop-color="#ffd48a"/><stop offset=".18" stop-color="#d89a4b" stop-opacity=".8"/><stop offset=".5" stop-color="#7d5630" stop-opacity=".45"/><stop offset="1" stop-color="#4a3524" stop-opacity="0"/></radialGradient></defs>
  <g id="cam"><rect x="-960" y="-540" width="3840" height="2160" fill="#1c2127"/><rect id="wall" x="-960" y="-540" width="3840" height="2160" fill="url(#pool)" opacity="0"/>
  <rect x="820" y="905" width="1400" height="30" fill="#231d19"/><rect id="top" x="820" y="905" width="1400" height="30" fill="url(#oak)" opacity="0"/><rect x="820" y="935" width="1400" height="600" fill="#191716"/>
  ${lamp('lampA', 1128, 188, 1.26)}</g></svg><div class="line" id="t1" style="left:150px;top:400px">Evenings begin<br>at the switch</div></div>
<div class="scene" id="plan" style="background:#23282e"><svg viewBox="0 0 1920 1080"><g transform="translate(790 210) scale(1.42)"><rect x="24" y="24" width="712" height="412" fill="#2b323a"/><clipPath id="c"><rect x="24" y="24" width="712" height="412"/></clipPath>
  <g clip-path="url(#c)">${lights.map(([x, y, r]) => `<circle class="pl" cx="${x}" cy="${y}" r="${r}" fill="url(#pl)" opacity="0"/>`).join('')}</g>
  <g fill="none" stroke="#d9d7d0" stroke-opacity=".55" stroke-width="1.5"><path d="M40 40h210v44H84v110H40z"/><circle cx="68" cy="140" r="12"/><rect x="278" y="112" width="104" height="76" rx="6"/><rect x="290" y="86" width="26" height="18" rx="5"/><rect x="344" y="86" width="26" height="18" rx="5"/><rect x="290" y="196" width="26" height="18" rx="5"/><rect x="344" y="196" width="26" height="18" rx="5"/><path d="M520 270h180v92H520zM520 340h180M610 270v70"/><rect x="425" y="318" width="50" height="50" rx="12"/><rect x="560" y="32" width="160" height="22"/><path d="M54 300h50v70H54z"/></g>
  <path id="walls" d="M200 270V436h536V24H24v412h106" fill="none" stroke="#f8f7f4" stroke-width="7" pathLength="100" stroke-dasharray="0 100"/></g></svg>
  <div class="line" id="t2" style="left:150px;top:400px;font-size:96px">We plan<br>the light</div><div class="line" id="t3" style="left:150px;top:400px;font-size:96px">Then we<br>fit it</div></div>
<div class="scene" id="end" style="background:#1c2127"><svg viewBox="0 0 1920 1080"><rect id="wall2" width="1920" height="1080" fill="url(#pool2)" opacity="0"/>${lamp('lampB', 760, 150, 1.0)}</svg><div class="line" id="mark" style="left:0;width:1920px;text-align:center;top:820px;font-size:104px">Lumenhaus</div></div>
</div><script>
const tl = gsap.timeline({ paused: true });
tl.fromTo('#cam', { scale: 2.5, svgOrigin: '1380 440' }, { scale: 1, svgOrigin: '1380 440', duration: 3.2, ease: 'power3.inOut' }, 1.1)
  .fromTo('#lampA .ring', { attr: { 'stroke-dasharray': '0 100' } }, { attr: { 'stroke-dasharray': '100 0' }, duration: 1.5, ease: 'power2.inOut' }, .4)
  .to('#lampA .lit', { opacity: .9, duration: 1.1, ease: 'power2.out' }, 1.6).to('#wall', { opacity: .82, duration: 2.2, ease: 'power2.out' }, 1.7).to('#top', { opacity: 1, duration: 2 }, 1.9)
  .fromTo('#t1', { opacity: 0 }, { opacity: 1, duration: .8 }, 3.4).to('#room', { opacity: 0, duration: .5 }, 5.6)
  .to('#plan', { opacity: 1, duration: .5 }, 5.7).fromTo('#walls', { attr: { 'stroke-dasharray': '0 100' } }, { attr: { 'stroke-dasharray': '100 0' }, duration: 1.4, ease: 'power2.inOut' }, 5.8)
  .to('.pl', { opacity: .95, duration: .7, stagger: .28, ease: 'power2.out' }, 6.7).to('#t2', { opacity: 0, duration: .3 }, 7.4).fromTo('#t3', { opacity: 0 }, { opacity: 1, duration: .4 }, 7.7)
  .to('.pl', { opacity: .25, duration: .5 }, 9.1).to('#plan', { opacity: 0, duration: .4 }, 9.3).to('#end', { opacity: 1, duration: .4 }, 9.3)
  .set('#lampB .ring', { attr: { 'stroke-dasharray': '100 0' } }, 9.2).fromTo('#lampB .ring', { opacity: .1 }, { opacity: 1, duration: .9 }, 9.6).to('#lampB .lit', { opacity: .9, duration: 1 }, 9.6).to('#wall2', { opacity: .75, duration: 1.2 }, 9.6)
  .fromTo('#mark', { opacity: 0 }, { opacity: 1, duration: .8 }, 10).to({}, { duration: .1 }, 11.9);
window.__timelines = window.__timelines || {}; window.__timelines.root = tl;
</script></body></html>`);
