import * as THREE from 'three';
import { SHRINES } from './textures.js';

/**
 * Heritage plaques: landmark markers projected from world positions onto the HUD, and the card they open.
 * A plaque can have several anchors (each shrine, each stage of the interior); all open the same card, with
 * the tapped one highlighted.
 */

const SHRINE_NOTES = {
  'lakshmi-narayan': 'Vishnu with Lakshmi, on a lotus with chakra and conch',
  'kashi-vishwanath': 'Shiva as lord of Kashi, a lingam in a silver pitha',
  'virat-swaroop': 'the many-headed cosmic form, before a sunburst',
  hanuman: 'sindoor-red, holding his gada',
  'gayatri-mata': 'the five-faced mother of the Vedic mantra',
  datta: 'Dattatreya, three heads for Brahma, Vishnu and Shiva',
};

export const PLAQUES = [
  {
    id: 'discovery', label: '1780 Discovery', icon: '🔱', year: '1780', title: 'The Swayambhu Shivlinga',
    body: [
      'Around 1780 a Shivlinga was rediscovered here on the wooded slope of Malabar Hill. It is revered as swayambhu: self-manifested, not carved by any hand.',
      'Tradition links the name Babulnath to the babul (acacia) trees that shaded the spot. The lingam still sits at the heart of the temple, in the Garbhagriha.',
    ],
  },
  {
    id: 'shikhara', label: '1900 Shikhara', icon: '🏔️', year: '1900', title: 'A Kailasa in Stone',
    body: [
      'The 90-foot stone spire, completed in 1900, rises directly above the sanctum. Its stacked smaller spires evoke Mount Kailasa, the Himalayan home of Shiva.',
      'Look for the ribbed amalaka disc near the top, the golden kalash above it, and the saffron dhvaja flying in the sea breeze.',
    ],
  },
  {
    id: 'deepstambh', label: '1908 Deepstambhs', icon: '🪔', year: '1908', title: 'Tulsi-Topped Deepstambhs',
    body: [
      'Twin marble lamp pillars, raised in 1908, stand either side of the approach to the temple. Tier upon tier of brackets hold oil lamps for festival nights.',
      'Each is crowned with a tulsi vrindavan, a planter of holy basil, in place of the usual finial. Tap the clay diyas at their feet to light them.',
    ],
  },
  {
    id: 'lift', label: '₹1 Lift', icon: '🛗', year: '₹1', title: 'The One-Rupee Lift',
    body: [
      'For a single rupee coin, this historic lift carries devotees from Babulnath Road up to the courtyard gallery. It is a kindness to elders and anyone who cannot manage the 108 steps.',
      'Walk up to the bronze scissor grille at either landing and press E, or tap the prompt, to ride.',
    ],
  },
  {
    id: 'interior', label: 'Four-Part Interior', icon: '🛕', year: '4 stages', title: 'From Courtyard to Sanctum',
    body: ['The temple unfolds along one axis. Each space is more enclosed than the last, drawing you from daylight to lamplight.'],
    items: [
      { id: 'nandi', name: 'Nandi Mandap', note: 'Shiva’s bull waits, his gaze fixed on the sanctum' },
      { id: 'sabha', name: 'Sabha Mandap', note: 'the open pillared hall, hung with brass bells' },
      { id: 'gudh', name: 'Gudh Mandap', note: 'the enclosed inner hall, with murals under a lotus dome' },
      { id: 'garbhagriha', name: 'Garbhagriha', note: 'the womb-chamber and its Shivlinga, past two peacock guardians' },
    ],
    ordered: true,
  },
  {
    id: 'shrines', label: 'Six Shrines', icon: '🌺', year: '6 shrines', title: 'The Subsidiary Shrines',
    body: ['Six smaller shrines ring the courtyard, so a visit becomes a circuit of the wider Hindu family of deities.'],
    items: SHRINES.map(({ id, hi, en }) => ({ id, name: en.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()), hi, note: SHRINE_NOTES[id] })),
  },
];

