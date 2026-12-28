import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  // Writing to the blockchain can take most of a minute.
  timeout: 60_000,
  withCredentials: true
});

/** Turns every failure into an Error with a message that can be shown, and every success into its data. */
const call = async (request) => {
  try {
    return (await request).data.data;
  } catch (error) {
    const message = error.response ? error.response.data?.message : 'Cannot reach the server. Check your connection.';
    throw new Error(message || 'Something went wrong. Try again later.', { cause: error });
  }
};

export const userAPI = {
  challenge: (walletAddress) => call(api.post('/user/challenge', { walletAddress })),
  register: (data) => call(api.post('/user/register', data)),
  login: (data) => call(api.post('/user/login', data)),
  logout: () => call(api.post('/user/logout')),
  me: () => call(api.get('/user/me')),
  all: () => call(api.get('/user/all'))
};

export const batchAPI = {
  create: (data) => call(api.post('/batch/create', data)),
  history: (id) => call(api.get(`/batch/${encodeURIComponent(id)}/history`)),
  byFarmer: (farmerId) => call(api.get(`/batch/farmer/${farmerId}`)),
  byOwner: (userId) => call(api.get(`/batch/owner/${userId}`))
};

export const transactionAPI = {
  request: (data) => call(api.post('/transaction/request', data)),
  respond: (transactionId, action) => call(api.post('/transaction/respond', { transactionId, action })),
  received: (sellerId) => call(api.get(`/transaction/requests/seller/${sellerId}`)),
  sent: (buyerId) => call(api.get(`/transaction/requests/buyer/${buyerId}`))
};

export const qrAPI = {
  generate: (data) => call(api.post('/qr/generate', data))
};

/** Whether this server lets people sign in without a wallet, to try the sample data. */
export const isDemo = async () => (await api.get('/health')).data.demoLogin;
