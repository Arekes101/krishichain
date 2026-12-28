import { useState } from 'react';

const positionOfBrowser = () =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('This browser cannot find your position'));
    navigator.geolocation.getCurrentPosition(({ coords }) => resolve(coords), reject, { enableHighAccuracy: true, timeout: 10_000 });
  });

/**
 * A place, as a name and optionally an exact position.
 * value and onChange use { name, coordinates }, where coordinates is null or { latitude, longitude }.
 */
const LocationField = ({ label, value, onChange }) => {
  const [status, setStatus] = useState('');

  const addPosition = async () => {
    setStatus('Finding your position…');
    try {
      const { latitude, longitude } = await positionOfBrowser();
      onChange({ ...value, coordinates: { latitude, longitude } });
      setStatus('');
    } catch {
      setStatus('Could not find your position. The name alone is fine.');
    }
  };

  return (
    <div style={{ marginBottom: '1rem', fontSize: '0.875rem' }}>
      <label style={{ fontWeight: 500 }}>
        {label}
        <input className="input" placeholder="e.g. Salem, Tamil Nadu" value={value.name} onChange={(event) => onChange({ ...value, name: event.target.value })} required />
      </label>
      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', marginTop: '0.5rem', color: '#6b7280' }}>
        {value.coordinates ? (
          <>
            Position {value.coordinates.latitude.toFixed(4)}, {value.coordinates.longitude.toFixed(4)}
            <button type="button" className="link-button" onClick={() => onChange({ ...value, coordinates: null })}>
              Remove
            </button>
          </>
        ) : (
          <button type="button" className="link-button" onClick={addPosition}>
            Add my current position for the map
          </button>
        )}
        <span role="status">{status}</span>
      </div>
    </div>
  );
};

export default LocationField;
