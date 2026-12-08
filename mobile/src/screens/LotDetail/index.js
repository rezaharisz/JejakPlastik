import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import QRCode from 'react-native-qrcode-svg';
import { AlertTriangle, ChevronRight, GitBranch, Recycle, Route, Send, Share2, Split, Users, X } from 'lucide-react-native';
import { ScreenTemplate } from '../../components/templates/ScreenTemplate';
import { Button } from '../../components/atoms/Button';
import { Gap } from '../../components/atoms/Gap';
import { Pill } from '../../components/atoms/Pill';
import { TextField } from '../../components/atoms/TextField';
import { BottomSheet } from '../../components/molecules/BottomSheet';
import { EmptyState } from '../../components/molecules/EmptyState';
import { InfoRow } from '../../components/molecules/InfoRow';
import { useLotDetail } from '../../hooks/lot/useLotDetail';
import { Routes } from '../../navigators/config/routes';
import { encodeLotQr, formatDate, formatKg } from '../../utils/converter';
import { errorMessage } from '../../utils/errors';
import { MATERIAL_COLOR, STATUS_TONE, materialLabel, statusLabelKey } from '../../utils/lot';
import { areaLabel } from '../../utils/region';
import constants from '../../utils/constants';
import labelStyles from '../../styles/label-styles';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';
import styles from './styles';

const LotDetailScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const d = useLotDetail();
  const { lot } = d;

  if (!lot) {
    return (
      <ScreenTemplate title={t('lot.title')} onBack={navigation.goBack}>
        {d.loadError ? <EmptyState title={errorMessage(d.loadError)} /> : <ActivityIndicator color={variable.color.primary} />}
      </ScreenTemplate>
    );
  }

  const { status } = lot;
  const S = constants.lotStatus;

  return (
    <ScreenTemplate title={lot.code} onBack={navigation.goBack}>
      <View style={styles.headRow}>
        <Text style={labelStyles.extraHugeDarkLabel700}>{formatKg(lot.weightGrams)}</Text>
        <Pill label={materialLabel(t, lot.material, lot.materialName)} color={MATERIAL_COLOR[lot.material]} />
        <View style={styles.flex} />
        <Pill label={t(statusLabelKey(status))} tone={STATUS_TONE[status]} />
      </View>
      <Gap height={Metrics.spacing.sm} />
      <InfoRow label={t('lot.origin')} value={lot.origin?.code ? areaLabel(lot.origin) : (lot.originAreaName ?? '-')} />
      <InfoRow label={t('lot.holder')} value={lot.holderName ?? '-'} />
      <InfoRow label={t('lot.kind')} value={t(lot.parents.length === 0 ? 'lot.kindDeposit' : lot.parents.length === 1 ? 'lot.kindSplit' : 'lot.kindMerged', { count: lot.parents.length })} />
      <InfoRow label={t('lot.created')} value={formatDate(lot.createdAt)} last />
      <Gap height={Metrics.spacing.md} />

      {/* Open offer: show the handover QR and one-time code */}
      {status === S.offered && d.isHolder ? (
        <View style={styles.offerCard}>
          <Text style={labelStyles.normalDarkLabel600}>{t('lot.offeredTo', { name: lot.offeredToName })}</Text>
          <Text style={[labelStyles.smallGray15Label400, styles.center]}>{t('lot.offerHint')}</Text>
          <QRCode value={encodeLotQr(lot.address, lot.nonce)} size={Metrics.qr.md} color={variable.color.primaryDark} />
          {lot.offerCode ? (
            <Text style={[labelStyles.hugePrimaryDarkLabel700, labelStyles.monospace]} selectable>
              {lot.offerCode}
            </Text>
          ) : null}
          <View style={styles.inlineButtons}>
            <Button title={t('lot.share')} size="small" variant="light" iconName={Share2} onPress={d.onShare} wrapperStyle={styles.flex} />
            <Button
              title={t('lot.cancelOffer')}
              size="small"
              variant="bordered"
              iconName={X}
              onPress={d.onCancelOffer}
              showSpinner={d.busy === 'cancel'}
              wrapperStyle={styles.flex}
            />
          </View>
          <View style={styles.inline}>
            <ActivityIndicator size="small" color={variable.color.primary} />
            <Text style={labelStyles.tinyGray15Label400}>{t('lot.waitingReceiver')}</Text>
          </View>
        </View>
      ) : null}

      {/* Weight mismatch */}
      {status === S.flagged ? (
        <View style={styles.flagCard}>
          <View style={styles.inline}>
            <AlertTriangle size={Metrics.icon.md} color={variable.color.orange} />
            <Text style={labelStyles.normalDarkLabel700}>{t('lot.flagTitle')}</Text>
          </View>
          <Text style={labelStyles.smallDarkLabel400}>
            {t('lot.flagDesc', { declared: formatKg(lot.weightGrams), received: formatKg(lot.pendingGrams), name: lot.offeredToName })}
          </Text>
          {d.isHolder ? (
            <Text style={labelStyles.smallGray15Label400}>
              {t('lot.flagOutcome', { received: formatKg(lot.pendingGrams), declared: formatKg(lot.weightGrams), name: lot.offeredToName })}
            </Text>
          ) : null}
          {d.isHolder ? (
            <View style={styles.inlineButtons}>
              <Button
                title={t('lot.flagDisagree')}
                variant="bordered"
                size="small"
                onPress={() => d.onResolve(false)}
                showSpinner={d.busy === 'disagree'}
                wrapperStyle={styles.flex}
              />
              <Button
                title={t('lot.flagAgree')}
                size="small"
                onPress={() => d.onResolve(true)}
                showSpinner={d.busy === 'agree'}
                wrapperStyle={styles.flex}
              />
            </View>
          ) : (
            <Text style={labelStyles.smallGray15Label400}>{t('lot.flagWaitingSender')}</Text>
          )}
        </View>
      ) : null}

      {/* Final state: locked on Solana */}
      {status === S.recycled ? (
        <View style={styles.recycledCard}>
          <View style={styles.inline}>
            <Recycle size={Metrics.icon.md} color={variable.color.light} />
            <Text style={[labelStyles.normalLightLabel700, styles.flex]}>
              {t('lot.recycledBy', { name: lot.holderName ?? '-' })}
            </Text>
          </View>
          {lot.recycled?.at ? <Text style={labelStyles.smallLightLabel400}>{formatDate(lot.recycled.at)}</Text> : null}
          <Text style={labelStyles.smallLightLabel400}>{t('lot.recycledLocked')}</Text>
        </View>
      ) : null}

      {/* Holder actions on an active Lot */}
      {status === S.active && d.isHolder ? (
        <>
          {d.canHandOver ? (
            <>
              <Button title={t('lot.handOver')} iconName={Send} onPress={d.openOffer} showSpinner={d.busy === 'offer'} />
              <Gap height={Metrics.spacing.sm} />
            </>
          ) : (
            <>
              {/* Recycler: the last step. Processing the plastic is confirmed here, once. */}
              <Button
                title={t('lot.markRecycled')}
                iconName={Recycle}
                onPress={() => d.setSheet('recycle')}
                showSpinner={d.busy === 'recycle'}
              />
              <Gap height={Metrics.spacing.sm} />
            </>
          )}
          <Button
            title={t('lot.split')}
            variant="bordered"
            iconName={Split}
            onPress={() => d.setSheet('split')}
            showSpinner={d.busy === 'split'}
          />
          <Gap height={Metrics.spacing.sm} />
        </>
      ) : null}

      <Button
        title={t('trace.whereFrom')}
        variant="light"
        iconName={GitBranch}
        onPress={() => navigation.navigate(Routes.TraceScreen, { lot: lot.address, mode: 'origin' })}
      />
      {lot.children.length ? (
        <>
          <Gap height={Metrics.spacing.sm} />
          <Button
            title={t('trace.whereTo')}
            variant="light"
            iconName={Route}
            onPress={() => navigation.navigate(Routes.TraceScreen, { lot: lot.address, mode: 'journey' })}
          />
        </>
      ) : null}

      <BottomSheet visible={d.sheet === 'offer'} title={t('lot.chooseReceiver')} onClose={() => d.setSheet(null)}>
        {d.receivers === null ? (
          <ActivityIndicator color={variable.color.primary} />
        ) : d.receiversError ? (
          <EmptyState title={errorMessage(d.receiversError)} />
        ) : d.receivers.length === 0 ? (
          <EmptyState
            icon={Users}
            title={t('lot.noReceivers')}
            description={t('lot.noReceiversDesc', {
              roles: d.receiverRoles.map(r => t(`lot.role${r}`)).join(` ${t('lot.or')} `),
            })}
          />
        ) : (
          d.receivers.map(r => (
            <Pressable key={r.address} style={styles.receiverRow} onPress={() => d.onOffer(r)}>
              <View style={styles.flex}>
                <Text style={labelStyles.normalDarkLabel600}>{r.orgName}</Text>
                <Text style={labelStyles.tinyGray15Label400}>
                  {t(`lot.role${r.role}`)} · {areaLabel(r.area)}
                </Text>
              </View>
              <ChevronRight size={Metrics.icon.md} color={variable.color.hint} />
            </Pressable>
          ))
        )}
      </BottomSheet>

      <BottomSheet
        visible={d.sheet === 'split'}
        title={t('lot.splitTitle')}
        onClose={() => d.setSheet(null)}
        footer={<Button title={t('lot.split')} onPress={d.onSplit} isActive={Boolean(d.splitValid)} />}>
        <Text style={labelStyles.smallGray15Label400}>{t('lot.splitHint', { weight: formatKg(lot.weightGrams) })}</Text>
        <Gap height={Metrics.spacing.md} />
        <TextField label={t('lot.partA')} value={d.splitA} onChangeText={d.setSplitA} keyboardType="decimal-pad" placeholder="0,0" />
        <Gap height={Metrics.spacing.sm} />
        <TextField label={t('lot.partB')} value={d.splitB} onChangeText={d.setSplitB} keyboardType="decimal-pad" placeholder="0,0" />
      </BottomSheet>

      <BottomSheet
        visible={d.sheet === 'recycle'}
        title={t('lot.markRecycledTitle')}
        onClose={() => d.setSheet(null)}
        footer={
          <View style={styles.inlineButtons}>
            <Button title={t('common.cancel')} variant="bordered" onPress={() => d.setSheet(null)} wrapperStyle={styles.flex} />
            <Button title={t('lot.markRecycledConfirm')} iconName={Recycle} onPress={d.onRecycle} wrapperStyle={styles.flex} />
          </View>
        }>
        <Text style={labelStyles.normalDarkLabel400}>
          {t('lot.markRecycledDesc', {
            code: lot.code,
            weight: formatKg(lot.weightGrams),
            material: materialLabel(t, lot.material, lot.materialName),
          })}
        </Text>
        <Gap height={Metrics.spacing.sm} />
        <View style={styles.inline}>
          <AlertTriangle size={Metrics.icon.sm} color={variable.color.orange} />
          <Text style={[labelStyles.smallDarkLabel400, styles.flex]}>{t('lot.markRecycledWarn')}</Text>
        </View>
      </BottomSheet>
    </ScreenTemplate>
  );
};

export default LotDetailScreen;
