import Toast from 'react-native-toast-message';
import i18n from '../../i18n';

// Server error texts (English) -> translation keys in the `api` section.
const KNOWN = [
  ['already been used', 'api.codeUsed'],
  ['was not offered to you', 'api.notReceiver'],
  ['Only the current holder', 'api.notHolder'],
  ['no longer active', 'api.notActive'],
  ['All Lots must be active', 'api.notActive'],
  ['weigh more than the original', 'api.splitTooHeavy'],
  ['not verified', 'api.notVerified'],
  ['Unknown handover code', 'api.unknownCode'],
  ['Unknown code', 'api.unknownCode'],
  ['Lot not found', 'api.unknownCode'],
  ['Took too long to sign', 'api.tooSlow'],
  ['Server restarted', 'api.tooSlow'],
  ['Receiver is not registered', 'api.receiverNotRegistered'],
  ['Resident is not registered', 'api.residentNotRegistered'],
  ['Bank sampah is not registered', 'api.bankNotRegistered'],
  ['is not accepted by this bank sampah', 'api.materialUnavailable'],
  ['another role', 'api.otherRole'],
  ['already used by another account', 'api.phoneTaken'],
  ['Address is required', 'address.streetRequired'],
  ['REJECTED', 'api.rejected'],
  ['Request signature expired', 'api.clockWrong'],
  ['Request not signed', 'api.notSigned'],
  ['Request already used', 'api.notSigned'],
  ['Not allowed for this account', 'api.notYours'],
  ['timeout', 'api.timeout'],
  ['network', 'api.network'],
];

export const errorMessage = error => {
  const text = String(error?.message ?? error ?? '');
  const match = KNOWN.find(([needle]) => text.includes(needle));
  return match ? i18n.t(match[1]) : text || i18n.t('appMessage.errorDesc');
};

export const showError = error =>
  Toast.show({ type: 'error', text1: i18n.t('appMessage.errorTitle'), text2: errorMessage(error) });

export const showSuccess = (text1, text2) => Toast.show({ type: 'success', text1, text2 });
