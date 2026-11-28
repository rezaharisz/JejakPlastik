import { StyleSheet } from 'react-native';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';

export default StyleSheet.create({
  scanCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.md,
    padding: Metrics.padding.outer,
    borderRadius: Metrics.radius.lg,
    backgroundColor: variable.color.primary,
  },
  pressed: {
    opacity: variable.buttonOpacity,
  },
  scanIcon: {
    width: Metrics.icon.xxl + Metrics.spacing.sm,
    height: Metrics.icon.xxl + Metrics.spacing.sm,
    borderRadius: Metrics.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: variable.color.light,
  },
  howCard: {
    gap: Metrics.spacing.sm,
    padding: Metrics.padding.inner,
    borderRadius: Metrics.radius.lg,
    borderWidth: 1,
    borderColor: variable.color.borderCard,
    backgroundColor: variable.color.light,
  },
  howStep: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Metrics.spacing.sm,
  },
  howNumber: {
    width: 22,
    height: 22,
    marginTop: 1,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: variable.color.primarySoft,
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
  },
  flex: {
    flex: 1,
  },
});
