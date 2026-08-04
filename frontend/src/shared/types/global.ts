import type { ReactNode } from 'react';

// Modal Components
export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

export interface DeleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  message?: string;
  isDeleting?: boolean;
}

// Status Badge
export type DeviceStatus = 'Online' | 'Offline' | 'Warning';
export type BulkActionStatus = 'Programado' | 'Em Execução' | 'Concluído' | 'Falha';
export type AnyStatus = DeviceStatus | BulkActionStatus;

export interface StatusBadgeProps {
  status: AnyStatus;
}

// Skeleton
export interface SkeletonProps {
  className?: string;
}

// Date Time Picker
export interface DateTimePickerProps {
  onConfirm: (date: string) => void;
  onCancel: () => void;
  initialValue?: string;
}

// Navigation
export interface NavItem {
  title: string;
  path: string;
  icon: React.ElementType;
}

export interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

// Toast
export type ToastType = 'success' | 'error' | 'info' | 'error-dark';

export interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message: string;
}

export interface ToastProviderProps {
  children: ReactNode;
}

export interface ToastContextData {
  addToast: (type: ToastType, title: string, message: string, duration?: number) => void;
  removeToast: (id: string) => void;
}
