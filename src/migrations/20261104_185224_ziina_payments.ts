import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_orders_payment_status" AS ENUM('not_required', 'awaiting_payment', 'paid', 'failed', 'refunded');
  ALTER TYPE "public"."enum_orders_payment_method" ADD VALUE 'ziina';
  ALTER TABLE "tenants" ADD COLUMN "ziina_enabled" boolean DEFAULT false;
  ALTER TABLE "tenants" ADD COLUMN "ziina_test_mode" boolean DEFAULT true;
  ALTER TABLE "tenants" ADD COLUMN "ziina_key_hint" varchar;
  ALTER TABLE "tenants" ADD COLUMN "ziina_api_key_encrypted" varchar;
  ALTER TABLE "tenants" ADD COLUMN "ziina_webhook_secret" varchar;
  ALTER TABLE "orders" ADD COLUMN "payment_status" "enum_orders_payment_status" DEFAULT 'not_required' NOT NULL;
  ALTER TABLE "orders" ADD COLUMN "ziina_payment_intent_id" varchar;
  ALTER TABLE "orders" ADD COLUMN "paid_at" timestamp(3) with time zone;
  CREATE INDEX "orders_payment_status_idx" ON "orders" USING btree ("payment_status");
  CREATE INDEX "orders_ziina_payment_intent_id_idx" ON "orders" USING btree ("ziina_payment_intent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "orders" ALTER COLUMN "payment_method" SET DATA TYPE text;
  ALTER TABLE "orders" ALTER COLUMN "payment_method" SET DEFAULT 'cod'::text;
  DROP TYPE "public"."enum_orders_payment_method";
  CREATE TYPE "public"."enum_orders_payment_method" AS ENUM('cod');
  ALTER TABLE "orders" ALTER COLUMN "payment_method" SET DEFAULT 'cod'::"public"."enum_orders_payment_method";
  ALTER TABLE "orders" ALTER COLUMN "payment_method" SET DATA TYPE "public"."enum_orders_payment_method" USING "payment_method"::"public"."enum_orders_payment_method";
  DROP INDEX "orders_payment_status_idx";
  DROP INDEX "orders_ziina_payment_intent_id_idx";
  ALTER TABLE "orders" DROP COLUMN "payment_status";
  ALTER TABLE "orders" DROP COLUMN "ziina_payment_intent_id";
  ALTER TABLE "orders" DROP COLUMN "paid_at";
  ALTER TABLE "tenants" DROP COLUMN "ziina_enabled";
  ALTER TABLE "tenants" DROP COLUMN "ziina_test_mode";
  ALTER TABLE "tenants" DROP COLUMN "ziina_key_hint";
  ALTER TABLE "tenants" DROP COLUMN "ziina_api_key_encrypted";
  ALTER TABLE "tenants" DROP COLUMN "ziina_webhook_secret";
  DROP TYPE "public"."enum_orders_payment_status";`)
}
