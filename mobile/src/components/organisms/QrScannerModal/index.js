import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { CameraView, scanFromURLAsync, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Flashlight, FlashlightOff, ImageIcon, X } from 'lucide-react-native';
import { Button } from '../../atoms/Button';
import labelStyles from '../../../styles/label-styles';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';
import styles from './styles';

const ERROR_MS = 2500;

/**
 * Full-screen QR scanner: live camera, or a photo from the gallery.
 * `onScanned(data)` may return a promise. Resolve to an error text to show it here and keep
 * scanning (e.g. "not a JejakPlastik code"); resolve to nothing when the code was handled, and the
 * parent closes the modal.
 */
const QrScannerModal = ({ visible, onClose, onScanned, title, hint }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const locked = useRef(false);
  const errorTimer = useRef(null);

  // Fresh state every time it opens; ask for the camera straight away the first time.
  useEffect(() => {
    if (!visible) return undefined;
    locked.current = false;
    setBusy(false);
    setError(null);
    setTorch(false);
    if (permission && !permission.granted && permission.canAskAgain) requestPermission();
    return () => clearTimeout(errorTimer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const showError = text => {
    setError(text);
    clearTimeout(errorTimer.current);
    errorTimer.current = setTimeout(() => {
      setError(null);
      locked.current = false;
    }, ERROR_MS);
  };

  const handle = async data => {
    if (locked.current || !data) return;
    locked.current = true;
    setBusy(true);
    try {
      const problem = await onScanned(String(data).trim());
      if (problem) showError(problem);
    } finally {
      setBusy(false);
    }
  };

  const pickFromGallery = async () => {
    if (locked.current) return;
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (picked.canceled || !picked.assets?.[0]?.uri) return;
    setBusy(true);
    try {
      const found = await scanFromURLAsync(picked.assets[0].uri, ['qr']);
      if (!found?.length) {
        locked.current = true;
        showError(t('scan.noQrInImage'));
        return;
      }
      await handle(found[0].data);
    } catch {
      locked.current = true;
      showError(t('scan.noQrInImage'));
    } finally {
      setBusy(false);
    }
  };

  const granted = permission?.granted;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={styles.root}>
        {/* Light icons on the dark camera; unmounting restores the app's dark status bar. */}
        {visible ? <StatusBar style="light" /> : null}
        {granted && visible ? (
          <CameraView
            style={styles.camera}
            facing="back"
            enableTorch={torch}
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={busy || error ? undefined : ({ data }) => handle(data)}
          />
        ) : null}

        {/* Top bar */}
        <View style={[styles.topBar, { paddingTop: insets.top + Metrics.spacing.sm }]}>
          <Pressable onPress={onClose} style={styles.roundButton} hitSlop={Metrics.spacing.sm} accessibilityRole="button" accessibilityLabel={t('common.close')}>
            <X size={Metrics.icon.lg} color={variable.color.light} />
          </Pressable>
          <Text style={[labelStyles.mediumLightLabel700, styles.title]} numberOfLines={1}>
            {title ?? t('scan.scanQr')}
          </Text>
          {granted ? (
            <Pressable
              onPress={() => setTorch(v => !v)}
              style={[styles.roundButton, torch && styles.roundButtonOn]}
              hitSlop={Metrics.spacing.sm}
              accessibilityRole="button"
              accessibilityLabel={t('scan.flashlight')}>
              {torch ? (
                <Flashlight size={Metrics.icon.lg} color={variable.color.dark} />
              ) : (
                <FlashlightOff size={Metrics.icon.lg} color={variable.color.light} />
              )}
            </Pressable>
          ) : (
            <View style={styles.roundButtonSpacer} />
          )}
        </View>

        {/* Middle: aiming frame, or the camera permission prompt */}
        <View style={styles.middle} pointerEvents="box-none">
          {granted ? (
            <>
              <View style={styles.frame}>
                <View style={[styles.corner, styles.topLeft]} />
                <View style={[styles.corner, styles.topRight]} />
                <View style={[styles.corner, styles.bottomLeft]} />
                <View style={[styles.corner, styles.bottomRight]} />
                {busy ? <ActivityIndicator size="large" color={variable.color.light} /> : null}
              </View>
              <Text style={[labelStyles.smallLightLabel500, styles.hint]}>{hint ?? t('scan.pointCamera')}</Text>
            </>
          ) : (
            <View style={styles.permission}>
              <Camera size={Metrics.icon.xxl} color={variable.color.light} />
              <Text style={[labelStyles.normalLightLabel500, styles.center]}>{t('scan.cameraNeeded')}</Text>
              {permission && !permission.canAskAgain ? (
                <Text style={[labelStyles.smallLightLabel400, styles.center]}>{t('scan.cameraBlocked')}</Text>
              ) : (
                <Button title={t('scan.allowCamera')} size="small" onPress={requestPermission} />
              )}
            </View>
          )}
          {error ? (
            <View style={styles.errorBox} accessibilityLiveRegion="assertive">
              <Text style={[labelStyles.smallLightLabel600, styles.center]}>{error}</Text>
            </View>
          ) : null}
        </View>

        {/* Bottom: gallery */}
        <View style={[styles.bottomBar, { paddingBottom: insets.bottom + Metrics.spacing.lg }]}>
          <Pressable
            onPress={pickFromGallery}
            disabled={busy}
            style={({ pressed }) => [styles.galleryButton, pressed && styles.pressed]}
            accessibilityRole="button">
            <ImageIcon size={Metrics.icon.md} color={variable.color.light} />
            <Text style={labelStyles.normalLightLabel600}>{t('scan.fromGallery')}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

export { QrScannerModal };
