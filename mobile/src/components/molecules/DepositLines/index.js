import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { formatKg, formatRupiah } from '../../../utils/converter';
import { materialLabel } from '../../../utils/lot';
import labelStyles from '../../../styles/label-styles';
import styles from './styles';

// Building blocks of a deposit receipt or estimate:
//   <DepositItemsCard>
//     <DepositItemLine item={...} code="SMG-..." />   one per plastic type
//     <DepositTotalLine label="Total · 2 kg" amount="Rp4.800" />
//   </DepositItemsCard>

const DepositItemsCard = ({ children }) => <View style={styles.card}>{children}</View>;

/** "Botol bening (PET)  1,2 kg × Rp3.000/kg  [SMG-…]  Rp3.600". item.amountRp or item.estimatedRp. */
const DepositItemLine = ({ item, code, last = false }) => {
  const { t } = useTranslation();
  return (
    <View style={[styles.line, !last && styles.divider]}>
      <View style={styles.flex}>
        <Text style={labelStyles.normalDarkLabel600}>{materialLabel(t, item.material, item.materialName)}</Text>
        <Text style={labelStyles.smallGray15Label400}>
          {formatKg(item.grams)} × {formatRupiah(item.rpPerKg)}/kg
        </Text>
        {code ? <Text style={[labelStyles.smallGray15Label500, labelStyles.monospace]}>{code}</Text> : null}
      </View>
      <Text style={labelStyles.normalDarkLabel700}>{formatRupiah(item.amountRp ?? item.estimatedRp)}</Text>
    </View>
  );
};

/** Bold total; `divider` draws the line above it (off when it is the only line in the card). */
const DepositTotalLine = ({ label, amount, divider = true }) => (
  <View style={[styles.line, divider && styles.total]}>
    <Text style={[labelStyles.normalDarkLabel700, styles.flex]}>{label}</Text>
    <Text style={labelStyles.mediumPrimaryLabel700}>{amount}</Text>
  </View>
);

export { DepositItemsCard, DepositItemLine, DepositTotalLine };
