import { StyleSheet } from 'react-native';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';

export default StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.md,
    minHeight: Metrics.touchTarget + Metrics.spacing.md,
    paddingVertical: Metrics.spacing.sm,
    paddingHorizontal: Metrics.padding.inner,
    backgroundColor: variable.color.light,
  },
  divider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: variable.color.borderCard,
  },
  pressed: {
    opacity: 0.6,
  },
  icon: {
    width: Metrics.icon.xl + Metrics.spacing.xs,
    height: Metrics.icon.xl + Metrics.spacing.xs,
    borderRadius: Metrics.radius.circle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: 2,
  },
});
