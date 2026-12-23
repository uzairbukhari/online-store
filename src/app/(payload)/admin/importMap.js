import { TenantField as TenantField_1d0591e3cf4f332c83a86da13a0de59a } from '@payloadcms/plugin-multi-tenant/client'
import { OrderSummary as OrderSummary_f18deac601d0d0e098930f0cb49fa367 } from '../../../components/admin/orders/OrderSummary'
import { OrderNumberCell as OrderNumberCell_95fdb7a8ad43838ab91118c249fe22f7 } from '../../../components/admin/orders/OrderCells'
import { OrderStatusCell as OrderStatusCell_95fdb7a8ad43838ab91118c249fe22f7 } from '../../../components/admin/orders/OrderCells'
import { PaymentCell as PaymentCell_82d45031ba630664b60abac07ecd5b29 } from '../../../components/admin/cells'
import { OrderMoneyCell as OrderMoneyCell_82d45031ba630664b60abac07ecd5b29 } from '../../../components/admin/cells'
import { OrdersToolbar as OrdersToolbar_589b2207f67078335ec2b52691176c45 } from '../../../components/admin/orders/OrdersToolbar'
import { BackToList as BackToList_4673f9ce039dc45a1ec82613aba4a710 } from '../../../components/admin/ui/BackToList'
import { AssignTenantFieldTrigger as AssignTenantFieldTrigger_1d0591e3cf4f332c83a86da13a0de59a } from '@payloadcms/plugin-multi-tenant/client'
import { GenerateWithAI as GenerateWithAI_45b9c32055f8db0f1b071eed980eac60 } from '../../../components/admin/products/GenerateWithAI'
import { TitleCell as TitleCell_82d45031ba630664b60abac07ecd5b29 } from '../../../components/admin/cells'
import { ThumbCell as ThumbCell_82d45031ba630664b60abac07ecd5b29 } from '../../../components/admin/cells'
import { PriceCell as PriceCell_82d45031ba630664b60abac07ecd5b29 } from '../../../components/admin/cells'
import { PriceField as PriceField_f2128729126bccd0a97c308c05a8421a } from '../../../components/admin/PriceField'
import { StockEditCell as StockEditCell_e0c5baadd9e780d210c1e3f1bef96b37 } from '../../../components/admin/products/ProductCells'
import { SizePresets as SizePresets_ae988c111465a068dd1b5e7dd2d19999 } from '../../../components/admin/products/SizePresets'
import { ColorField as ColorField_f18d715b9f5ea63091d1361f9c46fa22 } from '../../../components/admin/ColorField'
import { ProductPreview as ProductPreview_be0d60964e321f5bb19469780073a98e } from '../../../components/admin/products/ProductPreview'
import { LiveCell as LiveCell_e0c5baadd9e780d210c1e3f1bef96b37 } from '../../../components/admin/products/ProductCells'
import { ProductsToolbar as ProductsToolbar_69fc87b68efb27eee395a4eb9fab8a14 } from '../../../components/admin/products/ProductsToolbar'
import { RatingCell as RatingCell_82d45031ba630664b60abac07ecd5b29 } from '../../../components/admin/cells'
import { ReviewStatusCell as ReviewStatusCell_82d45031ba630664b60abac07ecd5b29 } from '../../../components/admin/cells'
import { ThemeStudio as ThemeStudio_f2dbf7a25573883a260d03ad61502f80 } from '../../../components/admin/ThemeStudio'
import { FontField as FontField_8437cec923735e02d50bb270f2d91060 } from '../../../components/admin/FontField'
import { ChoiceField as ChoiceField_051274f65577fc851d0f04baffb5cc50 } from '../../../components/admin/ChoiceField'
import { WatchTenantCollection as WatchTenantCollection_1d0591e3cf4f332c83a86da13a0de59a } from '@payloadcms/plugin-multi-tenant/client'
import { Nav as Nav_136c2ee85129614fc3f7c147cbb2cd36 } from '../../../components/admin/shell/Nav'
import { AdminIcon as AdminIcon_81fda60f3e3709e861f40982a767707d } from '../../../components/admin/Brand'
import { AdminLogo as AdminLogo_81fda60f3e3709e861f40982a767707d } from '../../../components/admin/Brand'
import { HeaderActions as HeaderActions_b417e732e936c26df124959566fb425e } from '../../../components/admin/shell/HeaderActions'
import { GoogleSignIn as GoogleSignIn_d89265836baef557dace4d150b5c9962 } from '../../../components/admin/GoogleSignIn'
import { LoginIntro as LoginIntro_7b77c0a8bf5649eadd846d28c5d927eb } from '../../../components/admin/LoginIntro'
import { TenantSelector as TenantSelector_d6d5f193a167989e2ee7d14202901e62 } from '@payloadcms/plugin-multi-tenant/rsc'
import { TenantSelectionProvider as TenantSelectionProvider_d6d5f193a167989e2ee7d14202901e62 } from '@payloadcms/plugin-multi-tenant/rsc'
import { TodayDashboard as TodayDashboard_3369742f9c1391677944eeabcfb9feb4 } from '../../../components/admin/dashboard/TodayDashboard'
import { CustomersView as CustomersView_553b76fb8552bad31ead71d40d1532ee } from '../../../components/admin/customers/CustomersView'
import { PackingSlips as PackingSlips_6545af4a8a226f9492ad1bdb09abacc3 } from '../../../components/admin/orders/PackingSlips'
import { NewStoreView as NewStoreView_531b2eceaf7a4dedb9dc29f170731c67 } from '../../../components/admin/platform/NewStoreView'
import { CollectionCards as CollectionCards_f9c02e79a4aed9a3924487c0cd4cafb1 } from '@payloadcms/next/rsc'
import { S3ClientUploadHandler as S3ClientUploadHandler_f97aa6c64367fa259c5bc0567239ef24 } from '@payloadcms/storage-s3/client'

