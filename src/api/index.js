import { httpApi } from './http';
import { mockApi } from './mock';
export const IS_MOCK = (import.meta.env.VITE_API_MODE || 'http') === 'mock';
export const api = IS_MOCK ? mockApi : httpApi;
