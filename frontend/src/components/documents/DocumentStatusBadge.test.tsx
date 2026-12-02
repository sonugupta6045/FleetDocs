import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DocumentStatusBadge } from './DocumentStatusBadge';

describe('DocumentStatusBadge', () => {
  it('renders text labels for every computed status', () => {
    const { rerender } = render(<DocumentStatusBadge status="VALID" daysLeft={45} />);
    expect(screen.getByText('Valid')).toBeInTheDocument();

    rerender(<DocumentStatusBadge status="EXPIRING" daysLeft={12} />);
    expect(screen.getByText('Expires in 12d')).toBeInTheDocument();

    rerender(<DocumentStatusBadge status="EXPIRED" daysLeft={-3} />);
    expect(screen.getByText('Expired 3d ago')).toBeInTheDocument();

    rerender(<DocumentStatusBadge status="MISSING_DATE" />);
    expect(screen.getByText('Missing Date')).toBeInTheDocument();

    rerender(<DocumentStatusBadge status="MISSING" />);
    expect(screen.getByText('Missing')).toBeInTheDocument();
  });
});
