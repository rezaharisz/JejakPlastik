import React from 'react';
import { Text, View } from 'react-native';
import labelStyles from '../../../styles/label-styles';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';
import styles from './styles';

// `fill`: take the rest of the page height and sit in its middle (no dashed box), for a list that
// is the last thing on the page. Needs a parent that stretches (ScreenTemplate's scroll content does).
const EmptyState = ({ icon, title, description, fill = false }) => (
  <View style={fill ? styles.fill : styles.box}>
    {icon ? React.createElement(icon, { size: fill ? Metrics.icon.xxl : Metrics.icon.xl, color: variable.color.hint }) : null}
    <Text style={[labelStyles.normalDarkLabel600, styles.center]}>{title}</Text>
    {description ? <Text style={[labelStyles.smallGray15Label400, styles.center]}>{description}</Text> : null}
  </View>
);

export { EmptyState };
