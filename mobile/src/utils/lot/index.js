import variable from '../../styles/variable';
import constants from '../constants';

// Display helpers shared by Lot cards, detail and trace screens.
export const STATUS_TONE = {
  [constants.lotStatus.active]: 'ok',
  [constants.lotStatus.offered]: 'info',
  [constants.lotStatus.flagged]: 'warn',
  [constants.lotStatus.merged]: 'muted',
  [constants.lotStatus.split]: 'muted',
  [constants.lotStatus.recycled]: 'done',
};

export const statusLabelKey = status => `lot.status${status}`;

export const MATERIAL_COLOR = {
  PET: variable.color.materialPet,
  HDPE: variable.color.materialHdpe,
  PP: variable.color.materialPp,
  LDPE: variable.color.materialLdpe,
  MIXED: variable.color.materialMixed,
};

// Resin identification number stamped in the triangle on the item (MIXED has none).
export const MATERIAL_NUMBER = { PET: 1, HDPE: 2, LDPE: 4, PP: 5 };

/** Everyday name with the code, e.g. "Botol bening (PET)". Falls back to the code. */
export const materialLabel = (t, code, customName) => {
  if (code?.startsWith('CUSTOM:')) return customName || t('catalog.customType');
  const name = t(`material.${code}.name`, { defaultValue: '' });
  return name ? `${name} (${code})` : code;
};

/** Which role a holder usually hands a Lot to next (listed first). */
export const NEXT_ROLE = {
  [constants.role.bankSampah]: constants.role.pengepul,
  [constants.role.pengepul]: constants.role.recycler,
};

/** Who may receive a Lot from each role (same rule as the server). A recycler is the last step. */
export const HANDOVER_TO = {
  [constants.role.bankSampah]: [constants.role.pengepul, constants.role.recycler],
  [constants.role.pengepul]: [constants.role.pengepul, constants.role.recycler],
  [constants.role.recycler]: [],
};
