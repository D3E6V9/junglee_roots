import React from 'react';
import { render, screen } from '@testing-library/react';
import SvgLogoUploader from '../SvgLogoUploader';

describe('SvgLogoUploader', () => {
  it('renders drop zone and current logo placeholder', () => {
    render(<SvgLogoUploader currentLogo={null} onUploaded={() => {}} />);
    expect(screen.getByText(/Drop SVG here or/i)).toBeInTheDocument();
    expect(screen.getByText(/Only \.svg files, max 2MB/i)).toBeInTheDocument();
  });
});
