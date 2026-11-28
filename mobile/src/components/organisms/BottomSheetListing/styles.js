import { StyleSheet } from 'react-native';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';
import { sheetEdge } from '../../molecules/BottomSheet/styles';

export default StyleSheet.create({
  // Same edge as the plain BottomSheet, so every sheet in the app looks alike.
  background: {
    borderTopLeftRadius: Metrics.radius.lg,
    borderTopRightRadius: Metrics.radius.lg,
    backgroundColor: variable.color.light,
    ...sheetEdge,
  },
  handle: {
    backgroundColor: variable.color.hint,
  },
  stickyHeader: {
    paddingHorizontal: Metrics.padding.outer,
    paddingBottom: Metrics.spacing.sm,
    backgroundColor: variable.color.light,
    borderBottomWidth: 1,
    borderBottomColor: variable.color.borderCard,
  },
  title: {
    alignSelf: 'center',
    marginBottom: Metrics.spacing.sm,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
    minHeight: Metrics.touchTarget,
    paddingHorizontal: Metrics.padding.inner,
    borderRadius: Metrics.radius.md,
    backgroundColor: variable.color.fieldBackground,
  },
  searchField: {
    flex: 1,
    paddingVertical: Metrics.spacing.sm,
  },
  listContent: {
    paddingHorizontal: Metrics.padding.outer,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
    minHeight: Metrics.touchTarget,
    paddingVertical: Metrics.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: variable.color.borderCard,
  },
  pressed: {
    opacity: variable.buttonOpacity,
  },
  flex: {
    flex: 1,
  },
  empty: {
    marginTop: Metrics.spacing.lg,
    textAlign: 'center',
  },
});
