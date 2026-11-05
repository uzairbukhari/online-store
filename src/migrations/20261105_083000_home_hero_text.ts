import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "tenants" ADD COLUMN "home_hero_eyebrow" varchar;
  ALTER TABLE "tenants" ADD COLUMN "home_hero_heading" varchar;
  ALTER TABLE "tenants" ADD COLUMN "home_hero_subheading" varchar;
  ALTER TABLE "tenants" ADD COLUMN "home_hero_cta_label" varchar;
  ALTER TABLE "tenants" ADD COLUMN "home_hero_secondary_label" varchar;
  -- Start each store with the text its home page hero shows today, so the new boxes are pre-filled.
  UPDATE "tenants" t SET
    "home_hero_eyebrow" = h."eyebrow",
    "home_hero_heading" = h."heading",
    "home_hero_subheading" = h."subheading",
    "home_hero_cta_label" = h."cta_label",
    "home_hero_secondary_label" = h."secondary_label"
  FROM (
    SELECT DISTINCT ON (p."tenant_id") p."tenant_id", b."eyebrow", b."heading", b."subheading", b."cta_label", b."secondary_label"
    FROM "pages_blocks_hero" b
    JOIN "pages" p ON b."_parent_id" = p."id"
    WHERE p."slug" = 'home'
    ORDER BY p."tenant_id", b."_order"
  ) h
  WHERE h."tenant_id" = t."id";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "tenants" DROP COLUMN "home_hero_eyebrow";
  ALTER TABLE "tenants" DROP COLUMN "home_hero_heading";
  ALTER TABLE "tenants" DROP COLUMN "home_hero_subheading";
  ALTER TABLE "tenants" DROP COLUMN "home_hero_cta_label";
  ALTER TABLE "tenants" DROP COLUMN "home_hero_secondary_label";`)
}
