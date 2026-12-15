import React, { useEffect, useRef, useState } from 'react';

export type AddressLocation = {
  latitude: number;
  longitude: number;
  pincode: string;
};

type PhotonFeature = {
  geometry: { coordinates: [number, number] };
  properties: {
    name?: string;
    housenumber?: string;
    street?: string;
    locality?: string;
    district?: string;
    city?: string;
    county?: string;
    state?: string;
    postcode?: string;
    country?: string;
    countrycode?: string;
  };
};

type Props = {
  label: string;
  value: string;
  location: AddressLocation | null;
  onAddressChange: (value: string) => void;
  onLocationChange: (location: AddressLocation | null) => void;
};

const photonUrl = 'https://photon.komoot.io';

function formatFeature(feature: PhotonFeature) {
  const p = feature.properties;
  return [...new Set([p.housenumber, p.street, p.name, p.locality, p.district, p.city, p.county, p.state, p.postcode, p.country].filter(Boolean))].join(', ');
}

function featurePincode(feature: PhotonFeature) {
  const postcode = feature.properties.postcode?.trim() ?? '';
  return /^\d{6}$/.test(postcode) ? postcode : '';
}

function isIndiaFeature(feature: PhotonFeature) {
  const countryCode = feature.properties.countrycode?.toLowerCase();
  return countryCode === 'in' || feature.properties.country?.toLowerCase() === 'india';
}

export function AddressLocationPicker({ label, value, location, onAddressChange, onLocationChange }: Props) {
  const callbacksRef = useRef({ onAddressChange, onLocationChange });
  const [suggestions, setSuggestions] = useState<PhotonFeature[]>([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { callbacksRef.current = { onAddressChange, onLocationChange }; }, [onAddressChange, onLocationChange]);

  useEffect(() => {
    if (!value.trim() || location || value.trim().length < 3) {
      setSuggestions([]);
      setSearching(false);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setError('');
      try {
        const params = new URLSearchParams({ q: `${value.trim()}, India`, limit: '7', lang: 'en', lat: '17.385', lon: '78.4867' });
        const response = await fetch(`${photonUrl}/api/?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error('Address search is temporarily unavailable.');
        const body = await response.json() as { features?: PhotonFeature[] };
        setSuggestions((body.features ?? []).filter(isIndiaFeature));
      } catch (cause) {
        if (!controller.signal.aborted) {
          setSuggestions([]);
          setError(cause instanceof Error ? cause.message : 'Address search failed.');
        }
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 550);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [location, value]);

  const chooseFeature = (feature: PhotonFeature) => {
    const [longitude, latitude] = feature.geometry.coordinates;
    const pincode = featurePincode(feature);
    if (!pincode) {
      setError('This address result has no pincode. Search by a more specific area or 6-digit pincode.');
      return;
    }
    callbacksRef.current.onAddressChange(formatFeature(feature));
    callbacksRef.current.onLocationChange({ latitude, longitude, pincode });
    setSuggestions([]);
    setError('');
  };

  return (
    <div className="address-picker">
      <div className="address-picker-search">
        <input
          required
          autoComplete="off"
          placeholder={`Search ${label.toLowerCase()} address, area or pincode`}
          value={value}
          onChange={(event) => {
            callbacksRef.current.onAddressChange(event.target.value);
            callbacksRef.current.onLocationChange(null);
          }}
        />
        <span aria-live="polite">{searching ? 'Searching…' : location ? 'Selected' : 'IN'}</span>
      </div>
      {suggestions.length > 0 && (
        <div className="address-picker-suggestions" role="listbox" aria-label={`${label} address suggestions`}>
          {suggestions.map((feature, index) => (
            <button type="button" role="option" aria-selected="false" key={`${feature.geometry.coordinates.join(',')}-${index}`} onClick={() => chooseFeature(feature)}>
              <strong>{feature.properties.name || feature.properties.street || feature.properties.city || 'Address'}</strong>
              <small>{formatFeature(feature)}{featurePincode(feature) ? ` · PIN ${featurePincode(feature)}` : ''}</small>
            </button>
          ))}
        </div>
      )}
      {error && <p className="address-picker-error" role="status">{error}</p>}
    </div>
  );
}
