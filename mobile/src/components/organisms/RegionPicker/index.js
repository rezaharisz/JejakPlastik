import React, { useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { SelectField } from '../../atoms/SelectField';
import { Gap } from '../../atoms/Gap';
import { BottomSheetListing } from '../BottomSheetListing';
import { fetchRegions } from '../../../redux/RegionReducer';
import { REGION_LEVELS } from '../../../utils/region';
import { Metrics } from '../../../styles/metrics';

// Provinsi -> Kab/Kota -> Kecamatan -> Kelurahan/Desa. `value` is
// { provinsi, kota, kecamatan, kelurahan }, each { code, name } or null. Choosing a level clears the
// levels below it. Lists come from Redux, which reads WatermelonDB before asking the server.
const RegionPicker = ({ value, onChange, error }) => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const sheetRef = useRef(null);
  const [active, setActive] = useState(null); // index in REGION_LEVELS
  const [query, setQuery] = useState('');
  const { lists, loading, errors } = useSelector(state => state.region);

  const parentCodeOf = index => (index === 0 ? '' : value[REGION_LEVELS[index - 1].key]?.code);

  const open = index => {
    const parentCode = parentCodeOf(index);
    if (parentCode === undefined) return;
    setActive(index);
    setQuery('');
    dispatch(fetchRegions(parentCode));
    sheetRef.current?.present();
  };

  const activeParent = active === null ? null : parentCodeOf(active);
  const items = useMemo(() => {
    const list = activeParent == null ? [] : (lists[activeParent] ?? []);
    const q = query.trim().toLowerCase();
    return q ? list.filter(r => r.name.toLowerCase().includes(q)) : list;
  }, [lists, activeParent, query]);

  const onSelect = item => {
    const next = { ...value };
    REGION_LEVELS.forEach((level, i) => {
      if (i === active) next[level.key] = item;
      if (i > active) next[level.key] = null;
    });
    onChange(next);
    sheetRef.current?.dismiss();
    // Warm the next list so the following field opens instantly.
    if (active < REGION_LEVELS.length - 1) dispatch(fetchRegions(item.code));
  };

  return (
    <View>
      {REGION_LEVELS.map((level, i) => (
        <View key={level.key}>
          <SelectField
            label={t(level.label)}
            placeholder={t(level.placeholder)}
            value={value[level.key]?.name}
            disabled={i > 0 && !value[REGION_LEVELS[i - 1].key]}
            onPress={() => open(i)}
            error={i === REGION_LEVELS.length - 1 ? error : null}
          />
          {i < REGION_LEVELS.length - 1 ? <Gap height={Metrics.spacing.sm} /> : null}
        </View>
      ))}

      <BottomSheetListing
        sheetRef={sheetRef}
        title={active === null ? '' : t(REGION_LEVELS[active].placeholder)}
        textQuery={query}
        onQueryTextChange={setQuery}
        listItem={items}
        itemKey={['name']}
        selectedKey={active === null ? null : value[REGION_LEVELS[active].key]?.name}
        onSelectItem={onSelect}
        loading={activeParent != null && Boolean(loading[activeParent])}
        emptyText={activeParent != null && errors[activeParent] ? t('region.loadFailed') : undefined}
        onClose={() => setActive(null)}
      />
    </View>
  );
};

export { RegionPicker };
