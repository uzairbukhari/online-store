import { TenantField as TenantField_1d0591e3cf4f332c83a86da13a0de59a } from '@payloadcms/plugin-multi-tenant/client'
import { OrderSummary as OrderSummary_f18deac601d0d0e098930f0cb49fa367 } from '../../../components/admin/orders/OrderSummary'
import { StatusCell as StatusCell_82d45031ba630664b60abac07ecd5b29 } from '../../../components/admin/cells'
import { OrderMoneyCell as OrderMoneyCell_82d45031ba630664b60abac07ecd5b29 } from '../../../components/admin/cells'
import { AssignTenantFieldTrigger as AssignTenantFieldTrigger_1d0591e3cf4f332c83a86da13a0de59a } from '@payloadcms/plugin-multi-tenant/client'
import { GenerateWithAI as GenerateWithAI_45b9c32055f8db0f1b071eed980eac60 } from '../../../components/admin/products/GenerateWithAI'
import { ThumbCell as ThumbCell_82d45031ba630664b60abac07ecd5b29 } from '../../../components/admin/cells'
import { PriceCell as PriceCell_82d45031ba630664b60abac07ecd5b29 } from '../../../components/admin/cells'
import { PriceField as PriceField_f2128729126bccd0a97c308c05a8421a } from '../../../components/admin/PriceField'
import { StockCell as StockCell_82d45031ba630664b60abac07ecd5b29 } from '../../../components/admin/cells'
import { ColorField as ColorField_f18d715b9f5ea63091d1361f9c46fa22 } from '../../../components/admin/ColorField'
import { ProductPreview as ProductPreview_be0d60964e321f5bb19469780073a98e } from '../../../components/admin/products/ProductPreview'
import { ThemeStudio as ThemeStudio_f2dbf7a25573883a260d03ad61502f80 } from '../../../components/admin/ThemeStudio'
import { FontField as FontField_8437cec923735e02d50bb270f2d91060 } from '../../../components/admin/FontField'
import { ChoiceField as ChoiceField_051274f65577fc851d0f04baffb5cc50 } from '../../../components/admin/ChoiceField'
import { WatchTenantCollection as WatchTenantCollection_1d0591e3cf4f332c83a86da13a0de59a } from '@payloadcms/plugin-multi-tenant/client'
import { AdminIcon as AdminIcon_81fda60f3e3709e861f40982a767707d } from '../../../components/admin/Brand'
import { AdminLogo as AdminLogo_81fda60f3e3709e861f40982a767707d } from '../../../components/admin/Brand'
import { GoogleSignIn as GoogleSignIn_d89265836baef557dace4d150b5c9962 } from '../../../components/admin/GoogleSignIn'
import { LoginIntro as LoginIntro_7b77c0a8bf5649eadd846d28c5d927eb } from '../../../components/admin/LoginIntro'
import { TenantSelector as TenantSelector_d6d5f193a167989e2ee7d14202901e62 } from '@payloadcms/plugin-multi-tenant/rsc'
import { ViewStoreLink as ViewStoreLink_2055462c0954993d3ad2bf131578705e } from '../../../components/admin/ViewStoreLink'
import { TenantSelectionProvider as TenantSelectionProvider_d6d5f193a167989e2ee7d14202901e62 } from '@payloadcms/plugin-multi-tenant/rsc'
import { TodayDashboard as TodayDashboard_3369742f9c1391677944eeabcfb9feb4 } from '../../../components/admin/dashboard/TodayDashboard'
import { CollectionCards as CollectionCards_f9c02e79a4aed9a3924487c0cd4cafb1 } from '@payloadcms/next/rsc'
import { S3ClientUploadHandler as S3ClientUploadHandler_f97aa6c64367fa259c5bc0567239ef24 } from '@payloadcms/storage-s3/client'

/** @type import('payload').ImportMap */
export const importMap = {
  "@payloadcms/plugin-multi-tenant/client#TenantField": TenantField_1d0591e3cf4f332c83a86da13a0de59a,
  "/components/admin/orders/OrderSummary#OrderSummary": OrderSummary_f18deac601d0d0e098930f0cb49fa367,
  "/components/admin/cells#StatusCell": StatusCell_82d45031ba630664b60abac07ecd5b29,
  "/components/admin/cells#OrderMoneyCell": OrderMoneyCell_82d45031ba630664b60abac07ecd5b29,
  "@payloadcms/plugin-multi-tenant/client#AssignTenantFieldTrigger": AssignTenantFieldTrigger_1d0591e3cf4f332c83a86da13a0de59a,
  "/components/admin/products/GenerateWithAI#GenerateWithAI": GenerateWithAI_45b9c32055f8db0f1b071eed980eac60,
  "/components/admin/cells#ThumbCell": ThumbCell_82d45031ba630664b60abac07ecd5b29,
  "/components/admin/cells#PriceCell": PriceCell_82d45031ba630664b60abac07ecd5b29,
  "/components/admin/PriceField#PriceField": PriceField_f2128729126bccd0a97c308c05a8421a,
  "/components/admin/cells#StockCell": StockCell_82d45031ba630664b60abac07ecd5b29,
  "/components/admin/ColorField#ColorField": ColorField_f18d715b9f5ea63091d1361f9c46fa22,
  "/components/admin/products/ProductPreview#ProductPreview": ProductPreview_be0d60964e321f5bb19469780073a98e,
  "/components/admin/ThemeStudio#ThemeStudio": ThemeStudio_f2dbf7a25573883a260d03ad61502f80,
  "/components/admin/FontField#FontField": FontField_8437cec923735e02d50bb270f2d91060,
  "/components/admin/ChoiceField#ChoiceField": ChoiceField_051274f65577fc851d0f04baffb5cc50,
  "@payloadcms/plugin-multi-tenant/client#WatchTenantCollection": WatchTenantCollection_1d0591e3cf4f332c83a86da13a0de59a,
  "/components/admin/Brand#AdminIcon": AdminIcon_81fda60f3e3709e861f40982a767707d,
  "/components/admin/Brand#AdminLogo": AdminLogo_81fda60f3e3709e861f40982a767707d,
  "/components/admin/GoogleSignIn#GoogleSignIn": GoogleSignIn_d89265836baef557dace4d150b5c9962,
  "/components/admin/LoginIntro#LoginIntro": LoginIntro_7b77c0a8bf5649eadd846d28c5d927eb,
  "@payloadcms/plugin-multi-tenant/rsc#TenantSelector": TenantSelector_d6d5f193a167989e2ee7d14202901e62,
  "/components/admin/ViewStoreLink#ViewStoreLink": ViewStoreLink_2055462c0954993d3ad2bf131578705e,
  "@payloadcms/plugin-multi-tenant/rsc#TenantSelectionProvider": TenantSelectionProvider_d6d5f193a167989e2ee7d14202901e62,
  "/components/admin/dashboard/TodayDashboard#TodayDashboard": TodayDashboard_3369742f9c1391677944eeabcfb9feb4,
  "@payloadcms/next/rsc#CollectionCards": CollectionCards_f9c02e79a4aed9a3924487c0cd4cafb1,
  "@payloadcms/storage-s3/client#S3ClientUploadHandler": S3ClientUploadHandler_f97aa6c64367fa259c5bc0567239ef24
}
