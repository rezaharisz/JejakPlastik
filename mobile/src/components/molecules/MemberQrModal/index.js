import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import QRCode from 'react-native-qrcode-svg';
import { X } from 'lucide-react-native';
import { Gap } from '../../atoms/Gap';
import { encodeMemberQr, shortAddress } from '../../../utils/converter';
import labelStyles from '../../../styles/label-styles';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';
import styles from './styles';

// The resident's member card: the bank sampah scans this QR to start a deposit for them.
const MemberQrModal = ({ visible, onClose, name, address }) => {
  const { t } = useTranslation();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel={t('common.close')}>
        {/* Inner Pressable swallows taps so tapping the card does not close it. */}
        <Pressable style={styles.card} onPress={() => {}}>
          <Pressable style={styles.close} onPress={onClose} hitSlop={Metrics.spacing.sm} accessibilityRole="button" accessibilityLabel={t('common.close')}>
            <X size={Metrics.icon.lg} color={variable.color.gray15} />
          </Pressable>
          <Text style={labelStyles.largeDarkLabel700}>{t('home.memberCard')}</Text>
          <Text style={[labelStyles.smallGray15Label400, styles.center]}>{t('home.memberCardDesc')}</Text>
          <Gap height={Metrics.spacing.md} />
          <View style={styles.qr}>
            {address ? <QRCode value={encodeMemberQr(address)} size={Metrics.qr.lg} color={variable.color.primaryDark} /> : null}
          </View>
          <Gap height={Metrics.spacing.md} />
          <Text style={labelStyles.mediumDarkLabel600}>{name}</Text>
          <Text style={[labelStyles.smallGray15Label400, labelStyles.monospace]}>{shortAddress(address)}</Text>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

export { MemberQrModal };
