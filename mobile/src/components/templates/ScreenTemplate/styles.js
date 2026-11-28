import { StyleSheet } from 'react-native';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';

export default StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: variable.color.pageBackground,
  },
  body: {
    flex: 1,
  },
  content: {
    // Fill the screen height so a child can push itself to the middle (EmptyState `fill`).
    flexGrow: 1,
    padding: Metrics.padding.outer,
    paddingBottom: Metrics.spacing.xlg,
  },
  contentWithFooter: {
    paddingBottom: Metrics.spacing.md,
  },
  subtitle: {
    marginTop: Metrics.spacing.xs,
    marginBottom: Metrics.spacing.md,
  },
  titleGap: {
    height: Metrics.spacing.md,
  },
  header: {
    paddingHorizontal: Metrics.padding.outer,
    paddingVertical: Metrics.spacing.sm,
    backgroundColor: variable.color.pageBackground,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: variable.color.borderCard,
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    minHeight: Metrics.touchTarget,
    gap: Metrics.spacing.xs,
  },
  headerTitle: {
    flexShrink: 1,
  },
  footer: {
    paddingHorizontal: Metrics.padding.outer,
    paddingVertical: Metrics.paddingVertical.outer,
    borderTopWidth: 1,
    borderTopColor: variable.color.borderCard,
    backgroundColor: variable.color.light,
  },
});
