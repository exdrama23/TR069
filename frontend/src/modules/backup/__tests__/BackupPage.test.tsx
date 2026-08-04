import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import BackupPage from '../BackupPage';

// Mock the BackupManager to isolate the page wrapper
vi.mock('../BackupManager', () => ({
  BackupManager: () => <div data-testid="backup-manager">BackupManager Component</div>,
}));

describe('BackupPage', () => {
  it('renders without crashing', () => {
    render(<BackupPage />);
    expect(screen.getByTestId('backup-manager')).toBeInTheDocument();
  });

  it('renders the BackupManager component', () => {
    render(<BackupPage />);
    expect(screen.getByText('BackupManager Component')).toBeInTheDocument();
  });
});
