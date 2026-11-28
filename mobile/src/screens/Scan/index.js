import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { ChevronRight, ScanLine, Search } from 'lucide-react-native';
import constants from '../../utils/constants';
import { ScreenTemplate } from '../../components/templates/ScreenTemplate';
import { Button } from '../../components/atoms/Button';
import { Gap } from '../../components/atoms/Gap';
import { TextField } from '../../components/atoms/TextField';
import { QrScannerModal } from '../../components/organisms/QrScannerModal';
import { useScanScreen } from '../../hooks/scan/useScanScreen';
import labelStyles from '../../styles/label-styles';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';
import styles from './styles';

// Pengepul and recycler, opened from Home ("Type a code"). They receive Lots: the sender (bank
// sampah or pengepul) taps Hand over and picks them, and the sender's phone then shows a
// handover QR + short code. Home has the QR scanner; this page adds typing the code + how it works.
const ScanScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const s = useScanScreen();
  const role = useSelector(state => state.user.profile?.role);
  const sender = t(role === constants.role.recycler ? 'common.rolePengepul' : 'common.roleBankSampah');

  return (
    <ScreenTemplate title={t('scan.receiveTitle')} subtitle={t('scan.subtitleHandover', { sender })} onBack={navigation.goBack}>
      <Pressable
        onPress={s.openScanner}
        accessibilityRole="button"
        style={({ pressed }) => [styles.scanCard, pressed && styles.pressed]}>
        <View style={styles.scanIcon}>
          <ScanLine size={Metrics.icon.xl} color={variable.color.primary} />
        </View>
        <View style={styles.flex}>
          <Text style={labelStyles.mediumLightLabel700}>{t('scan.scanHandoverQr')}</Text>
          <Text style={labelStyles.smallLightLabel400}>{t('scan.scanHandoverQrDesc', { sender })}</Text>
        </View>
        <ChevronRight size={Metrics.icon.lg} color={variable.color.light} />
      </Pressable>

      <Gap height={Metrics.spacing.md} />
      <View style={styles.howCard}>
        <Text style={labelStyles.smallDarkLabel700}>{t('scan.howTitle')}</Text>
        {[1, 2, 3].map(n => (
          <View key={n} style={styles.howStep}>
            <View style={styles.howNumber}>
              <Text style={labelStyles.tinyPrimaryLabel700}>{n}</Text>
            </View>
            <Text style={[labelStyles.smallGray15Label400, styles.flex]}>{t(`scan.howStep${n}`, { sender })}</Text>
          </View>
        ))}
      </View>

      <Gap height={Metrics.spacing.lg} />
      <Text style={labelStyles.normalDarkLabel600}>{t('scan.orTypeCode')}</Text>
      <Text style={labelStyles.smallGray15Label400}>{t('scan.typeCodeHint')}</Text>
      <Gap height={Metrics.spacing.sm} />
      <View style={styles.codeRow}>
        <View style={styles.flex}>
          <TextField
            placeholder="SMG-XXXX-XX"
            value={s.code}
            onChangeText={s.setCode}
            autoCapitalize="characters"
            autoCorrect={false}
            onSubmitEditing={s.onSubmitCode}
            returnKeyType="search"
            inputStyle={labelStyles.monospace}
          />
        </View>
        <Button title={t('scan.find')} iconName={Search} onPress={s.onSubmitCode} showSpinner={s.looking} />
      </View>

      <QrScannerModal visible={s.scannerOpen} onClose={s.closeScanner} onScanned={s.onScanned} />
    </ScreenTemplate>
  );
};

export default ScanScreen;
