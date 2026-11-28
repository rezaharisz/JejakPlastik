import { appSchema, tableSchema } from '@nozbe/watermelondb';

// Local cache of Indonesian regions (Kepmendagri codes) so the location picker works offline after
// the first load. Bump `version` and add a step in migrations.js when a table changes.
export default appSchema({
  version: 1,
  tables: [
    tableSchema({
      name: 'regions',
      columns: [
        { name: 'code', type: 'string', isIndexed: true }, // e.g. 33.74.01.1001
        { name: 'parent_code', type: 'string', isIndexed: true }, // '' for provinces
        { name: 'level', type: 'number' }, // 1 provinsi, 2 kab/kota, 3 kecamatan, 4 kelurahan/desa
        { name: 'name', type: 'string' },
      ],
    }),
    // Which parent lists are complete in the cache (an empty list is still a fetched list).
    tableSchema({
      name: 'region_lists',
      columns: [
        { name: 'parent_code', type: 'string', isIndexed: true },
        { name: 'fetched_at', type: 'number' },
      ],
    }),
  ],
});
