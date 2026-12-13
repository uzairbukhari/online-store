import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_reviews_status" AS ENUM('approved', 'pending', 'hidden');
  CREATE TYPE "public"."enum_pages_blocks_testimonials_source" AS ENUM('featured', 'latest');
  CREATE TYPE "public"."enum_pages_blocks_testimonials_layout" AS ENUM('cards', 'row', 'spotlight');
  CREATE TYPE "public"."enum__pages_v_blocks_testimonials_source" AS ENUM('featured', 'latest');
  CREATE TYPE "public"."enum__pages_v_blocks_testimonials_layout" AS ENUM('cards', 'row', 'spotlight');
  CREATE TABLE "reviews" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"tenant_id" integer,
  	"customer_name" varchar NOT NULL,
  	"location" varchar,
  	"rating" numeric DEFAULT 5 NOT NULL,
  	"review_date" timestamp(3) with time zone,
  	"body" varchar NOT NULL,
  	"product_id" integer,
  	"status" "enum_reviews_status" DEFAULT 'approved' NOT NULL,
  	"featured" boolean DEFAULT false,
  	"verified_buyer" boolean DEFAULT false,
  	"sort_order" numeric DEFAULT 100,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "reviews_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  ALTER TABLE "pages_blocks_testimonials" ADD COLUMN "eyebrow" varchar;
  ALTER TABLE "pages_blocks_testimonials" ADD COLUMN "source" "enum_pages_blocks_testimonials_source" DEFAULT 'featured';
  ALTER TABLE "pages_blocks_testimonials" ADD COLUMN "layout" "enum_pages_blocks_testimonials_layout" DEFAULT 'cards';
  ALTER TABLE "pages_blocks_testimonials" ADD COLUMN "limit" numeric DEFAULT 6;
  ALTER TABLE "pages_blocks_testimonials" ADD COLUMN "show_summary" boolean DEFAULT true;
  ALTER TABLE "_pages_v_blocks_testimonials" ADD COLUMN "eyebrow" varchar;
  ALTER TABLE "_pages_v_blocks_testimonials" ADD COLUMN "source" "enum__pages_v_blocks_testimonials_source" DEFAULT 'featured';
  ALTER TABLE "_pages_v_blocks_testimonials" ADD COLUMN "layout" "enum__pages_v_blocks_testimonials_layout" DEFAULT 'cards';
  ALTER TABLE "_pages_v_blocks_testimonials" ADD COLUMN "limit" numeric DEFAULT 6;
  ALTER TABLE "_pages_v_blocks_testimonials" ADD COLUMN "show_summary" boolean DEFAULT true;
  ALTER TABLE "tenants" ADD COLUMN "reviews_on_product_pages" boolean DEFAULT true;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "reviews_id" integer;
  ALTER TABLE "reviews" ADD CONSTRAINT "reviews_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reviews" ADD CONSTRAINT "reviews_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reviews_rels" ADD CONSTRAINT "reviews_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."reviews"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reviews_rels" ADD CONSTRAINT "reviews_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "reviews_tenant_idx" ON "reviews" USING btree ("tenant_id");
  CREATE INDEX "reviews_product_idx" ON "reviews" USING btree ("product_id");
  CREATE INDEX "reviews_status_idx" ON "reviews" USING btree ("status");
  CREATE INDEX "reviews_updated_at_idx" ON "reviews" USING btree ("updated_at");
  CREATE INDEX "reviews_created_at_idx" ON "reviews" USING btree ("created_at");
  CREATE INDEX "reviews_rels_order_idx" ON "reviews_rels" USING btree ("order");
  CREATE INDEX "reviews_rels_parent_idx" ON "reviews_rels" USING btree ("parent_id");
  CREATE INDEX "reviews_rels_path_idx" ON "reviews_rels" USING btree ("path");
  CREATE INDEX "reviews_rels_media_id_idx" ON "reviews_rels" USING btree ("media_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_reviews_fk" FOREIGN KEY ("reviews_id") REFERENCES "public"."reviews"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_reviews_id_idx" ON "payload_locked_documents_rels" USING btree ("reviews_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "reviews" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "reviews_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "reviews" CASCADE;
  DROP TABLE "reviews_rels" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_reviews_fk";
  
  DROP INDEX "payload_locked_documents_rels_reviews_id_idx";
  ALTER TABLE "pages_blocks_testimonials" DROP COLUMN "eyebrow";
  ALTER TABLE "pages_blocks_testimonials" DROP COLUMN "source";
  ALTER TABLE "pages_blocks_testimonials" DROP COLUMN "layout";
  ALTER TABLE "pages_blocks_testimonials" DROP COLUMN "limit";
  ALTER TABLE "pages_blocks_testimonials" DROP COLUMN "show_summary";
  ALTER TABLE "_pages_v_blocks_testimonials" DROP COLUMN "eyebrow";
  ALTER TABLE "_pages_v_blocks_testimonials" DROP COLUMN "source";
  ALTER TABLE "_pages_v_blocks_testimonials" DROP COLUMN "layout";
  ALTER TABLE "_pages_v_blocks_testimonials" DROP COLUMN "limit";
  ALTER TABLE "_pages_v_blocks_testimonials" DROP COLUMN "show_summary";
  ALTER TABLE "tenants" DROP COLUMN "reviews_on_product_pages";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "reviews_id";
  DROP TYPE "public"."enum_reviews_status";
  DROP TYPE "public"."enum_pages_blocks_testimonials_source";
  DROP TYPE "public"."enum_pages_blocks_testimonials_layout";
  DROP TYPE "public"."enum__pages_v_blocks_testimonials_source";
  DROP TYPE "public"."enum__pages_v_blocks_testimonials_layout";`)
}
