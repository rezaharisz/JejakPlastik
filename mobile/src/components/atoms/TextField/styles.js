import { StyleSheet } from 'react-native';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';

export default StyleSheet.create({
  input: {
    minHeight: Metrics.touchTarget + Metrics.spacing.xs,
    borderRadius: Metrics.radius.md,
    paddingHorizontal: Metrics.padding.inner,
    backgroundColor: variable.color.fieldBackground,
    borderWidth: 1,
    borderColor: variable.color.fieldBackground,
  },
  inputError: {
    borderColor: variable.color.warning,
  },
  error: {
    marginTop: Metrics.spacing.xs,
  },
});