/** World anchors: [plaque id, item id | null, label, position]; earlier anchors win when markers collide. */
function anchorsFor(sites) {
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  const { lift, deepstambhs, nandi, sanctum, sanctumDoor, gudhMandap, mandapSteps, shrines } = sites;
  const court = nandi.y;
  const name = (id) => PLAQUES.find((p) => p.id === 'shrines').items.find((s) => s.id === id).name;
  return [
    ['shikhara', null, null, v(sanctum.x, court + 23.4, sanctum.z)],
    ['lift', null, null, v(lift.x, lift.lower.y + 2.75, lift.lower.z + 0.25)],
    ['lift', null, null, v((lift.upper.x0 + lift.upper.x1) / 2, court + 2.05, lift.upper.z - 0.3)],
    ['lift', null, null, v(lift.x, court + 4.75, lift.zS + 0.7)],
    ['discovery', null, null, v(sanctum.x, sanctum.y + 1.75, sanctum.z)],
    ['discovery', null, null, v(sanctum.x, court + 9.3, sanctum.z + 7.2)], // roof over the axis, for views from outside
    ...deepstambhs.map((d) => ['deepstambh', null, null, v(d.x, court + 10.5, d.z)]),
    ['interior', 'nandi', '1 · Nandi Mandap', v(nandi.x, court + 7.3, nandi.z)],
    ['interior', 'sabha', '2 · Sabha Mandap', v(mandapSteps.x, court + 5.0, mandapSteps.z + 0.3)],
    ['interior', 'gudh', '3 · Gudh Mandap', v(gudhMandap.x, gudhMandap.y + 3.5, gudhMandap.z)],
    ['interior', 'garbhagriha', '4 · Garbhagriha', v(sanctumDoor.x, sanctumDoor.y + 3.2, sanctumDoor.z + 0.4)],
    ...shrines.map((s) => ['shrines', s.id, name(s.id), v(s.pos.x, s.pos.y + 6.1, s.pos.z)]),
  ];
}

const el = (tag, className, text) => {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
};

