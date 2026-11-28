import { Platform } from 'react-native';
import { Database } from '@nozbe/watermelondb';
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';
import schema from './model/schema';
import migrations from './model/migrations';
import Region, { RegionList } from './model/region';

const adapter = new SQLiteAdapter({
  dbName: 'JejakPlastikDB',
  schema,
  migrations,
  // JSI needs extra native setup on Android; the async bridge is fast enough for a region list.
  jsi: Platform.OS === 'ios',
  onSetUpError: error => {
    console.error('WatermelonDB setup failed', error);
  },
});

export const database = new Database({
  adapter,
  modelClasses: [Region, RegionList],
});
