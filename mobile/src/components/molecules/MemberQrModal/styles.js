import { StyleSheet } from 'react-native';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';

export default StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Metrics.padding.outer,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  card: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: Metrics.spacing.lg,
    paddingHorizontal: Metrics.padding.outer,
    borderRadius: Metrics.radius.lg,
    backgroundColor: variable.color.light,
  },
  close: {
    position: 'absolute',
    top: Metrics.spacing.md,
    right: Metrics.spacing.md,
    zIndex: 1,
  },
  center: {
    textAlign: 'center',
    marginTop: Metrics.spacing.xs,
  },
  qr: {
    padding: Metrics.spacing.sm,
    backgroundColor: variable.color.light,
  },
});
