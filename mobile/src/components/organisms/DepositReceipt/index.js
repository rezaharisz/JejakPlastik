import React from 'react';
import { Share, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, ExternalLink, Share2 } from 'lucide-react-native';
import { Button } from '../../atoms/Button';
import { Gap } from '../../atoms/Gap';
import { InfoRow } from '../../molecules/InfoRow';
import { DepositItemLine, DepositItemsCard, DepositTotalLine } from '../../molecules/DepositLines';
import { explorerTxUrl, traceUrl } from '../../../api';
import { Routes } from '../../../navigators/config/routes';
import { formatKg, formatRupiah } from '../../../utils/converter';
import { materialLabel } from '../../../utils/lot';
import labelStyles from '../../../styles/label-styles';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';
import styles from './styles';

/**
 * A recorded deposit: amount, one line per plastic type (each with its Lot code), total,
 * who confirmed, WhatsApp share and the Solana link. Used right after recording and when a
 * deposit is opened again from the history.
 *   lines: [{ material, grams, rpPerKg, amountRp, code, lot }]
 */
const DepositReceipt = ({ heading, lines, amountRp, residentName, confirmedBy, tx }) => {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const totalGrams = lines.reduce((s, l) => s + l.grams, 0);

  const onShare = () => {
    const shareLines = lines
      .map(l =>
        t('deposit.shareLine', {
          weight: formatKg(l.grams),
          material: materialLabel(t, l.material, l.materialName),
          amount: formatRupiah(l.amountRp),
          code: l.code,
          url: traceUrl(l.code),
        }),
      )
      .join('\n');
    Share.share({ message: t('deposit.shareText', { name: residentName, lines: shareLines, amount: formatRupiah(amountRp) }) });
  };

  return (
    <>
      <View style={styles.head} accessibilityRole="header">
        <CheckCircle2 size={Metrics.icon.xxl} color={variable.color.primary} />
        <Text style={labelStyles.normalPrimaryLabel600}>{heading}</Text>
        <Text style={labelStyles.extraHugeDarkLabel700}>{formatRupiah(amountRp)}</Text>
        <Text style={labelStyles.smallGray15Label400}>{t('deposit.creditedTo', { name: residentName })}</Text>
      </View>
      <DepositItemsCard>
        {lines.map((l, i) => (
          <DepositItemLine key={l.lot ?? l.material} item={l} code={l.code} last={i === lines.length - 1} />
        ))}
        <DepositTotalLine label={t('deposit.total', { weight: formatKg(totalGrams) })} amount={formatRupiah(amountRp)} />
      </DepositItemsCard>
      <Text style={[labelStyles.tinyGray15Label400, styles.note]}>{t('deposit.oneLotPerType')}</Text>
      <Gap height={Metrics.spacing.sm} />
      <InfoRow
        label={t('deposit.confirmedBy')}
        value={t(confirmedBy === 'OPERATOR' ? 'trace.confirmedByOperator' : 'trace.confirmedByResident')}
        last
      />
      <Gap height={Metrics.spacing.md} />
      <Button title={t('deposit.shareReceipt')} size="small" iconName={Share2} onPress={onShare} />
      {tx ? (
        <>
          <Gap height={Metrics.spacing.sm} />
          <Button
            title={t('common.viewOnSolana')}
            variant="light"
            size="small"
            iconName={ExternalLink}
            onPress={() => navigation.navigate(Routes.WebViewScreen, { url: explorerTxUrl(tx), title: t('web.solana') })}
          />
        </>
      ) : null}
    </>
  );
};

export { DepositReceipt };
