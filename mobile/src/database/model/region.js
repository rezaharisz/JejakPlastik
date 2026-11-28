import { Model } from '@nozbe/watermelondb';
import { field } from '@nozbe/watermelondb/decorators';

export default class Region extends Model {
  static table = 'regions';

  @field('code') code;
  @field('parent_code') parentCode;
  @field('level') level;
  @field('name') name;
}

export class RegionList extends Model {
  static table = 'region_lists';

  @field('parent_code') parentCode;
  @field('fetched_at') fetchedAt;
}

/** Plain objects for Redux (Watermelon records are not serialisable). */
export const sanitizeRegionList = records => records.map(r => ({ code: r.code, name: r.name }));