export function createPlaques({ sites, camera, occlusion, onToggle }) {
  const layer = document.getElementById('plaque-layer');
  const card = document.getElementById('plaque-card');
  let on = false;
  let current = null;

  const markers = anchorsFor(sites).map(([id, item, label, pos]) => {
    const plaque = PLAQUES.find((p) => p.id === id);
    const button = el('button', 'plaque-marker');
    button.type = 'button';
    button.dataset.plaque = id;
    if (item) button.dataset.item = item;
    const text = label || plaque.label;
    button.setAttribute('aria-label', `Heritage plaque: ${text}`);
    const icon = el('span', 'plaque-pin', plaque.icon);
    button.append(icon, el('span', 'plaque-label', text));
    button.addEventListener('click', () => open(id, item));
    layer.append(button);
    return { id, item, pos, button, width: 0, shown: false, since: 0, compact: false };
  });

  function setShown(m, shown, compact) {
    if (m.shown !== shown) {
      m.shown = shown;
      m.button.classList.toggle('shown', shown);
    }
    if (shown && m.compact !== compact) {
      m.compact = compact;
      m.button.classList.toggle('compact', compact);
    }
  }

  // HUD panels the markers must keep clear of, refreshed a few times a second
  let hud = [];
  let hudAt = -Infinity;
  const HUD = '.hud-card, .hud-group, .hud-hint, #lift-prompt, #lift-status, #joystick-zone, #plaque-card';
  function hudRects(now) {
    if (now - hudAt > 250) {
      hudAt = now;
      hud = [...document.querySelectorAll(HUD)].map((n) => n.getBoundingClientRect()).filter((r) => r.width > 0);
    }
    return hud;
  }

  const p = new THREE.Vector3();
  const SIZE = 44;
  const GAP = 4;
  const clash = (list, l, t, r, b) => list.some((q) => l < q.right + GAP && r > q.left - GAP && t < q.bottom + GAP && b > q.top - GAP);

  function update() {
    if (!on) return;
    const W = window.innerWidth;
    const H = window.innerHeight;
    const taken = [...hudRects(performance.now())];
    const seen = new Set();
    for (const m of markers) {
      if (!m.width) m.width = m.button.offsetWidth;
      p.copy(m.pos).applyMatrix4(camera.matrixWorldInverse);
      const ahead = p.z < -0.8;
      p.applyMatrix4(camera.projectionMatrix);
      const x = (p.x * 0.5 + 0.5) * W;
      const y = (0.5 - p.y * 0.5) * H;
      let fits = false;
      let compact = false;
      // One marker is enough for the plaques whose anchors all say the same thing
      const repeat = !m.item && seen.has(m.id) && m.id !== 'deepstambh';
      if (ahead && !repeat && x > 26 && x < W - 26 && y > 26 && y < H - 26 && !occlusion.blocked(camera.position, m.pos)) {
        const t = y - SIZE / 2;
        const l = x - SIZE / 2;
        for (const w of [m.width, SIZE]) {
          if (l + w > W - GAP || clash(taken, l, t, l + w, t + SIZE)) continue;
          fits = true;
          compact = w === SIZE && m.width > SIZE;
          taken.push({ left: l, top: t, right: l + w, bottom: t + SIZE });
          break;
        }
        if (fits) {
          seen.add(m.id);
          m.button.style.transform = `translate3d(${(x - SIZE / 2).toFixed(1)}px, ${(y - SIZE / 2).toFixed(1)}px, 0)`;
        }
      }
      setShown(m, fits, compact);
    }
  }

  function render(plaque, itemId) {
    const head = el('div', 'plaque-head');
    const titles = el('div');
    const title = el('h2', 'plaque-title', plaque.title);
    title.id = 'plaque-title';
    titles.append(el('div', 'plaque-year', `${plaque.icon} ${plaque.year}`), title);
    const close = el('button', 'plaque-close', '✕');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close plaque');
    close.addEventListener('click', closeCard);
    head.append(titles, close);
    const body = el('div', 'plaque-body');
    for (const text of plaque.body) body.append(el('p', '', text));
    if (plaque.items) {
      const list = el(plaque.ordered ? 'ol' : 'ul', 'plaque-list');
      for (const it of plaque.items) {
        const li = el('li', it.id === itemId ? 'here' : '');
        li.append(el('b', '', it.name));
        if (it.hi) li.append(el('span', 'plaque-hi', it.hi));
        li.append(el('span', 'plaque-note', it.note));
        list.append(li);
      }
      body.append(list);
    }
    card.replaceChildren(head, body);
    body.scrollTop = 0;
    body.querySelector('.here')?.scrollIntoView({ block: 'nearest' });
  }

  /** Opens a card by plaque id (or shrine / stage id); returns false if there is no such plaque. */
  function open(id, itemId = null) {
    let plaque = PLAQUES.find((q) => q.id === id);
    if (!plaque) {
      plaque = PLAQUES.find((q) => q.items?.some((it) => it.id === id));
      itemId = id;
    }
    if (!plaque) return false;
    if (!on) toggle(true);
    current = plaque.id;
    card.hidden = false;
    render(plaque, itemId);
    document.body.classList.add('plaque-open');
    for (const m of markers) m.button.classList.toggle('current', m.id === plaque.id && (!itemId || m.item === itemId));
    hudAt = -Infinity;
    return true;
  }

  function closeCard() {
    if (!current) return false;
    current = null;
    card.hidden = true;
    document.body.classList.remove('plaque-open');
    for (const m of markers) m.button.classList.remove('current');
    hudAt = -Infinity;
    return true;
  }

  function toggle(force) {
    on = force ?? !on;
    layer.classList.toggle('on', on);
    if (!on) {
      closeCard();
      for (const m of markers) setShown(m, false, m.compact);
    }
    onToggle?.(on);
    return on;
  }

  return {
    update, toggle, open, close: closeCard,
    getState: () => ({ on, open: current, ids: PLAQUES.map((q) => q.id), visible: markers.filter((m) => m.shown).map((m) => m.item || m.id) }),
  };
}
