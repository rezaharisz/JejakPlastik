import { StyleSheet } from 'react-native';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';

export default StyleSheet.create({
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
  },
  subtitle: {
    marginTop: Metrics.spacing.xs,
    marginBottom: Metrics.spacing.md,
  },
  roleItem: {
    marginBottom: Metrics.spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Metrics.spacing.sm,
    marginBottom: Metrics.spacing.xs,
  },
  // Left-aligned like the role cards above it, so it reads as part of the list, not a floating line.
  signInLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
    paddingVertical: Metrics.spacing.sm,
    paddingHorizontal: Metrics.spacing.xs,
  },
  signInText: {
    flexShrink: 1,
  },
  pinBox: {
    gap: Metrics.spacing.sm,
    padding: Metrics.padding.inner,
    borderRadius: Metrics.radius.lg,
    borderWidth: 1,
    borderColor: variable.color.borderCard,
  },
  inline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
  },
  multiline: {
    minHeight: Metrics.touchTarget * 1.6,
    paddingTop: Metrics.spacing.sm,
    textAlignVertical: 'top',
  },
  addressNote: {
    marginTop: Metrics.spacing.xs,
  },
});
