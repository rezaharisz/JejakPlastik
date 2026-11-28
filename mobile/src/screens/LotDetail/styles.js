import { StyleSheet } from 'react-native';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';

export default StyleSheet.create({
  headRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
  },
  flex: {
    flex: 1,
  },
  center: {
    textAlign: 'center',
  },
  inline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
  },
  inlineButtons: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    gap: Metrics.spacing.sm,
  },
  offerCard: {
    alignItems: 'center',
    gap: Metrics.spacing.md,
    padding: Metrics.padding.outer,
    marginBottom: Metrics.spacing.md,
    borderRadius: Metrics.radius.lg,
    borderWidth: 1,
    borderColor: variable.color.primarySoftBorder,
    backgroundColor: variable.color.light,
  },
  flagCard: {
    gap: Metrics.spacing.sm,
    padding: Metrics.padding.outer,
    marginBottom: Metrics.spacing.md,
    borderRadius: Metrics.radius.lg,
    backgroundColor: variable.color.orangeSoft,
  },
  recycledCard: {
    gap: Metrics.spacing.xs,
    padding: Metrics.padding.outer,
    marginBottom: Metrics.spacing.md,
    borderRadius: Metrics.radius.lg,
    backgroundColor: variable.color.primary,
  },
  receiverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Metrics.paddingVertical.inner,
    borderBottomWidth: 1,
    borderBottomColor: variable.color.borderCard,
  },
});
