// Puts images side by side in one JPEG so they can be compared in a single look:
//   node .claude/skills/add-products/contact-sheet.mjs <output.jpg> <image> [image ...]
import sharp from 'sharp'
const [out, ...files] = process.argv.slice(2)
const w = 480, h = 600
const tiles = await Promise.all(files.map((f) => sharp(f).resize(w, h).toBuffer()))
await sharp({ create: { width: w * tiles.length, height: h, channels: 3, background: '#fff' } })
  .composite(tiles.map((input, i) => ({ input, left: i * w, top: 0 })))
  .jpeg({ quality: 85 }).toFile(out)
