import React from 'react';
import { Pressable, Text } from 'react-native';
import labelStyles from '../../../styles/label-styles';
import styles from './styles';

// Selectable pill, e.g. kelurahan or material choice.
const Chip = ({ label, selected, onPress }) => (
  <Pressable
    onPress={onPress}
    style={[styles.chip, selected && styles.chipSelected]}
    accessibilityRole="radio"
    accessibilityState={{ selected }}>
    <Text style={selected ? labelStyles.smallLightLabel500 : labelStyles.smallDarkLabel400}>{label}</Text>
  </Pressable>
);

export { Chip };
