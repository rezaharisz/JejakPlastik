import React from 'react';
import { Text, TextInput, View } from 'react-native';
import labelStyles from '../../../styles/label-styles';
import variable from '../../../styles/variable';
import { Gap } from '../Gap';
import { Metrics } from '../../../styles/metrics';
import styles from './styles';

const TextField = ({ label, error, inputStyle, ...inputProps }) => (
  <View>
    {label ? (
      <>
        <Text style={labelStyles.smallDarkLabel500}>{label}</Text>
        <Gap height={Metrics.spacing.xs} />
      </>
    ) : null}
    <TextInput
      placeholderTextColor={variable.color.hint}
      style={[styles.input, labelStyles.normalDarkLabel400, error && styles.inputError, inputStyle]}
      {...inputProps}
    />
    {error ? <Text style={[labelStyles.errorLabel, styles.error]}>{error}</Text> : null}
  </View>
);

export { TextField };
