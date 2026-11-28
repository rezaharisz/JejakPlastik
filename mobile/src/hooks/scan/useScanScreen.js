import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import { useScanResolver } from './useScanResolver';

// Scan tab (pengepul, recycler): open the QR scanner, or type a handover code.
export const useScanScreen = () => {
  const resolve = useScanResolver();
  const [code, setCode] = useState('');
  const [looking, setLooking] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);

  useFocusEffect(useCallback(() => () => setScannerOpen(false), []));

  // From the camera or a gallery photo. The modal shows the message itself and keeps scanning.
  const onScanned = async data => {
    const problem = await resolve(data);
    if (!problem) {
      setScannerOpen(false);
      setCode('');
    }
    return problem;
  };

  const onSubmitCode = async () => {
    const typed = code.trim();
    if (!typed || looking) return;
    setLooking(true);
    const problem = await resolve(typed);
    setLooking(false);
    if (problem) Toast.show({ type: 'info', text1: problem });
    else setCode('');
  };

  return {
    code,
    setCode,
    looking,
    scannerOpen,
    openScanner: () => setScannerOpen(true),
    closeScanner: () => setScannerOpen(false),
    onScanned,
    onSubmitCode,
  };
};
