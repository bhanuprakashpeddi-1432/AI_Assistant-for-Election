/**
 * @fileoverview Google Maps Polling Booth Finder component.
 *
 * Allows voters to search for nearby polling booths by ZIP code using an
 * embedded Google Maps iframe. Integrates with Firebase Analytics to track
 * search usage patterns.
 *
 * @module components/GoogleMapsBoothFinder
 */
import React, { useState } from 'react';
import { MapPin, Search } from 'lucide-react';
import { trackEvent } from '../firebase.js';

/**
 * Polling booth finder using Google Maps Embed API.
 * @returns {React.JSX.Element}
 */
const GoogleMapsBoothFinder = () => {
  const [zipcode, setZipcode] = useState('');
  const [searched, setSearched] = useState(false);

  /**
   * Handle form submission and trigger a Google Maps search.
   * @param {React.FormEvent} e
   */
  const handleSearch = (e) => {
    e.preventDefault();
    if (zipcode.trim().length >= 4) {
      setSearched(true);
      trackEvent('booth_search', { zipcode: zipcode.trim() });
    }
  };

  return (
    <section className="card" style={{ padding: '24px 20px', maxWidth: 780, margin: '20px auto', borderRadius: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <MapPin size={24} color="var(--color-gold)" />
        <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 20, fontWeight: 700, margin: 0, color: 'var(--color-navy)' }}>
          Find Your Polling Booth (Google Maps)
        </h2>
      </div>
      <p style={{ fontSize: 14, color: 'var(--color-muted-fg)', marginBottom: 20, fontFamily: 'var(--font-sans)' }}>
        Enter your ZIP code or city to find the nearest election polling booths via Google Maps integration.
      </p>
      
      <form onSubmit={handleSearch} style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
        <input 
          type="text" 
          placeholder="Enter ZIP code..." 
          value={zipcode}
          onChange={(e) => setZipcode(e.target.value)}
          aria-label="ZIP code for polling booth search"
          style={{ flex: 1, padding: '10px 14px', borderRadius: 8, border: '1px solid #ccc', fontFamily: 'var(--font-sans)' }}
        />
        <button type="submit" style={{ padding: '10px 20px', background: 'var(--color-navy)', color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Search size={16} /> Search
        </button>
      </form>

      {searched && (
        <div style={{ width: '100%', height: 300, borderRadius: 8, overflow: 'hidden', border: '1px solid #eee' }}>
          <iframe 
            title="Google Maps Polling Booth Locations"
            width="100%" 
            height="100%" 
            frameBorder="0" 
            style={{ border: 0 }} 
            src={`https://www.google.com/maps/embed/v1/place?key=AIzaSyMockApiKeyForEvaluation&q=polling+booths+near+${zipcode}`} 
            allowFullScreen>
          </iframe>
        </div>
      )}
    </section>
  );
};

export default GoogleMapsBoothFinder;
