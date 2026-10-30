---
name: add-products
description: Add products to a store from photos and a few details (category, price, sizes, colors). Writes a catchy name and description, cleans up the photos, uploads everything and publishes. Use when the user shares product photos or asks to add, list or upload products.
argument-hint: "[store short name, e.g. libaas]"
---

# Add products

The user gives photos plus details. You do the rest: naming, descriptions, image cleanup, upload, verification.

## 1. Collect the details

For each product the user should give: photo(s), category, price, sizes, colors. Optional: sale price, stock, fabric, notes, draft vs published.

- Store: use the argument, else `libaas` if it is the only store. Check with Neon `run_sql` on project `crimson-unit-18844874` (`select slug, name, currency from tenants`; categories: `select id, title from categories where tenant_id = <id>`).
- A new category also needs a square picture for the home page's "Shop by category" tiles. Pad the product's front mannequin shot to 1000x1000 with sharp, using `.resize(800, 1000).extend({ left: 100, right: 100, extendWith: 'copy' })`. Upload it to `media` and set it as the category's `image`.
- Map the category to an existing one when it obviously matches ("casual dresses" → `Casual`). Ask before creating a new category only when no reasonable match exists.
- Price is in the store's currency (Libaas: AED). Default status `published` unless the user says draft.
- Ask only for details that are missing and cannot be inferred (price, sizes, colors). Do not ask about names or descriptions — write them.

## 2. Write the copy

Look at each photo closely before writing.

- **Title**: 2–4 words, evocative + garment type, e.g. "Lilac Whisper Embroidered Suit", "Midnight Rose Embroidered Suit". Must not clash with existing product titles in the store.
- **Description**: 3 short paragraphs separated by a blank line (`\n\n` in JSON).
  1. A catchy hook and what the outfit is.
  2. The details you can actually see (embroidery, neckline, borders, lace, buttons, cut).
  3. When to wear it, and the colors/sizes it comes in.
  Describe only what is visible or given. No made-up fabric claims.
- **Attributes**: Style, Embroidery, Sleeves, Pieces, plus Fabric if the user gave it.
- **Colors**: give each a hex swatch (Black `#111111`, White `#FFFFFF`; for a color shown in the photo, sample its shade).

## 3. Prepare the photos

Work in the scratchpad directory, one folder per batch. For each photo:

1. Read it and decide a crop box that removes other shops' signs or logos, watermarks, Instagram carousel dots/arrows and phone UI.
2. Run:
   ```
   node .claude/skills/add-products/prepare-image.mjs <input> <batch>/<slug>.jpg [left top width height]
   ```
3. Read the output to confirm the garment is fully in frame and nothing unwanted remains. Re-crop if needed.

### Mannequin shots from several angles

Generate these for every product unless the user says not to. [scripts/generate-angles.ts](../../../scripts/generate-angles.ts) first cuts the outfit out of the photo, then puts it on a female mannequin in a studio:

```
npm run generate:angles -- <batch>/<slug>.jpg <batch>/angles --notes "<details>"
```

- **Provider:** Cloudflare Workers AI (FLUX.2 klein 4B) is the default and free, up to about 25–30 images per day. It uses `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_AI_TOKEN`, or else `CLOUDFLARE_API_TOKEN`. The token needs **Account → Workers AI** permission. A 401 or 403 error means that permission is missing. `IMAGE_PROVIDER=gemini` switches to Gemini, which is paid: its free tier allows zero images.
- **`--notes` matters most.** Describe the outfit precisely, and start with "Women's outfit." Name every embroidered area and say where it is ("front only", "side slits"). Say which parts are plain, especially trousers ("completely PLAIN trousers with NO embroidery"). The model copies front embroidery onto backs and trousers unless told not to.
- **Model instead of mannequin:** when the photo shows a woman wearing the outfit, add `--subject`. The same woman is then shown from each view, with no cut-out step. Reject a shot if her face or build changes noticeably, as well as for the reasons below.
- **Views:** front, three-quarter and back by default. Use `--views front,back` to redo only some views. Each run also remakes the cut-out.
- **Review every shot.** Build a sheet: `node .claude/skills/add-products/contact-sheet.mjs <batch>/angles/sheet.jpg <original> <front> <three-quarter> <back>`. Read the sheet and compare each shot with the original. Reject a shot if any of these apply:
  - The color has changed.
  - Embroidery has been added or moved, for example front embroidery on the back or on the trousers.
  - There are extra panels or bands.
  - The mannequin looks male.
  - The garment is cut off.
- Retry a rejected view once with sharper notes. If it fails again, drop that view rather than publish a wrong picture.
- **Image order in `products.json`:** the real photo first, then front, three-quarter and back. Alt text: "<Title> on a mannequin, <view> view".
- If generation fails (quota or permissions), publish with the cleaned photos and tell the user why the angle shots are missing.

### Photos per color

When a product has more than one color, give each color other than the photographed one its own photo. The store shows it first when the shopper picks that color. Generate them from the cleaned photo:

```
npm run generate:angles -- <batch>/<slug>.jpg <batch>/colors --recolor "Lilac:#9b7fb0,Green:#b5b56e"
```

Review them on a contact sheet like the angle shots. Reject a shot if the embroidery or cut changed. In `products.json`, set each color's `image` (`{ "path", "alt" }`); the photographed color can use the real photo.

## 4. Upload

Write `<batch>/products.json` using the format in the header comment of [scripts/add-products.ts](../../../scripts/add-products.ts). Image paths are relative to the JSON file. The first image is the main photo.

```
npm run add:products -- <batch>/products.json
```

This writes to the live store (production database and bucket from `.env.local`). Re-running is safe: titles that already exist are skipped. To replace an existing product's images, run it with `UPDATE_IMAGES=1` and a file listing that product's title, price and new images; nothing else about the product changes. For any other change to an existing product, use the admin panel or ask before you update it in the database.

## 5. Verify and report

Check the result with Neon `run_sql`:

```sql
select p.id, p.title, p.price, p.status, c.title category,
  (select string_agg(value, ',') from products_sizes s where s._parent_id = p.id) sizes,
  (select string_agg(name, ',') from products_colors c2 where c2._parent_id = p.id) colors,
  (select count(*) from products_rels r where r.parent_id = p.id and r.media_id is not null) images
from products p left join categories c on c.id = p.category_id
where p.title in (...)
```

Report a short table (ID, title, price, sizes, colors, images), the `/products/<slug>` links, and whether angle shots were generated.
