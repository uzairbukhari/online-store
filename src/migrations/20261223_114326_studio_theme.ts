import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pages_blocks_category_list_layout" AS ENUM('tiles', 'list');
  CREATE TYPE "public"."enum_pages_blocks_product_grid_layout" AS ENUM('grid', 'carousel');
  CREATE TYPE "public"."enum__pages_v_blocks_category_list_layout" AS ENUM('tiles', 'list');
  CREATE TYPE "public"."enum__pages_v_blocks_product_grid_layout" AS ENUM('grid', 'carousel');
  ALTER TYPE "public"."enum_tenants_preset" ADD VALUE 'studio' BEFORE 'editorial';
  ALTER TYPE "public"."enum_tenants_heading_font" ADD VALUE 'Switzer';
  ALTER TYPE "public"."enum_tenants_body_font" ADD VALUE 'Switzer';
  ALTER TYPE "public"."enum_tenants_header_style" ADD VALUE 'overlay';
  CREATE TABLE "pages_blocks_statement" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "pages_blocks_stats_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"value" varchar,
  	"label" varchar
  );
  
  CREATE TABLE "pages_blocks_stats" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "pages_blocks_faq_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"question" varchar,
  	"answer" varchar
  );
  
  CREATE TABLE "pages_blocks_faq" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar DEFAULT 'Questions',
  	"intro" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_statement" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"text" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_stats_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"value" varchar,
  	"label" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_stats" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_faq_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"question" varchar,
  	"answer" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_faq" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar DEFAULT 'Questions',
  	"intro" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  ALTER TABLE "pages_blocks_category_list" ADD COLUMN "intro" varchar;
  ALTER TABLE "pages_blocks_category_list" ADD COLUMN "layout" "enum_pages_blocks_category_list_layout" DEFAULT 'tiles';
  ALTER TABLE "pages_blocks_product_grid" ADD COLUMN "intro" varchar;
  ALTER TABLE "pages_blocks_product_grid" ADD COLUMN "layout" "enum_pages_blocks_product_grid_layout" DEFAULT 'grid';
  ALTER TABLE "pages_blocks_testimonials" ADD COLUMN "intro" varchar;
  ALTER TABLE "_pages_v_blocks_category_list" ADD COLUMN "intro" varchar;
  ALTER TABLE "_pages_v_blocks_category_list" ADD COLUMN "layout" "enum__pages_v_blocks_category_list_layout" DEFAULT 'tiles';
  ALTER TABLE "_pages_v_blocks_product_grid" ADD COLUMN "intro" varchar;
  ALTER TABLE "_pages_v_blocks_product_grid" ADD COLUMN "layout" "enum__pages_v_blocks_product_grid_layout" DEFAULT 'grid';
  ALTER TABLE "_pages_v_blocks_testimonials" ADD COLUMN "intro" varchar;
  ALTER TABLE "tenants" ADD COLUMN "opening_animation" boolean DEFAULT true;
  ALTER TABLE "tenants" ADD COLUMN "footer_heading" varchar;
  ALTER TABLE "pages_blocks_statement" ADD CONSTRAINT "pages_blocks_statement_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_stats_items" ADD CONSTRAINT "pages_blocks_stats_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_stats"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_stats" ADD CONSTRAINT "pages_blocks_stats_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_faq_items" ADD CONSTRAINT "pages_blocks_faq_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_faq"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_faq" ADD CONSTRAINT "pages_blocks_faq_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_statement" ADD CONSTRAINT "_pages_v_blocks_statement_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_stats_items" ADD CONSTRAINT "_pages_v_blocks_stats_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_stats"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_stats" ADD CONSTRAINT "_pages_v_blocks_stats_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_faq_items" ADD CONSTRAINT "_pages_v_blocks_faq_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_faq"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_faq" ADD CONSTRAINT "_pages_v_blocks_faq_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_blocks_statement_order_idx" ON "pages_blocks_statement" USING btree ("_order");
  CREATE INDEX "pages_blocks_statement_parent_id_idx" ON "pages_blocks_statement" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_statement_path_idx" ON "pages_blocks_statement" USING btree ("_path");
  CREATE INDEX "pages_blocks_stats_items_order_idx" ON "pages_blocks_stats_items" USING btree ("_order");
  CREATE INDEX "pages_blocks_stats_items_parent_id_idx" ON "pages_blocks_stats_items" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_stats_order_idx" ON "pages_blocks_stats" USING btree ("_order");
  CREATE INDEX "pages_blocks_stats_parent_id_idx" ON "pages_blocks_stats" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_stats_path_idx" ON "pages_blocks_stats" USING btree ("_path");
  CREATE INDEX "pages_blocks_faq_items_order_idx" ON "pages_blocks_faq_items" USING btree ("_order");
  CREATE INDEX "pages_blocks_faq_items_parent_id_idx" ON "pages_blocks_faq_items" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_faq_order_idx" ON "pages_blocks_faq" USING btree ("_order");
  CREATE INDEX "pages_blocks_faq_parent_id_idx" ON "pages_blocks_faq" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_faq_path_idx" ON "pages_blocks_faq" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_statement_order_idx" ON "_pages_v_blocks_statement" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_statement_parent_id_idx" ON "_pages_v_blocks_statement" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_statement_path_idx" ON "_pages_v_blocks_statement" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_stats_items_order_idx" ON "_pages_v_blocks_stats_items" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_stats_items_parent_id_idx" ON "_pages_v_blocks_stats_items" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_stats_order_idx" ON "_pages_v_blocks_stats" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_stats_parent_id_idx" ON "_pages_v_blocks_stats" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_stats_path_idx" ON "_pages_v_blocks_stats" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_faq_items_order_idx" ON "_pages_v_blocks_faq_items" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_faq_items_parent_id_idx" ON "_pages_v_blocks_faq_items" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_faq_order_idx" ON "_pages_v_blocks_faq" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_faq_parent_id_idx" ON "_pages_v_blocks_faq" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_faq_path_idx" ON "_pages_v_blocks_faq" USING btree ("_path");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "pages_blocks_statement" CASCADE;
  DROP TABLE "pages_blocks_stats_items" CASCADE;
  DROP TABLE "pages_blocks_stats" CASCADE;
  DROP TABLE "pages_blocks_faq_items" CASCADE;
  DROP TABLE "pages_blocks_faq" CASCADE;
  DROP TABLE "_pages_v_blocks_statement" CASCADE;
  DROP TABLE "_pages_v_blocks_stats_items" CASCADE;
  DROP TABLE "_pages_v_blocks_stats" CASCADE;
  DROP TABLE "_pages_v_blocks_faq_items" CASCADE;
  DROP TABLE "_pages_v_blocks_faq" CASCADE;
  ALTER TABLE "tenants" ALTER COLUMN "preset" SET DATA TYPE text;
  ALTER TABLE "tenants" ALTER COLUMN "preset" SET DEFAULT 'classic'::text;
  DROP TYPE "public"."enum_tenants_preset";
  CREATE TYPE "public"."enum_tenants_preset" AS ENUM('aurora', 'noir', 'editorial', 'classic');
  ALTER TABLE "tenants" ALTER COLUMN "preset" SET DEFAULT 'classic'::"public"."enum_tenants_preset";
  ALTER TABLE "tenants" ALTER COLUMN "preset" SET DATA TYPE "public"."enum_tenants_preset" USING "preset"::"public"."enum_tenants_preset";
  ALTER TABLE "tenants" ALTER COLUMN "heading_font" SET DATA TYPE text;
  ALTER TABLE "tenants" ALTER COLUMN "heading_font" SET DEFAULT 'Playfair Display'::text;
  DROP TYPE "public"."enum_tenants_heading_font";
  CREATE TYPE "public"."enum_tenants_heading_font" AS ENUM('Inter', 'DM Sans', 'Poppins', 'Montserrat', 'Manrope', 'Outfit', 'Sora', 'Space Grotesk', 'Syne', 'Unbounded', 'Lora', 'Fraunces', 'Playfair Display', 'Bodoni Moda', 'Cormorant Garamond');
  ALTER TABLE "tenants" ALTER COLUMN "heading_font" SET DEFAULT 'Playfair Display'::"public"."enum_tenants_heading_font";
  ALTER TABLE "tenants" ALTER COLUMN "heading_font" SET DATA TYPE "public"."enum_tenants_heading_font" USING "heading_font"::"public"."enum_tenants_heading_font";
  ALTER TABLE "tenants" ALTER COLUMN "body_font" SET DATA TYPE text;
  ALTER TABLE "tenants" ALTER COLUMN "body_font" SET DEFAULT 'Inter'::text;
  DROP TYPE "public"."enum_tenants_body_font";
  CREATE TYPE "public"."enum_tenants_body_font" AS ENUM('Inter', 'DM Sans', 'Poppins', 'Montserrat', 'Manrope', 'Outfit', 'Sora', 'Space Grotesk', 'Syne', 'Unbounded', 'Lora', 'Fraunces', 'Playfair Display', 'Bodoni Moda', 'Cormorant Garamond');
  ALTER TABLE "tenants" ALTER COLUMN "body_font" SET DEFAULT 'Inter'::"public"."enum_tenants_body_font";
  ALTER TABLE "tenants" ALTER COLUMN "body_font" SET DATA TYPE "public"."enum_tenants_body_font" USING "body_font"::"public"."enum_tenants_body_font";
  ALTER TABLE "tenants" ALTER COLUMN "header_style" SET DATA TYPE text;
  ALTER TABLE "tenants" ALTER COLUMN "header_style" SET DEFAULT 'solid'::text;
  DROP TYPE "public"."enum_tenants_header_style";
  CREATE TYPE "public"."enum_tenants_header_style" AS ENUM('solid', 'floating', 'minimal');
  ALTER TABLE "tenants" ALTER COLUMN "header_style" SET DEFAULT 'solid'::"public"."enum_tenants_header_style";
  ALTER TABLE "tenants" ALTER COLUMN "header_style" SET DATA TYPE "public"."enum_tenants_header_style" USING "header_style"::"public"."enum_tenants_header_style";
  ALTER TABLE "pages_blocks_category_list" DROP COLUMN "intro";
  ALTER TABLE "pages_blocks_category_list" DROP COLUMN "layout";
  ALTER TABLE "pages_blocks_product_grid" DROP COLUMN "intro";
  ALTER TABLE "pages_blocks_product_grid" DROP COLUMN "layout";
  ALTER TABLE "pages_blocks_testimonials" DROP COLUMN "intro";
  ALTER TABLE "_pages_v_blocks_category_list" DROP COLUMN "intro";
  ALTER TABLE "_pages_v_blocks_category_list" DROP COLUMN "layout";
  ALTER TABLE "_pages_v_blocks_product_grid" DROP COLUMN "intro";
  ALTER TABLE "_pages_v_blocks_product_grid" DROP COLUMN "layout";
  ALTER TABLE "_pages_v_blocks_testimonials" DROP COLUMN "intro";
  ALTER TABLE "tenants" DROP COLUMN "opening_animation";
  ALTER TABLE "tenants" DROP COLUMN "footer_heading";
  DROP TYPE "public"."enum_pages_blocks_category_list_layout";
  DROP TYPE "public"."enum_pages_blocks_product_grid_layout";
  DROP TYPE "public"."enum__pages_v_blocks_category_list_layout";
  DROP TYPE "public"."enum__pages_v_blocks_product_grid_layout";`)
}
