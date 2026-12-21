#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const API_KEY = process.env.GEMINI_API_KEY;
if (!API_KEY) {
  console.error('Missing GEMINI_API_KEY');
  process.exit(1);
}

const MODEL = 'gemini-2.5-flash-image';
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;
const OUT_DIR = path.resolve('src/assets/textures');
fs.mkdirSync(OUT_DIR, { recursive: true });

const TEXTURES = [
  {
    file: 'carved-marble-relief.jpg',
    prompt: 'Seamless tileable flat orthographic texture of antique ivory-white Rajasthan marble temple architectural carving in Gujarat-Nagara style, intricate lotus petals, floral arabesques, miniature temple niche friezes and scalloped motifs, soft even diffuse studio lighting, no harsh shadows, no perspective distortion, photorealistic stone relief texture.'
  },
  {
    file: 'peacock-guardian-panel.jpg',
    prompt: 'Front-facing orthographic architectural relief panel of twin ornate carved ivory-white Rajasthan marble peacocks (mayura) with subtle aged antique brass accents framing a sacred Hindu temple doorway arch, symmetrical classical Indian temple sculpture, intricate feathers and floral scroll border, even soft lighting, no perspective.'
  },
  {
    file: 'sanctum-mural.jpg',
    prompt: 'Flat front-facing traditional Indian Shaiva temple wall mural painting for a historic Mumbai Shiva mandir inner hall, depicting serene Mount Kailash, crescent moon, sacred Nandi bull, Trishul, damaru, lotus flowers and ornate gold-ochre and vermilion border on aged warm cream lime-plaster wall, soft devotional museum lighting, no perspective.'
  },
  {
    file: 'marigold-garland-stall.jpg',
    prompt: 'Flat front-facing photograph of a vibrant Mumbai Hindu temple flower and bilva-patra stall display outside Babulnath Mandir, dense rows of bright orange and yellow marigold garlands hanging vertically, fresh green bilva leaves, pink lotus flowers, small brass lotas and coconut offerings, colorful authentic street stall texture, even daylight.'
  },
  {
    file: 'heritage-temple-painting.jpg',
    prompt: 'Vintage framed devotional Indian heritage painting of historic Babulnath Shiva Mandir on Malabar Hill Mumbai with its tall ivory-white carved shikhara spire, glowing evening temple lamps, subtle Mount Kailash sky, warm sepia-gold and ivory palette, ornate thin dark-wood and gold inner frame border, flat front-on view.'
  },
  {
    file: 'mumbai-facade-heritage.jpg',
    prompt: 'Seamless tileable flat orthographic architectural facade texture of a historic South Mumbai Malabar Hill heritage apartment building, weathered pale cream and soft ochre lime plaster with subtle tropical monsoon patina, symmetrical rows of dark louvered timber shuttered windows, sloped concrete chajja sunshades, and Art Deco recessed balcony railings, even overcast daylight, no perspective.'
  },
  {
    file: 'mumbai-shopfront-base.jpg',
    prompt: 'Seamless tileable flat front-facing street-level ground-floor shopfront texture from historic South Mumbai Babulnath Road, weathered rolling metal shutters, small traditional puja brassware and prasad sweet shop counters, faded pastel cream and teal painted masonry pilasters, worn stone curb base, even daylight, no perspective.'
  },
  {
    file: 'shrine-altar-backdrop.jpg',
    prompt: 'Flat front-facing ornate carved white marble and warm antique gilded brass Hindu temple shrine niche backdrop (prabhavali arch), radiating carved lotus petals, sacred kalash motif at top, warm golden glow in recessed arch center, symmetrical Gujarat-Nagara craftsmanship, even soft lighting, no text, no people.'
  }
];

const results = [];

async function generateOne(item) {
  const targetPath = path.join(OUT_DIR, item.file);
  if (fs.existsSync(targetPath) && fs.statSync(targetPath).size > 15000 && !process.env.FORCE_REGEN) {
    console.log(`[skip] ${item.file} already exists (${fs.statSync(targetPath).size} bytes)`);
    return { file: item.file, skipped: true, bytes: fs.statSync(targetPath).size };
  }

  const body = {
    contents: [{ parts: [{ text: item.prompt }] }],
    generationConfig: {
      responseModalities: ['IMAGE', 'TEXT']
    }
  };

  let lastErr;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(`HTTP ${res.status}: ${txt.slice(0, 300)}`);
      }
      const data = await res.json();
      const parts = data.candidates?.[0]?.content?.parts || [];
      const imgPart = parts.find(p => p.inlineData?.data);
      if (!imgPart) {
        throw new Error('No inlineData image returned: ' + JSON.stringify(parts).slice(0, 200));
      }
      const rawBuf = Buffer.from(imgPart.inlineData.data, 'base64');
      const tmpPath = path.join('/tmp', `raw_${item.file}.bin`);
      fs.writeFileSync(tmpPath, rawBuf);

      // Resize & compress to 512x512 JPEG quality 82 via Pillow
      execFileSync('python3', ['-c', `
from PIL import Image
im = Image.open("${tmpPath}").convert("RGB")
w, h = im.size
m = min(w, h)
left = (w - m) // 2
top = (h - m) // 2
im = im.crop((left, top, left + m, top + m)).resize((512, 512), Image.Resampling.LANCZOS)
im.save("${targetPath}", "JPEG", quality=82, optimize=True, progressive=True)
`]);
      fs.unlinkSync(tmpPath);
      const bytes = fs.statSync(targetPath).size;
      const usage = data.usageMetadata || {};
      console.log(`[ok] ${item.file} -> ${(bytes/1024).toFixed(1)} KB (promptTokens=${usage.promptTokenCount||0}, candTokens=${usage.candidatesTokenCount||0})`);
      return { file: item.file, skipped: false, bytes, usage };
    } catch (e) {
      lastErr = e;
      console.warn(`[retry ${attempt}] ${item.file}: ${e.message}`);
      await new Promise(r => setTimeout(r, 1500));
    }
  }
  throw lastErr;
}

// Run 2 at a time to stay polite on rate limits
for (let i = 0; i < TEXTURES.length; i += 2) {
  const batch = TEXTURES.slice(i, i + 2);
  const out = await Promise.all(batch.map(generateOne));
  results.push(...out);
}

const generatedCount = results.filter(r => !r.skipped).length;
const totalKB = results.reduce((s, r) => s + r.bytes, 0) / 1024;
const estCost = generatedCount * 0.039;

const md = `# Phase 3 Gemini API Texture & Art Generation Log

- **Date:** 2026-12-21
- **Model:** \`${MODEL}\` (\`:generateContent\`, IMAGE modality)
- **Images Generated:** ${generatedCount} (target pack: ${TEXTURES.length})
- **Format:** 512×512 progressive JPEG (quality 82, center-cropped & Lanczos-resampled)
- **Total Asset Pack Size:** ${totalKB.toFixed(1)} KB
- **Estimated Cost:** ~$${estCost.toFixed(2)} USD (at ~$0.039/image for \`gemini-2.5-flash-image\`, well under the $2.00 target and $5.00 hard ceiling)

## Generated Files (\`src/assets/textures/\`)
| File | Size (KB) | Notes |
|---|---:|---|
${results.map(r => `| \`${r.file}\` | ${(r.bytes/1024).toFixed(1)} | ${r.skipped ? 'reused existing' : 'generated fresh'} |`).join('\n')}
`;

fs.writeFileSync(path.resolve('docs/phase3-gemini-usage.md'), md);
console.log(`Done! ${generatedCount} images generated, total ${totalKB.toFixed(1)} KB, est ~$${estCost.toFixed(2)}`);
