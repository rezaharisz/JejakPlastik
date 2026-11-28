import React from 'react';
import { Text, View } from 'react-native';
import labelStyles from '../../../styles/label-styles';
import styles from './styles';

// Label above a value, with a divider. `mono` for codes and addresses.
const InfoRow = ({ label, value, mono = false, last = false }) => (
  <View style={[styles.row, last && styles.last]}>
    <Text style={labelStyles.smallGray15Label400}>{label}</Text>
    <Text style={[labelStyles.normalDarkLabel500, mono && labelStyles.monospace]} selectable>
      {value}
    </Text>
  </View>
);

export { InfoRow };
