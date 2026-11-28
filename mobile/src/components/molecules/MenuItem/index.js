import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import labelStyles from '../../../styles/label-styles';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';
import styles from './styles';

// One row in a settings-style list: icon, title, optional subtitle, chevron.
//   tone: 'default' | 'warning' (orange icon, e.g. account not protected) | 'danger' (red title)
//   chevron: show the ">" for rows that open a page; off for direct actions (sign out, remove).
const MenuItem = ({ icon: Icon, title, subtitle, onPress, tone = 'default', chevron = true, last = false }) => {
  const iconColor =
    tone === 'danger' ? variable.color.warning : tone === 'warning' ? variable.color.orange : variable.color.primary;
  const iconBg =
    tone === 'danger' ? variable.color.warningSoft : tone === 'warning' ? variable.color.orangeSoft : variable.color.primarySoft;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, !last && styles.divider, pressed && styles.pressed]}>
      {Icon ? (
        <View style={[styles.icon, { backgroundColor: iconBg }]}>
          <Icon size={Metrics.icon.md} color={iconColor} />
        </View>
      ) : null}
      <View style={styles.text}>
        <Text style={tone === 'danger' ? labelStyles.normalWarningLabel600 : labelStyles.normalDarkLabel600}>{title}</Text>
        {subtitle ? <Text style={labelStyles.smallGray15Label400}>{subtitle}</Text> : null}
      </View>
      {chevron ? <ChevronRight size={Metrics.icon.md} color={variable.color.hint} /> : null}
    </Pressable>
  );
};

export { MenuItem };
