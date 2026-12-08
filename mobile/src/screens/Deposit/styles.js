import { StyleSheet } from 'react-native';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';

export default StyleSheet.create({
  residentCard: {
    padding: Metrics.padding.inner,
    borderRadius: Metrics.radius.lg,
    backgroundColor: variable.color.primarySoft,
  },
  options: {
    gap: Metrics.spacing.sm,
  },
  maxTypesHint: {
    marginTop: Metrics.spacing.xs,
    color: variable.color.warning,
  },
  weightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.md,
  },
  weightBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.xs,
    width: '50%',
    minHeight: Metrics.touchTarget + 4,
    paddingHorizontal: Metrics.padding.inner,
    borderRadius: Metrics.radius.md,
    borderWidth: 1,
    borderColor: variable.color.borderCard,
    backgroundColor: variable.color.light,
  },
  weightInput: {
    flex: 1,
    paddingVertical: Metrics.spacing.xs,
  },
  note: {
    marginTop: Metrics.spacing.xs,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.md,
  },
  flex: {
    flex: 1,
  },
  waiting: {
    alignItems: 'center',
    gap: Metrics.spacing.md,
    padding: Metrics.padding.outer,
    borderRadius: Metrics.radius.lg,
    borderWidth: 1,
    borderColor: variable.color.borderCard,
  },
  center: {
    textAlign: 'center',
  },
});
