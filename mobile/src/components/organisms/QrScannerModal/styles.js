import { Dimensions, StyleSheet } from 'react-native';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';

const FRAME = Math.min(Dimensions.get('window').width * 0.7, 300);
const CORNER = 28;
const CORNER_WIDTH = 4;
const GLASS = 'rgba(0, 0, 0, 0.45)';

const corner = {
  position: 'absolute',
  width: CORNER,
  height: CORNER,
  borderColor: variable.color.secondary,
};

export default StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: variable.color.dark,
  },
  camera: {
    ...StyleSheet.absoluteFill, // absoluteFillObject no longer exists in RN 0.88
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.md,
    paddingHorizontal: Metrics.padding.outer,
    paddingBottom: Metrics.spacing.sm,
  },
  title: {
    flex: 1,
    textAlign: 'center',
  },
  roundButton: {
    width: Metrics.touchTarget,
    height: Metrics.touchTarget,
    borderRadius: Metrics.radius.circle,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: GLASS,
  },
  roundButtonOn: {
    backgroundColor: variable.color.secondary,
  },
  roundButtonSpacer: {
    width: Metrics.touchTarget,
  },
  middle: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Metrics.padding.outer,
  },
  frame: {
    width: FRAME,
    height: FRAME,
    alignItems: 'center',
    justifyContent: 'center',
  },
  corner,
  topLeft: { top: 0, left: 0, borderTopWidth: CORNER_WIDTH, borderLeftWidth: CORNER_WIDTH, borderTopLeftRadius: Metrics.radius.md },
  topRight: { top: 0, right: 0, borderTopWidth: CORNER_WIDTH, borderRightWidth: CORNER_WIDTH, borderTopRightRadius: Metrics.radius.md },
  bottomLeft: { bottom: 0, left: 0, borderBottomWidth: CORNER_WIDTH, borderLeftWidth: CORNER_WIDTH, borderBottomLeftRadius: Metrics.radius.md },
  bottomRight: { bottom: 0, right: 0, borderBottomWidth: CORNER_WIDTH, borderRightWidth: CORNER_WIDTH, borderBottomRightRadius: Metrics.radius.md },
  hint: {
    marginTop: Metrics.spacing.lg,
    paddingHorizontal: Metrics.spacing.md,
    paddingVertical: Metrics.spacing.xs,
    borderRadius: Metrics.radius.circle,
    backgroundColor: GLASS,
    overflow: 'hidden',
    textAlign: 'center',
  },
  permission: {
    alignItems: 'center',
    gap: Metrics.spacing.md,
    maxWidth: 320,
  },
  center: {
    textAlign: 'center',
  },
  errorBox: {
    position: 'absolute',
    bottom: Metrics.spacing.lg,
    left: Metrics.padding.outer,
    right: Metrics.padding.outer,
    padding: Metrics.padding.inner,
    borderRadius: Metrics.radius.md,
    backgroundColor: variable.color.warning,
  },
  bottomBar: {
    alignItems: 'center',
    paddingTop: Metrics.spacing.md,
    paddingHorizontal: Metrics.padding.outer,
  },
  galleryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
    minHeight: Metrics.touchTarget + 4,
    paddingHorizontal: Metrics.spacing.lg,
    borderRadius: Metrics.radius.circle,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.5)',
    backgroundColor: GLASS,
  },
  pressed: {
    opacity: 0.7,
  },
});
