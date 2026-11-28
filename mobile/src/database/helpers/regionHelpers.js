import { Q } from '@nozbe/watermelondb';
import { database } from '..';
import { sanitizeRegionList } from '../model/region';

const levelOf = code => (code ? code.split('.').length + 1 : 1);

/** Cached children of `parentCode` ('' = provinces), or null when that list was never fetched. */
export const getRegionsFromDB = async parentCode => {
  const fetched = await database.get('region_lists').query(Q.where('parent_code', parentCode)).fetchCount();
  if (!fetched) return null;
  const records = await database
    .get('regions')
    .query(Q.where('parent_code', parentCode), Q.sortBy('name', Q.asc))
    .fetch();
  return sanitizeRegionList(records);
};

/** Replaces the cached children of `parentCode` with `list` ([{ code, name }]). */
export const saveRegionsToDB = async (parentCode, list) => {
  const regions = database.get('regions');
  const lists = database.get('region_lists');
  await database.write(async () => {
    const [oldRegions, oldMarkers] = await Promise.all([
      regions.query(Q.where('parent_code', parentCode)).fetch(),
      lists.query(Q.where('parent_code', parentCode)).fetch(),
    ]);
    await database.batch(
      ...oldRegions.map(r => r.prepareDestroyPermanently()),
      ...oldMarkers.map(r => r.prepareDestroyPermanently()),
      ...list.map(item =>
        regions.prepareCreate(r => {
          r.code = item.code;
          r.parentCode = parentCode;
          r.level = levelOf(parentCode);
          r.name = item.name;
        }),
      ),
      lists.prepareCreate(r => {
        r.parentCode = parentCode;
        r.fetchedAt = Date.now();
      }),
    );
  });
};
