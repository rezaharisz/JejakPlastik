import Constants from 'expo-constants';

// Server addresses per build flavor. For local testing on a phone, set EXPO_PUBLIC_API_URL
// to your PC's LAN address, for example http://192.168.1.10:8787
const ENV = {
  staging: {
    name: 'staging',
    apiUrl: process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:8787',
    cluster: 'devnet',
  },
  prod: {
    name: 'prod',
    apiUrl: process.env.EXPO_PUBLIC_API_URL || 'https://jejakplastik-production.up.railway.app',
    cluster: 'devnet',
  },
};

export const getEnvVars = () => ENV[Constants.expoConfig?.extra?.appEnv ?? 'staging'];
