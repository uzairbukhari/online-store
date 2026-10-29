import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products_colors" ADD COLUMN "image_id" integer;
  ALTER TABLE "products_colors" ADD CONSTRAINT "products_colors_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "products_colors_image_idx" ON "products_colors" USING btree ("image_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products_colors" DROP CONSTRAINT "products_colors_image_id_media_id_fk";
  
  DROP INDEX "products_colors_image_idx";
  ALTER TABLE "products_colors" DROP COLUMN "image_id";`)
}
