import { StyleSheet } from 'react-native';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';

export default StyleSheet.create({
  card: {
    gap: Metrics.spacing.xs,
    padding: Metrics.padding.inner,
    borderRadius: Metrics.radius.lg,
    backgroundColor: variable.color.primarySoft,
  },
  inline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
  },
  warn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
    marginTop: Metrics.spacing.sm,
    padding: Metrics.padding.inner,
    borderRadius: Metrics.radius.md,
    backgroundColor: variable.color.orangeSoft,
  },
  flex: {
    flex: 1,
  },
});
