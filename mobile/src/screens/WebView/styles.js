import { StyleSheet } from 'react-native';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';

export default StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: variable.color.pageBackground,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
    paddingHorizontal: Metrics.padding.outer,
    paddingVertical: Metrics.spacing.sm,
    backgroundColor: variable.color.pageBackground,
  },
  headerButton: {
    minWidth: Metrics.touchTarget,
    minHeight: Metrics.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
  },
  progressTrack: {
    height: 3,
    backgroundColor: variable.color.borderCard,
  },
  progressBar: {
    height: 3,
    backgroundColor: variable.color.primary,
  },
  web: {
    flex: 1,
    backgroundColor: variable.color.light,
  },
  hidden: {
    display: 'none',
  },
  failed: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Metrics.spacing.md,
    padding: Metrics.padding.outer,
  },
  center: {
    textAlign: 'center',
  },
});
