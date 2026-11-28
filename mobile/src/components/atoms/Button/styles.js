import { StyleSheet } from 'react-native';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';

export default StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    paddingHorizontal: Metrics.spacing.lg,
    borderRadius: Metrics.radius.circle,
    minHeight: Metrics.touchTarget,
  },
  tiny: { paddingVertical: Metrics.spacing.xs },
  small: { paddingVertical: Metrics.paddingVertical.inner },
  normal: { paddingVertical: Metrics.paddingVertical.outer },
  bordered: {
    borderWidth: 1,
    borderColor: variable.color.primary,
    backgroundColor: 'transparent',
  },
});
