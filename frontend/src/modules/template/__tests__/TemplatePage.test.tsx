import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import TemplatePage from '../TemplatePage';

// Mock the TemplateManager to isolate the page wrapper
vi.mock('../TemplateManager', () => ({
  TemplateManager: () => <div data-testid="template-manager">TemplateManager Component</div>,
}));

describe('TemplatePage', () => {
  it('renders without crashing', () => {
    render(<TemplatePage />);
    expect(screen.getByTestId('template-manager')).toBeInTheDocument();
  });

  it('renders the TemplateManager component', () => {
    render(<TemplatePage />);
    expect(screen.getByText('TemplateManager Component')).toBeInTheDocument();
  });
});
