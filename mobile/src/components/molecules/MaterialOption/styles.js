import { StyleSheet } from 'react-native';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';

const BOX = 22;

export default StyleSheet.create({
  card: {
    borderRadius: Metrics.radius.lg,
    borderWidth: 1,
    borderColor: variable.color.borderCard,
    backgroundColor: variable.color.light,
    overflow: 'hidden',
  },
  cardSelected: {
    borderWidth: 2,
    borderColor: variable.color.primary,
    backgroundColor: variable.color.primarySoft,
  },
  cardDisabled: {
    opacity: variable.disabledOpacity,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.md,
    padding: Metrics.padding.inner,
  },
  pressed: {
    opacity: variable.buttonOpacity,
  },
  box: {
    width: BOX,
    height: BOX,
    borderRadius: Metrics.radius.sm,
    borderWidth: 2,
    borderColor: variable.color.hint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxSelected: {
    borderColor: variable.color.primary,
    backgroundColor: variable.color.primary,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Metrics.spacing.sm,
  },
  code: {
    paddingHorizontal: Metrics.spacing.sm,
    paddingVertical: 1,
    borderRadius: Metrics.radius.circle,
  },
  price: {
    alignItems: 'flex-end',
  },
  extra: {
    paddingHorizontal: Metrics.padding.inner,
    paddingBottom: Metrics.padding.inner,
  },
});
