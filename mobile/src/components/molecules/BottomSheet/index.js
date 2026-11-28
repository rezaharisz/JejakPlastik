import React from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import labelStyles from '../../../styles/label-styles';
import { Metrics } from '../../../styles/metrics';
import styles from './styles';

// Modal sheet from the bottom. `dismissable=false` keeps it open while something is running.
const BottomSheet = ({ visible, title, children, footer, onClose, dismissable = true }) => {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={dismissable ? onClose : undefined}>
      {/* Android draws edge-to-edge, so the window no longer shrinks for the keyboard: pad on both. */}
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <Pressable style={styles.backdrop} onPress={dismissable ? onClose : undefined} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + Metrics.padding.outer }]}>
          <View style={styles.handle} />
          {title ? <Text style={labelStyles.largeDarkLabel700}>{title}</Text> : null}
          <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
          {footer}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export { BottomSheet };
