import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { CheckSquare, ChevronRight, MapPin, Square } from 'lucide-react-native';
import { Pill } from '../../atoms/Pill';
import { formatKg } from '../../../utils/converter';
import { MATERIAL_COLOR, STATUS_TONE, materialLabel, statusLabelKey } from '../../../utils/lot';
import labelStyles from '../../../styles/label-styles';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';
import styles from './styles';

// One Lot in a list. In select mode it shows a checkbox (used for merging).
const LotCard = ({ lot, onPress, selectable = false, selected = false, subtitle }) => {
  const { t } = useTranslation();
  const CheckIcon = selected ? CheckSquare : Square;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, selected && styles.cardSelected, pressed && styles.pressed]}>
      {selectable ? (
        <CheckIcon size={Metrics.icon.lg} color={selected ? variable.color.primary : variable.color.hint} />
      ) : null}
      <View style={styles.body}>
        <View style={styles.row}>
          <Text style={[labelStyles.smallDarkLabel600, labelStyles.monospace]}>{lot.code}</Text>
          <Pill label={t(statusLabelKey(lot.status))} tone={STATUS_TONE[lot.status]} />
        </View>
        <View style={styles.row}>
          <Text style={labelStyles.largeDarkLabel700}>{formatKg(lot.weightGrams)}</Text>
          <Pill label={materialLabel(t, lot.material, lot.materialName)} color={MATERIAL_COLOR[lot.material]} />
        </View>
        <View style={styles.meta}>
          {lot.originAreaName ? (
            <>
              <MapPin size={Metrics.icon.sm - 4} color={variable.color.gray15} />
              <Text style={labelStyles.tinyGray15Label400}>{lot.originAreaName}</Text>
            </>
          ) : null}
          {subtitle ? <Text style={labelStyles.tinyGray15Label400}>{subtitle}</Text> : null}
        </View>
      </View>
      {!selectable ? <ChevronRight size={Metrics.icon.md} color={variable.color.hint} /> : null}
    </Pressable>
  );
};

export { LotCard };
