import { StyleSheet } from 'react-native';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';

export default StyleSheet.create({
  flex: {
    flex: 1,
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.md,
    padding: Metrics.padding.outer,
    borderRadius: Metrics.radius.lg,
    backgroundColor: variable.color.primary,
  },
  heroIcon: {
    width: Metrics.icon.xxl,
    height: Metrics.icon.xxl,
    borderRadius: Metrics.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: variable.color.secondary,
  },
  loadWarning: {
    marginTop: Metrics.spacing.sm,
    color: variable.color.warning,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Metrics.spacing.sm,
    padding: Metrics.padding.inner,
    borderRadius: Metrics.radius.md,
    backgroundColor: variable.color.primarySoft,
  },
  card: {
    padding: Metrics.padding.outer,
    marginBottom: Metrics.spacing.sm,
    borderRadius: Metrics.radius.lg,
    borderWidth: 1,
    borderColor: variable.color.borderCard,
    backgroundColor: variable.color.light,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
  },
  materialMark: {
    minWidth: Metrics.icon.xl + Metrics.spacing.xs,
    height: Metrics.icon.xl + Metrics.spacing.xs,
    paddingHorizontal: Metrics.spacing.xs,
    borderRadius: Metrics.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  description: {
    marginTop: Metrics.spacing.sm,
    marginBottom: Metrics.spacing.md,
  },
  priceField: {
    minHeight: Metrics.touchTarget + 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
    paddingHorizontal: Metrics.padding.inner,
    marginTop: Metrics.spacing.xs,
    borderRadius: Metrics.radius.md,
    borderWidth: 1,
    borderColor: variable.color.borderCard,
    backgroundColor: variable.color.fieldBackground,
  },
  priceFieldDisabled: {
    opacity: variable.disabledOpacity,
  },
  priceInput: {
    flex: 1,
    paddingVertical: Metrics.spacing.xs,
  },
  validation: {
    marginTop: Metrics.spacing.xs,
    color: variable.color.warning,
    fontSize: Metrics.fontSize.tiny,
    fontFamily: 'Poppins-Medium',
  },
  historyToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.xs,
    minHeight: Metrics.touchTarget,
    marginTop: Metrics.spacing.xs,
  },
  pressed: {
    opacity: variable.buttonOpacity,
  },
  historyList: {
    gap: Metrics.spacing.sm,
    paddingTop: Metrics.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: variable.color.borderCard,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
  },
  historyDot: {
    width: Metrics.spacing.sm,
    height: Metrics.spacing.sm,
    borderRadius: Metrics.radius.circle,
  },
  footer: {
    gap: Metrics.spacing.sm,
  },
  actionHint: {
    marginTop: Metrics.spacing.xs,
    textAlign: 'center',
  },
  iconButton: {
    width: Metrics.touchTarget,
    height: Metrics.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  archivedHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.xs,
  },
  archivedHint: {
    marginTop: Metrics.spacing.xs,
    marginBottom: Metrics.spacing.sm,
  },
  archivedCard: {
    backgroundColor: variable.color.fieldBackground,
  },
  archivedPrice: {
    marginTop: Metrics.spacing.sm,
  },
  sheetActions: {
    flexDirection: 'row',
    gap: Metrics.spacing.sm,
  },
  formHint: {
    marginBottom: Metrics.spacing.xs,
  },
  suggestions: {
    gap: Metrics.spacing.xs,
    padding: Metrics.padding.inner,
    marginTop: Metrics.spacing.xs,
    borderRadius: Metrics.radius.md,
    backgroundColor: variable.color.primarySoft,
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Metrics.spacing.sm,
  },
});
