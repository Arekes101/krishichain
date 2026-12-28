import { userAPI } from './api';

/** Asks the browser wallet to prove who owns the address. Returns what the server needs to check it. */
export const proveWallet = async () => {
  if (!window.ethereum) throw new Error('No wallet found. Install MetaMask to sign in.');

  try {
    const [walletAddress] = await window.ethereum.request({ method: 'eth_requestAccounts' });
    const { message } = await userAPI.challenge(walletAddress);
    const signature = await window.ethereum.request({ method: 'personal_sign', params: [message, walletAddress] });
    return { walletAddress, message, signature };
  } catch (error) {
    // 4001 is what wallets answer when the user closes the window
    throw error.code === 4001 ? new Error('Sign-in was cancelled in the wallet.', { cause: error }) : error;
  }
};
