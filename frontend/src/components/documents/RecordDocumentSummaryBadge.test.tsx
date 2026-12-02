import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  getPageComplianceSummary,
  RecordDocumentSummaryBadge,
} from './RecordDocumentSummaryBadge';

describe('RecordDocumentSummaryBadge', () => {
  it('renders All valid when all mandatory documents are valid', () => {
    render(
      <RecordDocumentSummaryBadge
        summary={{
          uploadedMandatoryCount: 1,
          totalMandatoryCount: 1,
          uploadedTotalCount: 4,
          totalActiveTypesCount: 4,
          expiredCount: 0,
          expiringCount: 0,
          missingMandatoryCount: 0,
          overallStatus: 'VALID',
        }}
      />,
    );
    expect(screen.getByText('All valid')).toBeInTheDocument();
  });

  it('renders Expiring and Expired counts when attention is needed', () => {
    const { rerender } = render(
      <RecordDocumentSummaryBadge
        summary={{
          uploadedMandatoryCount: 1,
          totalMandatoryCount: 1,
          uploadedTotalCount: 4,
          totalActiveTypesCount: 4,
          expiredCount: 0,
          expiringCount: 1,
          missingMandatoryCount: 0,
          overallStatus: 'EXPIRING',
        }}
      />,
    );
    expect(screen.getByText('1 Expiring')).toBeInTheDocument();

    rerender(
      <RecordDocumentSummaryBadge
        summary={{
          uploadedMandatoryCount: 1,
          totalMandatoryCount: 1,
          uploadedTotalCount: 2,
          totalActiveTypesCount: 4,
          expiredCount: 2,
          expiringCount: 0,
          missingMandatoryCount: 0,
          overallStatus: 'EXPIRED',
        }}
      />,
    );
    expect(screen.getByText('2 Expired')).toBeInTheDocument();
  });

  it('computes page compliance summary text', () => {
    expect(
      getPageComplianceSummary([
        {
          documentSummary: {
            uploadedMandatoryCount: 1,
            totalMandatoryCount: 1,
            uploadedTotalCount: 1,
            totalActiveTypesCount: 4,
            expiredCount: 0,
            expiringCount: 0,
            missingMandatoryCount: 0,
            overallStatus: 'VALID',
          },
        },
        {
          documentSummary: {
            uploadedMandatoryCount: 0,
            totalMandatoryCount: 1,
            uploadedTotalCount: 0,
            totalActiveTypesCount: 4,
            expiredCount: 0,
            expiringCount: 0,
            missingMandatoryCount: 1,
            overallStatus: 'MISSING',
          },
        },
      ]),
    ).toBe('1 of 2 compliant');
  });
});
