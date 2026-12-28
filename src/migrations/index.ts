import * as migration_20261029_060129_initial from './20261029_060129_initial';
import * as migration_20261029_061926_stores from './20261029_061926_stores';
import * as migration_20261029_083559_tenant_icon from './20261029_083559_tenant_icon';
import * as migration_20261029_112114_storefront_blocks from './20261029_112114_storefront_blocks';
import * as migration_20261029_120313_color_images from './20261029_120313_color_images';
import * as migration_20261030_130353_design_social_preview from './20261030_130353_design_social_preview';
import * as migration_20261104_185224_ziina_payments from './20261104_185224_ziina_payments';
import * as migration_20261105_083000_home_hero_text from './20261105_083000_home_hero_text';
import * as migration_20261213_105634_reviews from './20261213_105634_reviews';
import * as migration_20261223_114326_studio_theme from './20261223_114326_studio_theme';
import * as migration_20261223_133343_category_picks from './20261223_133343_category_picks';
import * as migration_20261228_071208_cinema_theme from './20261228_071208_cinema_theme';

export const migrations = [
  {
    up: migration_20261029_060129_initial.up,
    down: migration_20261029_060129_initial.down,
    name: '20261029_060129_initial',
  },
  {
    up: migration_20261029_061926_stores.up,
    down: migration_20261029_061926_stores.down,
    name: '20261029_061926_stores',
  },
  {
    up: migration_20261029_083559_tenant_icon.up,
    down: migration_20261029_083559_tenant_icon.down,
    name: '20261029_083559_tenant_icon',
  },
  {
    up: migration_20261029_112114_storefront_blocks.up,
    down: migration_20261029_112114_storefront_blocks.down,
    name: '20261029_112114_storefront_blocks',
  },
  {
    up: migration_20261029_120313_color_images.up,
    down: migration_20261029_120313_color_images.down,
    name: '20261029_120313_color_images',
  },
  {
    up: migration_20261030_130353_design_social_preview.up,
    down: migration_20261030_130353_design_social_preview.down,
    name: '20261030_130353_design_social_preview',
  },
  {
    up: migration_20261104_185224_ziina_payments.up,
    down: migration_20261104_185224_ziina_payments.down,
    name: '20261104_185224_ziina_payments',
  },
  {
    up: migration_20261105_083000_home_hero_text.up,
    down: migration_20261105_083000_home_hero_text.down,
    name: '20261105_083000_home_hero_text',
  },
  {
    up: migration_20261213_105634_reviews.up,
    down: migration_20261213_105634_reviews.down,
    name: '20261213_105634_reviews',
  },
  {
    up: migration_20261223_114326_studio_theme.up,
    down: migration_20261223_114326_studio_theme.down,
    name: '20261223_114326_studio_theme',
  },
  {
    up: migration_20261223_133343_category_picks.up,
    down: migration_20261223_133343_category_picks.down,
    name: '20261223_133343_category_picks',
  },
  {
    up: migration_20261228_071208_cinema_theme.up,
    down: migration_20261228_071208_cinema_theme.down,
    name: '20261228_071208_cinema_theme'
  },
];
