import { StyleSheet } from 'react-native';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';

export default StyleSheet.create({
  card: {
    gap: Metrics.spacing.xs,
    padding: Metrics.padding.inner,
    marginBottom: Metrics.spacing.sm,
    borderRadius: Metrics.radius.lg,
    borderWidth: 1,
    borderColor: variable.color.borderCard,
    backgroundColor: variable.color.light,
  },
  cardHighlight: {
    borderColor: variable.color.primary,
    borderWidth: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Metrics.spacing.sm,
  },
  meta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  handover: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.xs,
    padding: Metrics.spacing.sm,
    borderRadius: Metrics.radius.md,
    backgroundColor: variable.color.primarySoft,
  },
  flex: {
    flex: 1,
  },
  children: {
    marginLeft: Metrics.spacing.sm,
    paddingLeft: Metrics.spacing.md,
    borderLeftWidth: 2,
    borderLeftColor: variable.color.primarySoftBorder,
  },
  relation: {
    marginBottom: Metrics.spacing.xs,
  },
});
