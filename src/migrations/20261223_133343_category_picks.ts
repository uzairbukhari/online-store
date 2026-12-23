import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "pages_blocks_category_list_picks" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"category_id" integer,
  	"label" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_category_list_picks" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"category_id" integer,
  	"label" varchar,
  	"_uuid" varchar
  );
  
  ALTER TABLE "pages_blocks_category_list_picks" ADD CONSTRAINT "pages_blocks_category_list_picks_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_category_list_picks" ADD CONSTRAINT "pages_blocks_category_list_picks_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_category_list"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_category_list_picks" ADD CONSTRAINT "_pages_v_blocks_category_list_picks_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_category_list_picks" ADD CONSTRAINT "_pages_v_blocks_category_list_picks_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_category_list"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_blocks_category_list_picks_order_idx" ON "pages_blocks_category_list_picks" USING btree ("_order");
  CREATE INDEX "pages_blocks_category_list_picks_parent_id_idx" ON "pages_blocks_category_list_picks" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_category_list_picks_category_idx" ON "pages_blocks_category_list_picks" USING btree ("category_id");
  CREATE INDEX "_pages_v_blocks_category_list_picks_order_idx" ON "_pages_v_blocks_category_list_picks" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_category_list_picks_parent_id_idx" ON "_pages_v_blocks_category_list_picks" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_category_list_picks_category_idx" ON "_pages_v_blocks_category_list_picks" USING btree ("category_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "pages_blocks_category_list_picks" CASCADE;
  DROP TABLE "_pages_v_blocks_category_list_picks" CASCADE;`)
}
