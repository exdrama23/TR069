import type { ReactNode } from 'react';

// Modal Components
export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

export interface DeleteModalProps {
  onClose: () => void;
  onConfirm: () => void;
}

// Status Badge
export interface StatusBadgeProps {
  status: 'Online' | 'Offline' | 'Warning';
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
export type ToastType = 'success' | 'error' | 'info';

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
  addToast: (type: ToastType, title: string, message: string) => void;
  removeToast: (id: string) => void;
}
