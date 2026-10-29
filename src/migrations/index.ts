import * as migration_20261029_060129_initial from './20261029_060129_initial';
import * as migration_20261029_061926_stores from './20261029_061926_stores';
import * as migration_20261029_083559_tenant_icon from './20261029_083559_tenant_icon';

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
    name: '20261029_083559_tenant_icon'
  },
];
