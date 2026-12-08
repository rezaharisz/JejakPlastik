import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { ArrowRight, ExternalLink, MapPin } from 'lucide-react-native';
import { Pill } from '../../atoms/Pill';
import { explorerTxUrl } from '../../../api';
import { Routes } from '../../../navigators/config/routes';
import { formatDate, formatKg } from '../../../utils/converter';
import { MATERIAL_COLOR, STATUS_TONE, materialLabel, statusLabelKey } from '../../../utils/lot';
import labelStyles from '../../../styles/label-styles';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';
import styles from './styles';

// One Lot in a trace tree, with its handovers, then its related Lots indented below.
// childrenKey: 'parentLots' (where it came from) or 'childLots' (where it went).
const TraceNode = ({ node, childrenKey, highlight }) => {
  const { t } = useTranslation();
  const navigation = useNavigation();
  if (!node) return null;
  const related = node[childrenKey] ?? [];
  const isHighlighted = highlight === node.address;

  return (
    <View>
      <View style={[styles.card, isHighlighted && styles.cardHighlight]}>
        <View style={styles.row}>
          <Text style={[labelStyles.smallDarkLabel600, labelStyles.monospace]}>{node.code}</Text>
          <Pill label={t(statusLabelKey(node.status))} tone={STATUS_TONE[node.status]} />
        </View>
        <View style={styles.row}>
          <Text style={labelStyles.mediumDarkLabel700}>{formatKg(node.weightGrams)}</Text>
          <Pill label={materialLabel(t, node.material, node.materialName)} color={MATERIAL_COLOR[node.material]} />
        </View>
        <View style={styles.meta}>
          {node.originAreaName ? (
            <View style={styles.metaItem}>
              <MapPin size={Metrics.icon.sm - 4} color={variable.color.gray15} />
              <Text style={labelStyles.tinyGray15Label400}>{node.originAreaName}</Text>
            </View>
          ) : null}
          {node.holderName ? (
            <Text style={labelStyles.tinyGray15Label400}>{t('trace.heldBy', { name: node.holderName })}</Text>
          ) : null}
          <Text style={labelStyles.tinyGray15Label400}>{formatDate(node.createdAt)}</Text>
        </View>
        {node.deposit ? (
          <Text style={labelStyles.tinyGray15Label400}>
            {t(node.deposit.confirmedBy === 'RESIDENT_PHONE' ? 'trace.confirmedByResident' : 'trace.confirmedByOperator')}
            {node.deposit.bankName ? ` · ${node.deposit.bankName}` : ''}
          </Text>
        ) : null}
        {(node.handovers ?? []).map(h => (
          <Pressable key={h.tx} style={styles.handover} onPress={() => navigation.navigate(Routes.WebViewScreen, { url: explorerTxUrl(h.tx), title: t('web.solana') })}>
            <Text style={labelStyles.tinyDarkLabel400}>{h.fromName}</Text>
            <ArrowRight size={Metrics.icon.sm - 4} color={variable.color.primary} />
            <Text style={[labelStyles.tinyDarkLabel600, styles.flex]}>
              {h.toName} · {formatKg(h.grams)}
            </Text>
            <ExternalLink size={Metrics.icon.sm - 4} color={variable.color.primary} />
          </Pressable>
        ))}
      </View>
      {related.length ? (
        <View style={styles.children}>
          {related.length > 1 || childrenKey === 'childLots' ? (
            <Text style={[labelStyles.tinyGray15Label500, styles.relation]}>
              {t(childrenKey === 'childLots' ? relationForward(related) : 'trace.mergedFrom', { count: related.length })}
            </Text>
          ) : null}
          {related.map(child => (
            <TraceNode key={child.address} node={child} childrenKey={childrenKey} highlight={highlight} />
          ))}
        </View>
      ) : null}
    </View>
  );
};

const relationForward = related => (related.length > 1 ? 'trace.splitInto' : 'trace.mergedInto');

export { TraceNode };
