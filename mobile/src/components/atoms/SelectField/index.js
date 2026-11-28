import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChevronDown } from 'lucide-react-native';
import { Gap } from '../Gap';
import labelStyles from '../../../styles/label-styles';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';
import styles from './styles';

// Looks like a TextField, opens a picker (e.g. BottomSheetListing) when pressed.
const SelectField = ({ label, value, placeholder, onPress, disabled = false, error }) => (
  <View>
    {label ? (
      <>
        <Text style={labelStyles.smallDarkLabel500}>{label}</Text>
        <Gap height={Metrics.spacing.xs} />
      </>
    ) : null}
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.field,
        error && styles.fieldError,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}>
      <Text
        style={[value ? labelStyles.normalDarkLabel400 : labelStyles.normalHintLabel400, styles.value]}
        numberOfLines={1}>
        {value || placeholder}
      </Text>
      <ChevronDown size={Metrics.icon.md} color={variable.color.hint} />
    </Pressable>
    {error ? <Text style={[labelStyles.errorLabel, styles.error]}>{error}</Text> : null}
  </View>
);

export { SelectField };
