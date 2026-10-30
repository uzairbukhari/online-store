import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_tenants_socials_platform" AS ENUM('instagram', 'tiktok', 'facebook', 'youtube', 'whatsapp', 'x', 'pinterest', 'snapchat');
  CREATE TYPE "public"."enum_tenants_preset" AS ENUM('aurora', 'noir', 'editorial', 'classic');
  CREATE TYPE "public"."enum_tenants_surface" AS ENUM('solid', 'glass');
  CREATE TYPE "public"."enum_tenants_header_style" AS ENUM('solid', 'floating', 'minimal');
  CREATE TYPE "public"."enum_tenants_button_style" AS ENUM('solid', 'gradient', 'outline');
  CREATE TYPE "public"."enum_tenants_card_style" AS ENUM('minimal', 'lift', 'glass');
  CREATE TYPE "public"."enum_tenants_motion" AS ENUM('none', 'subtle', 'rich');
  CREATE TYPE "public"."enum_pages_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__pages_v_blocks_hero_layout" AS ENUM('full', 'split');
  CREATE TYPE "public"."enum__pages_v_blocks_hero_height" AS ENUM('medium', 'tall', 'screen');
  CREATE TYPE "public"."enum__pages_v_blocks_hero_overlay" AS ENUM('none', 'light', 'medium', 'dark', 'fade');
  CREATE TYPE "public"."enum__pages_v_blocks_hero_align" AS ENUM('left', 'center');
  CREATE TYPE "public"."enum__pages_v_blocks_banner_style" AS ENUM('accent', 'primary', 'subtle');
  CREATE TYPE "public"."enum__pages_v_blocks_features_items_icon" AS ENUM('truck', 'cash', 'return', 'star', 'shield', 'sparkle', 'heart', 'chat');
  CREATE TYPE "public"."enum__pages_v_blocks_product_grid_columns" AS ENUM('2', '3', '4');
  CREATE TYPE "public"."enum__pages_v_blocks_promo_image_side" AS ENUM('left', 'right');
  CREATE TYPE "public"."enum__pages_v_blocks_promo_tone" AS ENUM('plain', 'tint', 'dark');
  CREATE TYPE "public"."enum__pages_v_version_status" AS ENUM('draft', 'published');
  ALTER TYPE "public"."enum_tenants_heading_font" ADD VALUE 'Manrope' BEFORE 'Lora';
  ALTER TYPE "public"."enum_tenants_heading_font" ADD VALUE 'Outfit' BEFORE 'Lora';
  ALTER TYPE "public"."enum_tenants_heading_font" ADD VALUE 'Sora' BEFORE 'Lora';
  ALTER TYPE "public"."enum_tenants_heading_font" ADD VALUE 'Space Grotesk' BEFORE 'Lora';
  ALTER TYPE "public"."enum_tenants_heading_font" ADD VALUE 'Syne' BEFORE 'Lora';
  ALTER TYPE "public"."enum_tenants_heading_font" ADD VALUE 'Unbounded' BEFORE 'Lora';
  ALTER TYPE "public"."enum_tenants_heading_font" ADD VALUE 'Fraunces' BEFORE 'Playfair Display';
  ALTER TYPE "public"."enum_tenants_heading_font" ADD VALUE 'Bodoni Moda' BEFORE 'Cormorant Garamond';
  ALTER TYPE "public"."enum_tenants_body_font" ADD VALUE 'Manrope' BEFORE 'Lora';
  ALTER TYPE "public"."enum_tenants_body_font" ADD VALUE 'Outfit' BEFORE 'Lora';
  ALTER TYPE "public"."enum_tenants_body_font" ADD VALUE 'Sora' BEFORE 'Lora';
  ALTER TYPE "public"."enum_tenants_body_font" ADD VALUE 'Space Grotesk' BEFORE 'Lora';
  ALTER TYPE "public"."enum_tenants_body_font" ADD VALUE 'Syne' BEFORE 'Lora';
  ALTER TYPE "public"."enum_tenants_body_font" ADD VALUE 'Unbounded' BEFORE 'Lora';
  ALTER TYPE "public"."enum_tenants_body_font" ADD VALUE 'Fraunces' BEFORE 'Playfair Display';
  ALTER TYPE "public"."enum_tenants_body_font" ADD VALUE 'Bodoni Moda' BEFORE 'Cormorant Garamond';
  CREATE TABLE "tenants_socials" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"platform" "enum_tenants_socials_platform" NOT NULL,
  	"url" varchar NOT NULL
  );
  
  CREATE TABLE "_pages_v_blocks_hero" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"eyebrow" varchar,
  	"heading" varchar,
  	"subheading" varchar,
  	"image_id" integer,
  	"layout" "enum__pages_v_blocks_hero_layout" DEFAULT 'full',
  	"height" "enum__pages_v_blocks_hero_height" DEFAULT 'tall',
  	"overlay" "enum__pages_v_blocks_hero_overlay" DEFAULT 'medium',
  	"align" "enum__pages_v_blocks_hero_align" DEFAULT 'left',
  	"cta_label" varchar DEFAULT 'Shop now',
  	"cta_href" varchar DEFAULT '/products',
  	"secondary_label" varchar,
  	"secondary_href" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_banner" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"text" varchar,
  	"href" varchar,
  	"style" "enum__pages_v_blocks_banner_style" DEFAULT 'accent',
  	"marquee" boolean DEFAULT false,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_features_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"icon" "enum__pages_v_blocks_features_items_icon" DEFAULT 'sparkle',
  	"title" varchar,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_features" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_category_list" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar DEFAULT 'Shop by category',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_product_grid" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"category_id" integer,
  	"featured_only" boolean DEFAULT false,
  	"limit" numeric DEFAULT 8,
  	"columns" "enum__pages_v_blocks_product_grid_columns" DEFAULT '4',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_promo" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"eyebrow" varchar,
  	"heading" varchar,
  	"body" varchar,
  	"cta_label" varchar DEFAULT 'Shop now',
  	"cta_href" varchar DEFAULT '/products',
  	"image_side" "enum__pages_v_blocks_promo_image_side" DEFAULT 'left',
  	"tone" "enum__pages_v_blocks_promo_tone" DEFAULT 'tint',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_testimonials_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"quote" varchar,
  	"name" varchar,
  	"location" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_testimonials" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar DEFAULT 'Loved by our customers',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_text" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"body" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_tenant_id" integer,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__pages_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  ALTER TABLE "pages_blocks_hero" ALTER COLUMN "heading" DROP NOT NULL;
  ALTER TABLE "pages_blocks_banner" ALTER COLUMN "text" DROP NOT NULL;
  ALTER TABLE "pages_blocks_features_items" ALTER COLUMN "title" DROP NOT NULL;
  ALTER TABLE "pages_blocks_promo" ALTER COLUMN "image_id" DROP NOT NULL;
  ALTER TABLE "pages_blocks_promo" ALTER COLUMN "heading" DROP NOT NULL;
  ALTER TABLE "pages_blocks_testimonials_items" ALTER COLUMN "quote" DROP NOT NULL;
  ALTER TABLE "pages_blocks_testimonials_items" ALTER COLUMN "name" DROP NOT NULL;
  ALTER TABLE "pages_blocks_text" ALTER COLUMN "body" DROP NOT NULL;
  ALTER TABLE "pages" ALTER COLUMN "title" DROP NOT NULL;
  ALTER TABLE "tenants" ADD COLUMN "announcement" varchar;
  ALTER TABLE "tenants" ADD COLUMN "announcement_href" varchar;
  ALTER TABLE "tenants" ADD COLUMN "preset" "enum_tenants_preset" DEFAULT 'classic';
  ALTER TABLE "tenants" ADD COLUMN "surface" "enum_tenants_surface" DEFAULT 'solid';
  ALTER TABLE "tenants" ADD COLUMN "header_style" "enum_tenants_header_style" DEFAULT 'solid';
  ALTER TABLE "tenants" ADD COLUMN "button_style" "enum_tenants_button_style" DEFAULT 'solid';
  ALTER TABLE "tenants" ADD COLUMN "card_style" "enum_tenants_card_style" DEFAULT 'minimal';
  ALTER TABLE "tenants" ADD COLUMN "motion" "enum_tenants_motion" DEFAULT 'subtle';
  ALTER TABLE "tenants" ADD COLUMN "whatsapp_button" boolean DEFAULT false;
  ALTER TABLE "tenants" ADD COLUMN "whatsapp_number" varchar;
  ALTER TABLE "tenants" ADD COLUMN "whatsapp_message" varchar DEFAULT 'Hi! I have a question about your products.';
  ALTER TABLE "pages_blocks_banner" ADD COLUMN "marquee" boolean DEFAULT false;
  ALTER TABLE "pages" ADD COLUMN "_status" "enum_pages_status" DEFAULT 'draft';
  ALTER TABLE "tenants_socials" ADD CONSTRAINT "tenants_socials_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_hero" ADD CONSTRAINT "_pages_v_blocks_hero_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_hero" ADD CONSTRAINT "_pages_v_blocks_hero_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_banner" ADD CONSTRAINT "_pages_v_blocks_banner_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_features_items" ADD CONSTRAINT "_pages_v_blocks_features_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_features"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_features" ADD CONSTRAINT "_pages_v_blocks_features_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_category_list" ADD CONSTRAINT "_pages_v_blocks_category_list_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_product_grid" ADD CONSTRAINT "_pages_v_blocks_product_grid_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_product_grid" ADD CONSTRAINT "_pages_v_blocks_product_grid_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_promo" ADD CONSTRAINT "_pages_v_blocks_promo_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_promo" ADD CONSTRAINT "_pages_v_blocks_promo_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_testimonials_items" ADD CONSTRAINT "_pages_v_blocks_testimonials_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_testimonials"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_testimonials" ADD CONSTRAINT "_pages_v_blocks_testimonials_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_text" ADD CONSTRAINT "_pages_v_blocks_text_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v" ADD CONSTRAINT "_pages_v_parent_id_pages_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v" ADD CONSTRAINT "_pages_v_version_tenant_id_tenants_id_fk" FOREIGN KEY ("version_tenant_id") REFERENCES "public"."tenants"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "tenants_socials_order_idx" ON "tenants_socials" USING btree ("_order");
  CREATE INDEX "tenants_socials_parent_id_idx" ON "tenants_socials" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_hero_order_idx" ON "_pages_v_blocks_hero" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_hero_parent_id_idx" ON "_pages_v_blocks_hero" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_hero_path_idx" ON "_pages_v_blocks_hero" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_hero_image_idx" ON "_pages_v_blocks_hero" USING btree ("image_id");
  CREATE INDEX "_pages_v_blocks_banner_order_idx" ON "_pages_v_blocks_banner" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_banner_parent_id_idx" ON "_pages_v_blocks_banner" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_banner_path_idx" ON "_pages_v_blocks_banner" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_features_items_order_idx" ON "_pages_v_blocks_features_items" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_features_items_parent_id_idx" ON "_pages_v_blocks_features_items" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_features_order_idx" ON "_pages_v_blocks_features" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_features_parent_id_idx" ON "_pages_v_blocks_features" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_features_path_idx" ON "_pages_v_blocks_features" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_category_list_order_idx" ON "_pages_v_blocks_category_list" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_category_list_parent_id_idx" ON "_pages_v_blocks_category_list" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_category_list_path_idx" ON "_pages_v_blocks_category_list" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_product_grid_order_idx" ON "_pages_v_blocks_product_grid" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_product_grid_parent_id_idx" ON "_pages_v_blocks_product_grid" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_product_grid_path_idx" ON "_pages_v_blocks_product_grid" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_product_grid_category_idx" ON "_pages_v_blocks_product_grid" USING btree ("category_id");
  CREATE INDEX "_pages_v_blocks_promo_order_idx" ON "_pages_v_blocks_promo" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_promo_parent_id_idx" ON "_pages_v_blocks_promo" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_promo_path_idx" ON "_pages_v_blocks_promo" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_promo_image_idx" ON "_pages_v_blocks_promo" USING btree ("image_id");
  CREATE INDEX "_pages_v_blocks_testimonials_items_order_idx" ON "_pages_v_blocks_testimonials_items" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_testimonials_items_parent_id_idx" ON "_pages_v_blocks_testimonials_items" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_testimonials_order_idx" ON "_pages_v_blocks_testimonials" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_testimonials_parent_id_idx" ON "_pages_v_blocks_testimonials" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_testimonials_path_idx" ON "_pages_v_blocks_testimonials" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_text_order_idx" ON "_pages_v_blocks_text" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_text_parent_id_idx" ON "_pages_v_blocks_text" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_text_path_idx" ON "_pages_v_blocks_text" USING btree ("_path");
  CREATE INDEX "_pages_v_parent_idx" ON "_pages_v" USING btree ("parent_id");
  CREATE INDEX "_pages_v_version_version_tenant_idx" ON "_pages_v" USING btree ("version_tenant_id");
  CREATE INDEX "_pages_v_version_version_slug_idx" ON "_pages_v" USING btree ("version_slug");
  CREATE INDEX "_pages_v_version_version_updated_at_idx" ON "_pages_v" USING btree ("version_updated_at");
  CREATE INDEX "_pages_v_version_version_created_at_idx" ON "_pages_v" USING btree ("version_created_at");
  CREATE INDEX "_pages_v_version_version__status_idx" ON "_pages_v" USING btree ("version__status");
  CREATE INDEX "_pages_v_created_at_idx" ON "_pages_v" USING btree ("created_at");
  CREATE INDEX "_pages_v_updated_at_idx" ON "_pages_v" USING btree ("updated_at");
  CREATE INDEX "_pages_v_latest_idx" ON "_pages_v" USING btree ("latest");
  CREATE INDEX "_pages_v_autosave_idx" ON "_pages_v" USING btree ("autosave");
  CREATE INDEX "pages__status_idx" ON "pages" USING btree ("_status");`)

  // Pages that existed before drafts were live, so keep them published.
  await db.execute(sql`UPDATE "pages" SET "_status" = 'published';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "tenants_socials" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_blocks_hero" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_blocks_banner" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_blocks_features_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_blocks_features" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_blocks_category_list" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_blocks_product_grid" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_blocks_promo" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_blocks_testimonials_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_blocks_testimonials" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_blocks_text" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "tenants_socials" CASCADE;
  DROP TABLE "_pages_v_blocks_hero" CASCADE;
  DROP TABLE "_pages_v_blocks_banner" CASCADE;
  DROP TABLE "_pages_v_blocks_features_items" CASCADE;
  DROP TABLE "_pages_v_blocks_features" CASCADE;
  DROP TABLE "_pages_v_blocks_category_list" CASCADE;
  DROP TABLE "_pages_v_blocks_product_grid" CASCADE;
  DROP TABLE "_pages_v_blocks_promo" CASCADE;
  DROP TABLE "_pages_v_blocks_testimonials_items" CASCADE;
  DROP TABLE "_pages_v_blocks_testimonials" CASCADE;
  DROP TABLE "_pages_v_blocks_text" CASCADE;
  DROP TABLE "_pages_v" CASCADE;
  ALTER TABLE "tenants" ALTER COLUMN "heading_font" SET DATA TYPE text;
  ALTER TABLE "tenants" ALTER COLUMN "heading_font" SET DEFAULT 'Playfair Display'::text;
  DROP TYPE "public"."enum_tenants_heading_font";
  CREATE TYPE "public"."enum_tenants_heading_font" AS ENUM('Inter', 'DM Sans', 'Poppins', 'Montserrat', 'Lora', 'Playfair Display', 'Cormorant Garamond');
  ALTER TABLE "tenants" ALTER COLUMN "heading_font" SET DEFAULT 'Playfair Display'::"public"."enum_tenants_heading_font";
  ALTER TABLE "tenants" ALTER COLUMN "heading_font" SET DATA TYPE "public"."enum_tenants_heading_font" USING "heading_font"::"public"."enum_tenants_heading_font";
  ALTER TABLE "tenants" ALTER COLUMN "body_font" SET DATA TYPE text;
  ALTER TABLE "tenants" ALTER COLUMN "body_font" SET DEFAULT 'Inter'::text;
  DROP TYPE "public"."enum_tenants_body_font";
  CREATE TYPE "public"."enum_tenants_body_font" AS ENUM('Inter', 'DM Sans', 'Poppins', 'Montserrat', 'Lora', 'Playfair Display', 'Cormorant Garamond');
  ALTER TABLE "tenants" ALTER COLUMN "body_font" SET DEFAULT 'Inter'::"public"."enum_tenants_body_font";
  ALTER TABLE "tenants" ALTER COLUMN "body_font" SET DATA TYPE "public"."enum_tenants_body_font" USING "body_font"::"public"."enum_tenants_body_font";
  DROP INDEX "pages__status_idx";
  ALTER TABLE "pages_blocks_hero" ALTER COLUMN "heading" SET NOT NULL;
  ALTER TABLE "pages_blocks_banner" ALTER COLUMN "text" SET NOT NULL;
  ALTER TABLE "pages_blocks_features_items" ALTER COLUMN "title" SET NOT NULL;
  ALTER TABLE "pages_blocks_promo" ALTER COLUMN "image_id" SET NOT NULL;
  ALTER TABLE "pages_blocks_promo" ALTER COLUMN "heading" SET NOT NULL;
  ALTER TABLE "pages_blocks_testimonials_items" ALTER COLUMN "quote" SET NOT NULL;
  ALTER TABLE "pages_blocks_testimonials_items" ALTER COLUMN "name" SET NOT NULL;
  ALTER TABLE "pages_blocks_text" ALTER COLUMN "body" SET NOT NULL;
  ALTER TABLE "pages" ALTER COLUMN "title" SET NOT NULL;
  ALTER TABLE "tenants" DROP COLUMN "announcement";
  ALTER TABLE "tenants" DROP COLUMN "announcement_href";
  ALTER TABLE "tenants" DROP COLUMN "preset";
  ALTER TABLE "tenants" DROP COLUMN "surface";
  ALTER TABLE "tenants" DROP COLUMN "header_style";
  ALTER TABLE "tenants" DROP COLUMN "button_style";
  ALTER TABLE "tenants" DROP COLUMN "card_style";
  ALTER TABLE "tenants" DROP COLUMN "motion";
  ALTER TABLE "tenants" DROP COLUMN "whatsapp_button";
  ALTER TABLE "tenants" DROP COLUMN "whatsapp_number";
  ALTER TABLE "tenants" DROP COLUMN "whatsapp_message";
  ALTER TABLE "pages_blocks_banner" DROP COLUMN "marquee";
  ALTER TABLE "pages" DROP COLUMN "_status";
  DROP TYPE "public"."enum_tenants_socials_platform";
  DROP TYPE "public"."enum_tenants_preset";
  DROP TYPE "public"."enum_tenants_surface";
  DROP TYPE "public"."enum_tenants_header_style";
  DROP TYPE "public"."enum_tenants_button_style";
  DROP TYPE "public"."enum_tenants_card_style";
  DROP TYPE "public"."enum_tenants_motion";
  DROP TYPE "public"."enum_pages_status";
  DROP TYPE "public"."enum__pages_v_blocks_hero_layout";
  DROP TYPE "public"."enum__pages_v_blocks_hero_height";
  DROP TYPE "public"."enum__pages_v_blocks_hero_overlay";
  DROP TYPE "public"."enum__pages_v_blocks_hero_align";
  DROP TYPE "public"."enum__pages_v_blocks_banner_style";
  DROP TYPE "public"."enum__pages_v_blocks_features_items_icon";
  DROP TYPE "public"."enum__pages_v_blocks_product_grid_columns";
  DROP TYPE "public"."enum__pages_v_blocks_promo_image_side";
  DROP TYPE "public"."enum__pages_v_blocks_promo_tone";
  DROP TYPE "public"."enum__pages_v_version_status";`)
}
