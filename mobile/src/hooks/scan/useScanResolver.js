import { useNavigation } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import api from '../../api';
import { Routes } from '../../navigators/config/routes';
import { decodeLotQr, decodeMemberQr } from '../../utils/converter';
import { errorMessage } from '../../utils/errors';
import constants from '../../utils/constants';

// What a scanned or typed code means, for every business role:
//   jpm:1:<wallet>      resident member card   -> new deposit (bank sampah only)
//   jp:1:<lot>:<nonce>  handover QR            -> accept screen
//   SMG-XXXX-XX         typed or printed code  -> accept (offer code) or trace (lot code)
// `resolve(text)` navigates and returns null, or returns a message saying why it could not.
// Used by the Scan tab (pengepul, recycler) and the bank sampah's "New deposit" on Home.
export const useScanResolver = () => {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const profile = useSelector(state => state.user.profile);
  const address = useSelector(state => state.user.walletAddress);

  const lookupCode = async raw => {
    try {
      const found = await api.lookupCode(raw);
      if (found.kind === 'OFFER') {
        if (!found.usable) {
          const mergedInto = String(found.reason ?? '').match(/SMG-[0-9A-Z]{4}-[0-9A-Z]{2}/)?.[0];
          return mergedInto ? t('api.mergedInto', { code: mergedInto }) : t('api.codeUsed');
        }
        if (found.receiver !== address) return t('api.notReceiver');
        navigation.navigate(Routes.AcceptScreen, { lot: found.lot, code: found.code });
        return null;
      }
      navigation.navigate(Routes.TraceScreen, { lot: found.lot, mode: 'origin' });
      return null;
    } catch (e) {
      return errorMessage(e);
    }
  };

  const resolve = async text => {
    const resident = decodeMemberQr(text);
    if (resident) {
      if (profile.role !== constants.role.bankSampah) return t('scan.onlyBank');
      navigation.navigate(Routes.DepositScreen, { resident });
      return null;
    }
    const lotQr = decodeLotQr(text);
    if (lotQr) {
      navigation.navigate(Routes.AcceptScreen, { lot: lotQr.lotAddress, nonce: lotQr.nonce });
      return null;
    }
    if (/^[0-9A-Za-z-\s]{6,12}$/.test(text)) return lookupCode(text);
    return t('appMessage.notJejakQr');
  };

  return resolve;
};
