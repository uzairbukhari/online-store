// Crops a product photo to the store's 4:5 card shape and saves a 1200x1500 JPEG.
//   node .claude/skills/add-products/prepare-image.mjs <input> <output.jpg> [left top width height]
// Without a crop box, the largest centered 4:5 area is used. Pass a box to cut out
// signs, watermarks or app buttons; it is widened or narrowed to 4:5 around its center.
import sharp from 'sharp'

const [input, output, ...box] = process.argv.slice(2)
if (!input || !output) {
  console.error('Usage: node prepare-image.mjs <input> <output.jpg> [left top width height]')
  process.exit(1)
}

const { width: imageWidth, height: imageHeight } = await sharp(input).metadata()
let [left, top, width, height] = box.length === 4 ? box.map(Number) : [0, 0, imageWidth, imageHeight]

// Fit the box to 4:5 without leaving the image.
if (width / height > 4 / 5) {
  const fitted = Math.round((height * 4) / 5)
  left += Math.round((width - fitted) / 2)
  width = fitted
} else {
  const fitted = Math.min(Math.round((width * 5) / 4), imageHeight)
  top = Math.max(0, Math.min(top + Math.round((height - fitted) / 2), imageHeight - fitted))
  height = fitted
  width = Math.round((height * 4) / 5)
}
left = Math.max(0, Math.min(left, imageWidth - width))

await sharp(input)
  .extract({ left, top, width, height })
  .resize(1200, 1500)
  .modulate({ brightness: 1.04 })
  .sharpen()
  .jpeg({ quality: 88, mozjpeg: true })
  .toFile(output)

console.log(`Saved ${output} (crop ${left},${top} ${width}x${height})`)
