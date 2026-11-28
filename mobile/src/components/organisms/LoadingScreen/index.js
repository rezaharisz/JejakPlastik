import React from 'react';
import { ActivityIndicator, Modal, View } from 'react-native';
import variable from '../../../styles/variable';
import styles from './styles';

// Full-screen block while a global action runs (state.loading.isLoading), like scwms-app's
// LoadingScreen. It is a Modal (its own window) because react-native-screens draws the screens as
// native views above any plain sibling view, so an absolute overlay would end up underneath them.
// onRequestClose does nothing: Back must not dismiss it while the action is still running.
const LoadingScreen = ({ visible }) => (
  <Modal
    visible={visible}
    transparent
    animationType="fade"
    statusBarTranslucent
    navigationBarTranslucent
    onRequestClose={() => {}}>
    <View style={styles.overlay} accessibilityRole="progressbar" accessibilityLiveRegion="polite">
      <View style={styles.box}>
        <ActivityIndicator size="large" color={variable.color.primary} />
      </View>
    </View>
  </Modal>
);

export { LoadingScreen };
