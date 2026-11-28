import { StyleSheet } from 'react-native';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';

export default StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
    minHeight: Metrics.touchTarget + Metrics.spacing.xs,
    paddingHorizontal: Metrics.padding.inner,
    borderRadius: Metrics.radius.md,
    borderWidth: 1,
    borderColor: variable.color.fieldBackground,
    backgroundColor: variable.color.fieldBackground,
  },
  fieldError: {
    borderColor: variable.color.warning,
  },
  disabled: {
    opacity: variable.disabledOpacity,
  },
  pressed: {
    opacity: variable.buttonOpacity,
  },
  value: {
    flex: 1,
  },
  error: {
    marginTop: Metrics.spacing.xs,
  },
});
