import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "tenants" ADD COLUMN "icon_id" integer;
  ALTER TABLE "tenants" ADD CONSTRAINT "tenants_icon_id_media_id_fk" FOREIGN KEY ("icon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "tenants_icon_idx" ON "tenants" USING btree ("icon_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "tenants" DROP CONSTRAINT "tenants_icon_id_media_id_fk";
  
  DROP INDEX "tenants_icon_idx";
  ALTER TABLE "tenants" DROP COLUMN "icon_id";`)
}
