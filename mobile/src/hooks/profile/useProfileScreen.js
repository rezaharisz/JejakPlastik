import { useSelector } from 'react-redux';

// Profile page: account details (read-only).
export const useProfileScreen = () => {
  const { profile, walletAddress } = useSelector(state => state.user);
  return { profile, walletAddress };
};
