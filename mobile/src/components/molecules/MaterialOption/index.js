import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react-native';
import { formatRupiah } from '../../../utils/converter';
import { MATERIAL_COLOR, MATERIAL_NUMBER } from '../../../utils/lot';
import labelStyles from '../../../styles/label-styles';
import variable from '../../../styles/variable';
import styles from './styles';

// One plastic type on the deposit screen: everyday name, code (+ recycling number), a short
// "e.g." line and the price. Several can be ticked (one deposit, several types); a ticked card
// shows `children` underneath, e.g. its weight field.
const MaterialOption = ({ code, materialName, rpPerKg, selected, disabled = false, onPress, children }) => {
  const { t } = useTranslation();
  const number = MATERIAL_NUMBER[code];
  const name = materialName || t(`material.${code}.name`, { defaultValue: code });
  const codeLabel = number ? `${code} · ${number}` : code.startsWith('CUSTOM:') ? t('catalog.custom') : code;

  return (
    <View style={[styles.card, selected && styles.cardSelected, disabled && styles.cardDisabled]}>
      <Pressable
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: selected, disabled }}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
        <View style={[styles.box, selected && styles.boxSelected]}>
          {selected ? <Check size={14} color={variable.color.light} strokeWidth={3} /> : null}
        </View>
        <View style={styles.text}>
          <View style={styles.titleLine}>
            <Text style={labelStyles.normalDarkLabel700}>{name}</Text>
            <View style={[styles.code, { backgroundColor: MATERIAL_COLOR[code] ?? variable.color.gray15 }]}>
              <Text style={labelStyles.miniLightLabel700}>{codeLabel}</Text>
            </View>
          </View>
          <Text style={labelStyles.smallGray15Label400}>
            {code.startsWith('CUSTOM:') ? t('catalog.customTypeHint') : t(`material.${code}.desc`, { defaultValue: '' })}
          </Text>
        </View>
        <View style={styles.price}>
          <Text style={selected ? labelStyles.normalPrimaryLabel700 : labelStyles.normalDarkLabel600}>
            {formatRupiah(rpPerKg)}
          </Text>
          <Text style={labelStyles.tinyGray15Label400}>/kg</Text>
        </View>
      </Pressable>
      {selected && children ? <View style={styles.extra}>{children}</View> : null}
    </View>
  );
};

export { MaterialOption };
