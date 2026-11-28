import api from '../../api';
import constants from '../constants';
import { getWalletAddress, signMessageBase64 } from '../wallet';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

export class ActionCancelled extends Error {}

/**
 * Drives a server action to the end: signs with this phone's wallet when it is our turn,
 * otherwise polls (e.g. waiting for the resident, or for the other party to sign).
 * Resolves with the SUBMITTED action; rejects with the server's error when it fails.
 */
export const signAndWait = async (action, { onUpdate, isCancelled } = {}) => {
  const address = await getWalletAddress();
  let current = action;
  const deadline = Date.now() + constants.timing.actionTimeoutMs;

  for (;;) {
    onUpdate?.(current);
    if (current.status === 'SUBMITTED') return current;
    if (current.status === 'FAILED' || current.status === 'REJECTED') {
      throw new Error(current.error ?? current.status);
    }
    if (isCancelled?.()) throw new ActionCancelled('cancelled');
    if (Date.now() > deadline) throw new Error('timeout');

    const myTurn =
      current.status === 'AWAITING_SIGNATURES' &&
      current.signers.includes(address) &&
      !current.signed.includes(address);

    if (myTurn) {
      const signature = await signMessageBase64(current.message);
      current = await api.signAction(current.id, address, signature);
    } else {
      await sleep(constants.timing.pollIntervalMs);
      current = await api.getAction(current.id);
    }
  }
};
