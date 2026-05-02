import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import GoogleMapsBoothFinder from '../GoogleMapsBoothFinder.jsx';

describe('GoogleMapsBoothFinder', () => {
  it('renders the search input and button', () => {
    render(<GoogleMapsBoothFinder />);
    expect(screen.getByPlaceholderText('Enter ZIP code...')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /search/i })).toBeInTheDocument();
  });

  it('shows the map iframe when a valid zipcode is searched', () => {
    render(<GoogleMapsBoothFinder />);
    const input = screen.getByPlaceholderText('Enter ZIP code...');
    const button = screen.getByRole('button', { name: /search/i });

    fireEvent.change(input, { target: { value: '12345' } });
    fireEvent.click(button);

    expect(screen.getByTitle('Google Maps Polling Booth Locations')).toBeInTheDocument();
  });
});
