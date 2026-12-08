export const Routes = Object.freeze({
  // Root stack
  SplashScreen: 'SplashScreen',
  OnboardingScreen: 'OnboardingScreen',
  MainPage: 'MainPage',

  // Bottom tabs
  HomeScreen: 'HomeScreen',
  DepositHistoryScreen: 'DepositHistoryScreen', // bank sampah
  HandoverHistoryScreen: 'HandoverHistoryScreen', // pengepul, recycler ("Transactions")
  MoreScreen: 'MoreScreen',

  // Pushed on top of the tabs
  ProfileScreen: 'ProfileScreen',
  ChangePasswordScreen: 'ChangePasswordScreen',
  BankItemsScreen: 'BankItemsScreen', // Bank Sampah: manage accepted materials and prices
  BankCashPaymentsScreen: 'BankCashPaymentsScreen', // Bank Sampah: record cash paid to residents
  ResidentSavingsScreen: 'ResidentSavingsScreen', // Resident: savings by Bank Sampah
  ScanScreen: 'ScanScreen', // pengepul, recycler: type a handover code (+ how it works)
  DepositScreen: 'DepositScreen', // params: { resident }
  DepositDetailScreen: 'DepositDetailScreen', // params: { deposit } (one group from utils/deposit)
  LotDetailScreen: 'LotDetailScreen', // params: { lot }
  AcceptScreen: 'AcceptScreen', // params: { lot, nonce } or { lot, code }
  TraceScreen: 'TraceScreen', // params: { lot, mode: 'origin' | 'journey' }
  WebViewScreen: 'WebViewScreen', // params: { url, title? } in-app browser
});

export const noHeader = { headerShown: false };
