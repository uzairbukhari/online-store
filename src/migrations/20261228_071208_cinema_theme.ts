import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_tenants_preset" ADD VALUE 'cinema' BEFORE 'editorial';
  ALTER TYPE "public"."enum_tenants_heading_font" ADD VALUE 'Antonio';
  ALTER TYPE "public"."enum_tenants_body_font" ADD VALUE 'Antonio';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "tenants" ALTER COLUMN "preset" SET DATA TYPE text;
  ALTER TABLE "tenants" ALTER COLUMN "preset" SET DEFAULT 'classic'::text;
  DROP TYPE "public"."enum_tenants_preset";
  CREATE TYPE "public"."enum_tenants_preset" AS ENUM('aurora', 'noir', 'studio', 'editorial', 'classic');
  ALTER TABLE "tenants" ALTER COLUMN "preset" SET DEFAULT 'classic'::"public"."enum_tenants_preset";
  ALTER TABLE "tenants" ALTER COLUMN "preset" SET DATA TYPE "public"."enum_tenants_preset" USING "preset"::"public"."enum_tenants_preset";
  ALTER TABLE "tenants" ALTER COLUMN "heading_font" SET DATA TYPE text;
  ALTER TABLE "tenants" ALTER COLUMN "heading_font" SET DEFAULT 'Playfair Display'::text;
  DROP TYPE "public"."enum_tenants_heading_font";
  CREATE TYPE "public"."enum_tenants_heading_font" AS ENUM('Inter', 'DM Sans', 'Poppins', 'Montserrat', 'Manrope', 'Outfit', 'Sora', 'Space Grotesk', 'Syne', 'Unbounded', 'Lora', 'Fraunces', 'Playfair Display', 'Bodoni Moda', 'Cormorant Garamond', 'Switzer');
  ALTER TABLE "tenants" ALTER COLUMN "heading_font" SET DEFAULT 'Playfair Display'::"public"."enum_tenants_heading_font";
  ALTER TABLE "tenants" ALTER COLUMN "heading_font" SET DATA TYPE "public"."enum_tenants_heading_font" USING "heading_font"::"public"."enum_tenants_heading_font";
  ALTER TABLE "tenants" ALTER COLUMN "body_font" SET DATA TYPE text;
  ALTER TABLE "tenants" ALTER COLUMN "body_font" SET DEFAULT 'Inter'::text;
  DROP TYPE "public"."enum_tenants_body_font";
  CREATE TYPE "public"."enum_tenants_body_font" AS ENUM('Inter', 'DM Sans', 'Poppins', 'Montserrat', 'Manrope', 'Outfit', 'Sora', 'Space Grotesk', 'Syne', 'Unbounded', 'Lora', 'Fraunces', 'Playfair Display', 'Bodoni Moda', 'Cormorant Garamond', 'Switzer');
  ALTER TABLE "tenants" ALTER COLUMN "body_font" SET DEFAULT 'Inter'::"public"."enum_tenants_body_font";
  ALTER TABLE "tenants" ALTER COLUMN "body_font" SET DATA TYPE "public"."enum_tenants_body_font" USING "body_font"::"public"."enum_tenants_body_font";`)
}
