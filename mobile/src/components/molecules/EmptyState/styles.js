import { StyleSheet } from 'react-native';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';

export default StyleSheet.create({
  box: {
    alignItems: 'center',
    gap: Metrics.spacing.xs,
    padding: Metrics.padding.outer,
    borderRadius: Metrics.radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: variable.color.borderCard,
  },
  fill: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Metrics.spacing.xs,
    paddingHorizontal: Metrics.padding.outer,
    paddingVertical: Metrics.spacing.lg,
  },
  center: {
    textAlign: 'center',
  },
});
