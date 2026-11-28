import { StyleSheet } from 'react-native';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';

export default StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.md,
    padding: Metrics.padding.inner,
    marginBottom: Metrics.spacing.sm,
    borderRadius: Metrics.radius.lg,
    borderWidth: 1,
    borderColor: variable.color.borderCard,
    backgroundColor: variable.color.light,
  },
  cardSelected: {
    borderColor: variable.color.primary,
    backgroundColor: variable.color.primarySoft,
  },
  pressed: {
    opacity: variable.buttonOpacity,
  },
  body: {
    flex: 1,
    gap: Metrics.spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Metrics.spacing.sm,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Metrics.spacing.xs,
  },
});
