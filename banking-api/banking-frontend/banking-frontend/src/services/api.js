import axios from 'axios';

const BASE_URL = 'http://localhost:8080';
const api = axios.create({ baseURL: BASE_URL });

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.clear();
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const login = (data) => api.post('/api/v1/auth/login', data);
export const register = (data) => api.post('/api/v1/auth/register', data);
export const getAccounts = () => api.get('/api/v1/accounts');
export const getAccount = (num) => api.get(`/api/v1/accounts/${num}`);
export const createAccount = (data) => api.post('/api/v1/accounts', data);
export const updateAccountStatus = (num, status) => api.patch(`/api/v1/accounts/${num}/status?status=${status}`);
export const deposit = (num, data) => api.post(`/api/v1/transactions/accounts/${num}/deposit`, data);
export const withdraw = (num, data) => api.post(`/api/v1/transactions/accounts/${num}/withdraw`, data);
export const transfer = (data) => api.post('/api/v1/transactions/transfer', data);
export const getAccountHistory = (num, page = 0, size = 10) => api.get(`/api/v1/transactions/accounts/${num}/history?page=${page}&size=${size}`);
export const getMyTransactions = (page = 0, size = 10) => api.get(`/api/v1/transactions/my?page=${page}&size=${size}`);
export const adminGetAllAccounts = () => api.get('/api/v1/admin/accounts');
export const adminGetUserAccounts = (userId) => api.get(`/api/v1/admin/accounts/user/${userId}`);
export const adminFreezeAccount = (num) => api.patch(`/api/v1/admin/accounts/${num}/freeze`);

export default api;
