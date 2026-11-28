import { StyleSheet } from 'react-native';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';

export default StyleSheet.create({
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.md,
    padding: Metrics.padding.outer,
    borderRadius: Metrics.radius.lg,
    borderWidth: 1,
    borderColor: variable.color.borderCard,
    backgroundColor: variable.color.light,
  },
  pressed: {
    opacity: 0.7,
  },
  avatar: {
    width: Metrics.icon.xxl + Metrics.spacing.sm,
    height: Metrics.icon.xxl + Metrics.spacing.sm,
    borderRadius: Metrics.radius.circle,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: variable.color.primary,
  },
  flex: {
    flex: 1,
  },
  section: {
    marginBottom: Metrics.spacing.sm,
    marginLeft: Metrics.spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  group: {
    borderRadius: Metrics.radius.lg,
    borderWidth: 1,
    borderColor: variable.color.borderCard,
    overflow: 'hidden',
  },
  version: {
    textAlign: 'center',
  },
});