/** @type import('payload').ImportMap */
export const importMap = {
  "@payloadcms/plugin-multi-tenant/client#TenantField": TenantField_1d0591e3cf4f332c83a86da13a0de59a,
  "/components/admin/orders/OrderSummary#OrderSummary": OrderSummary_f18deac601d0d0e098930f0cb49fa367,
  "/components/admin/orders/OrderCells#OrderNumberCell": OrderNumberCell_95fdb7a8ad43838ab91118c249fe22f7,
  "/components/admin/orders/OrderCells#OrderStatusCell": OrderStatusCell_95fdb7a8ad43838ab91118c249fe22f7,
  "/components/admin/cells#PaymentCell": PaymentCell_82d45031ba630664b60abac07ecd5b29,
  "/components/admin/cells#OrderMoneyCell": OrderMoneyCell_82d45031ba630664b60abac07ecd5b29,
  "/components/admin/orders/OrdersToolbar#OrdersToolbar": OrdersToolbar_589b2207f67078335ec2b52691176c45,
  "/components/admin/ui/BackToList#BackToList": BackToList_4673f9ce039dc45a1ec82613aba4a710,
  "@payloadcms/plugin-multi-tenant/client#AssignTenantFieldTrigger": AssignTenantFieldTrigger_1d0591e3cf4f332c83a86da13a0de59a,
  "/components/admin/products/GenerateWithAI#GenerateWithAI": GenerateWithAI_45b9c32055f8db0f1b071eed980eac60,
  "/components/admin/cells#TitleCell": TitleCell_82d45031ba630664b60abac07ecd5b29,
  "/components/admin/cells#ThumbCell": ThumbCell_82d45031ba630664b60abac07ecd5b29,
  "/components/admin/cells#PriceCell": PriceCell_82d45031ba630664b60abac07ecd5b29,
  "/components/admin/PriceField#PriceField": PriceField_f2128729126bccd0a97c308c05a8421a,
  "/components/admin/products/ProductCells#StockEditCell": StockEditCell_e0c5baadd9e780d210c1e3f1bef96b37,
  "/components/admin/products/SizePresets#SizePresets": SizePresets_ae988c111465a068dd1b5e7dd2d19999,
  "/components/admin/ColorField#ColorField": ColorField_f18d715b9f5ea63091d1361f9c46fa22,
  "/components/admin/products/ProductPreview#ProductPreview": ProductPreview_be0d60964e321f5bb19469780073a98e,
  "/components/admin/products/ProductCells#LiveCell": LiveCell_e0c5baadd9e780d210c1e3f1bef96b37,
  "/components/admin/products/ProductsToolbar#ProductsToolbar": ProductsToolbar_69fc87b68efb27eee395a4eb9fab8a14,
  "/components/admin/cells#RatingCell": RatingCell_82d45031ba630664b60abac07ecd5b29,
  "/components/admin/cells#ReviewStatusCell": ReviewStatusCell_82d45031ba630664b60abac07ecd5b29,
  "/components/admin/ThemeStudio#ThemeStudio": ThemeStudio_f2dbf7a25573883a260d03ad61502f80,
  "/components/admin/FontField#FontField": FontField_8437cec923735e02d50bb270f2d91060,
  "/components/admin/ChoiceField#ChoiceField": ChoiceField_051274f65577fc851d0f04baffb5cc50,
  "@payloadcms/plugin-multi-tenant/client#WatchTenantCollection": WatchTenantCollection_1d0591e3cf4f332c83a86da13a0de59a,
  "/components/admin/shell/Nav#Nav": Nav_136c2ee85129614fc3f7c147cbb2cd36,
  "/components/admin/Brand#AdminIcon": AdminIcon_81fda60f3e3709e861f40982a767707d,
  "/components/admin/Brand#AdminLogo": AdminLogo_81fda60f3e3709e861f40982a767707d,
  "/components/admin/shell/HeaderActions#HeaderActions": HeaderActions_b417e732e936c26df124959566fb425e,
  "/components/admin/GoogleSignIn#GoogleSignIn": GoogleSignIn_d89265836baef557dace4d150b5c9962,
  "/components/admin/LoginIntro#LoginIntro": LoginIntro_7b77c0a8bf5649eadd846d28c5d927eb,
  "@payloadcms/plugin-multi-tenant/rsc#TenantSelector": TenantSelector_d6d5f193a167989e2ee7d14202901e62,
  "@payloadcms/plugin-multi-tenant/rsc#TenantSelectionProvider": TenantSelectionProvider_d6d5f193a167989e2ee7d14202901e62,
  "/components/admin/dashboard/TodayDashboard#TodayDashboard": TodayDashboard_3369742f9c1391677944eeabcfb9feb4,
  "/components/admin/customers/CustomersView#CustomersView": CustomersView_553b76fb8552bad31ead71d40d1532ee,
  "/components/admin/orders/PackingSlips#PackingSlips": PackingSlips_6545af4a8a226f9492ad1bdb09abacc3,
  "/components/admin/platform/NewStoreView#NewStoreView": NewStoreView_531b2eceaf7a4dedb9dc29f170731c67,
  "@payloadcms/next/rsc#CollectionCards": CollectionCards_f9c02e79a4aed9a3924487c0cd4cafb1,
  "@payloadcms/storage-s3/client#S3ClientUploadHandler": S3ClientUploadHandler_f97aa6c64367fa259c5bc0567239ef24
}
