import { StyleSheet } from 'react-native';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';

export default StyleSheet.create({
  day: {
    marginBottom: Metrics.spacing.lg,
  },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
    marginBottom: Metrics.spacing.sm,
    paddingHorizontal: Metrics.spacing.xs,
  },
  group: {
    borderRadius: Metrics.radius.lg,
    borderWidth: 1,
    borderColor: variable.color.borderCard,
    backgroundColor: variable.color.light,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
    padding: Metrics.padding.inner,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: variable.color.borderCard,
  },
  pressed: {
    opacity: variable.buttonOpacity,
  },
  icon: {
    width: Metrics.icon.xl,
    height: Metrics.icon.xl,
    borderRadius: Metrics.icon.xl / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconIn: {
    backgroundColor: variable.color.primarySoft,
  },
  iconOut: {
    backgroundColor: variable.color.orangeSoft,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
  },
  flex: {
    flex: 1,
  },
});
