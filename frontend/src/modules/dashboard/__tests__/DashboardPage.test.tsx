import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import Dashboard from '../DashboardPage';

// vi.hoisted ensures these variables are available when vi.mock factories run
const { mockGet } = vi.hoisted(() => ({
  mockGet: vi.fn(),
}));

// Mock recharts to avoid SVG rendering issues in jsdom
vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => <div data-testid="responsive-container">{children}</div>,
  PieChart: ({ children }: { children: React.ReactNode }) => <div data-testid="pie-chart">{children}</div>,
  Pie: () => null,
  Cell: () => null,
  BarChart: ({ children }: { children: React.ReactNode }) => <div data-testid="bar-chart">{children}</div>,
  Bar: () => null,
  XAxis: () => null,
  YAxis: () => null,
  Tooltip: () => null,
}));

// Mock react-router-dom Link
vi.mock('react-router-dom', () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to} data-testid={`link-${to}`}>{children}</a>
  ),
}));

// Mock the shared module (CardSkeleton + api)
vi.mock('../../../shared', () => ({
  CardSkeleton: () => <div data-testid="card-skeleton" />,
  api: { get: mockGet, post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows loading skeletons while fetching data', () => {
    // Never resolve the API call so loading stays true
    mockGet.mockReturnValue(new Promise(() => {}));
    render(<Dashboard />);
    const skeletons = screen.getAllByTestId('card-skeleton');
    expect(skeletons).toHaveLength(5);
  });

  it('renders stat cards after data loads', async () => {
    mockGet.mockResolvedValueOnce({ data: [] }); // /cpes
    mockGet.mockRejectedValueOnce(new Error('not found')); // /monitoring/integrations
    mockGet.mockRejectedValueOnce(new Error('not found')); // /audit
    mockGet.mockRejectedValueOnce(new Error('not found')); // /firmwares

    render(<Dashboard />);

    await waitFor(() => {
      expect(screen.queryAllByTestId('card-skeleton')).toHaveLength(0);
    });

    // "Offline" appears in stat card h3 + chart legend, so use getAllByText
    expect(screen.getAllByText('Offline').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Online').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Dispositivos')).toBeInTheDocument();
    expect(screen.getByText('Alertas Ativos')).toBeInTheDocument();
    expect(screen.getByText(/Lat/)).toBeInTheDocument();
  });

  it('renders integration badges with fallback data when API fails', async () => {
    mockGet.mockResolvedValueOnce({ data: [] }); // /cpes
    mockGet.mockRejectedValueOnce(new Error('not found')); // /monitoring/integrations
    mockGet.mockRejectedValueOnce(new Error('not found')); // /audit
    mockGet.mockRejectedValueOnce(new Error('not found')); // /firmwares

    render(<Dashboard />);

    await waitFor(() => {
      expect(screen.queryAllByTestId('card-skeleton')).toHaveLength(0);
    });

    expect(screen.getByText('GenieACS')).toBeInTheDocument();
    expect(screen.getByText('IXC Soft')).toBeInTheDocument();
    expect(screen.getByText('Zabbix')).toBeInTheDocument();
  });

  it('shows empty state when no critical signals exist', async () => {
    mockGet.mockResolvedValueOnce({ data: [] }); // /cpes
    mockGet.mockRejectedValueOnce(new Error('not found')); // /monitoring/integrations
    mockGet.mockRejectedValueOnce(new Error('not found')); // /audit
    mockGet.mockRejectedValueOnce(new Error('not found')); // /firmwares

    render(<Dashboard />);

    await waitFor(() => {
      expect(screen.queryAllByTestId('card-skeleton')).toHaveLength(0);
    });

    // Text has accent: "critico" with accent mark
    expect(screen.getByText(/Nenhum sinal cr.tico detectado/)).toBeInTheDocument();
  });

  it('handles total API failure gracefully', async () => {
    mockGet.mockRejectedValue(new Error('Network error'));

    render(<Dashboard />);

    await waitFor(() => {
      expect(screen.queryAllByTestId('card-skeleton')).toHaveLength(0);
    });

    // Component should still render with default zero stats
    expect(screen.getAllByText('Offline').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Online').length).toBeGreaterThanOrEqual(1);
  });
});
