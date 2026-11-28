import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { CheckCircle2 } from 'lucide-react-native';
import labelStyles from '../../../styles/label-styles';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';
import styles from './styles';

const RoleCard = ({ icon, title, description, selected, onPress }) => (
  <Pressable
    onPress={onPress}
    style={[styles.card, selected && styles.cardSelected]}
    accessibilityRole="radio"
    accessibilityState={{ selected }}>
    <View style={[styles.iconWrap, selected && styles.iconWrapSelected]}>
      {React.createElement(icon, {
        size: Metrics.icon.lg,
        color: selected ? variable.color.light : variable.color.primary,
      })}
    </View>
    <View style={styles.texts}>
      <Text style={labelStyles.normalDarkLabel600}>{title}</Text>
      <Text style={labelStyles.smallGray15Label400}>{description}</Text>
    </View>
    {selected && <CheckCircle2 size={Metrics.icon.md} color={variable.color.primary} />}
  </Pressable>
);

export { RoleCard };
