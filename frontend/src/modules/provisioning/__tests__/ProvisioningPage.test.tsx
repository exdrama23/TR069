import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import ProvisioningPage from '../ProvisioningPage';

// Mock the ProvisioningManager to isolate the page wrapper
vi.mock('../ProvisioningManager', () => ({
  ProvisioningManager: () => <div data-testid="provisioning-manager">ProvisioningManager Component</div>,
}));

describe('ProvisioningPage', () => {
  it('renders without crashing', () => {
    render(<ProvisioningPage />);
    expect(screen.getByTestId('provisioning-manager')).toBeInTheDocument();
  });

  it('renders the ProvisioningManager component', () => {
    render(<ProvisioningPage />);
    expect(screen.getByText('ProvisioningManager Component')).toBeInTheDocument();
  });
});
