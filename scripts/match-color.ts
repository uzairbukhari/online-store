// Shifts the garment in a recolored photo to an exact swatch color, keeping its shading.
// Image models only follow color names loosely, so generate-angles --recolor runs this on every shot.
//   tsx scripts/match-color.ts <image> <#hex> <output.jpg> [original photo]
//
// The garment is the area whose hue is near the generated color. When the original photo is
// given (same framing), only pixels that were dark fabric in it count, which keeps skin,
// embroidery and background out.
import path from 'path'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

const hexToRgb = (hex: string) => {
  const value = parseInt(hex.replace('#', ''), 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

const hueSat = (r: number, g: number, b: number) => {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min
  if (!delta) return { hue: 0, sat: 0 }
  const hue = max === r ? ((g - b) / delta + 6) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4
  return { hue: hue * 60, sat: delta / max }
}

const hueDistance = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b))

export async function matchColor(input: Buffer | string, hex: string, original?: Buffer | string): Promise<Buffer> {
  const { data, info } = await sharp(input).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const { width, height } = info
  const before = original
    ? await sharp(original).resize(width, height, { fit: 'cover' }).removeAlpha().greyscale().raw().toBuffer()
    : null
  const target = hexToRgb(hex)
  const targetHue = hueSat(target[0], target[1], target[2]).hue

  // The generated garment's hue: the most common hue among saturated pixels near the target hue.
  const histogram = new Array(36).fill(0)
  for (let i = 0; i < data.length; i += 3) {
    const { hue, sat } = hueSat(data[i], data[i + 1], data[i + 2])
    if (sat > 0.12 && hueDistance(hue, targetHue) < 60) histogram[Math.floor(hue / 10) % 36]++
  }
  const garmentHue = histogram.indexOf(Math.max(...histogram)) * 10 + 5

  // Garment mask: pixels near that hue, blurred then firmed up so the whole garment is covered evenly.
  const mask = Buffer.alloc(width * height)
  for (let p = 0; p < width * height; p++) {
    const { hue, sat } = hueSat(data[p * 3], data[p * 3 + 1], data[p * 3 + 2])
    const close = Math.min(1, Math.max(0, (40 - hueDistance(hue, garmentHue)) / 15))
    const dark = before ? Math.min(1, Math.max(0, (70 - before[p]) / 25)) : 1
    mask[p] = Math.round(255 * close * dark * Math.min(1, Math.max(0, (sat - 0.08) / 0.08)))
  }
  const blurred = await sharp(mask, { raw: { width, height, channels: 1 } }).blur(2).extractChannel(0).raw().toBuffer()
  const weightOf = (p: number) => Math.min(1, Math.max(0, (blurred[p] / 255 - 0.2) * 2))

  // Every garment pixel becomes the target color, darker or lighter by its brightness
  // relative to the garment's average, so folds and texture stay.
  const luma = (p: number) => 0.299 * data[p * 3] + 0.587 * data[p * 3 + 1] + 0.114 * data[p * 3 + 2]
  // Brightness that maps to the exact swatch: the 65th percentile, which lands on the large lit front
  // panel. A mean would be dragged down by shadows at folds and edges and over-brighten the rest.
  const lumaCounts = new Array(256).fill(0)
  let count = 0
  for (let p = 0; p < width * height; p++) {
    if (weightOf(p) < 0.9) continue
    lumaCounts[Math.round(luma(p))]++
    count++
  }
  if (!count) return sharp(input).jpeg({ quality: 88, mozjpeg: true }).toBuffer()
  let panelLuma = 0
  for (let seen = 0; seen < count * 0.65; panelLuma++) seen += lumaCounts[panelLuma]

  const out = Buffer.from(data)
  for (let p = 0; p < width * height; p++) {
    const w = weightOf(p)
    if (!w) continue
    const shade = luma(p) / Math.max(1, panelLuma)
    for (let c = 0; c < 3; c++) {
      const value = data[p * 3 + c]
      out[p * 3 + c] = Math.round(value + (Math.min(255, target[c] * shade) - value) * w)
    }
  }
  return sharp(out, { raw: { width, height, channels: 3 } }).jpeg({ quality: 88, mozjpeg: true }).toBuffer()
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [input, hex, output, original] = process.argv.slice(2)
  if (!input || !hex || !output) {
    console.error('Usage: tsx scripts/match-color.ts <image> <#hex> <output.jpg> [original photo]')
    process.exit(1)
  }
  await sharp(await matchColor(input, hex, original)).toFile(output)
  console.log(`Saved ${output}`)
}
