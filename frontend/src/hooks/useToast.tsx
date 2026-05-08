import { createContext, useContext } from 'react';
import type { Toast, ToastType, ToastContextData } from '../types/global';

export type { ToastType, Toast };

export const ToastContext = createContext<ToastContextData>({} as ToastContextData);

export const useToast = () => useContext(ToastContext);
