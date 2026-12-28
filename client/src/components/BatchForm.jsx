import { useState } from 'react';
import { batchAPI } from '../services/api';
import LocationField from './LocationField';
import Notice from './Notice';

const CROPS = ['Tomato', 'Rice', 'Wheat', 'Potato', 'Onion', 'Other'];
const label = { display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '1rem' };

/** Registers a harvest as a new batch. */
const BatchForm = ({ onCreated }) => {
  const [place, setPlace] = useState({ name: '', coordinates: null });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.target);
    setBusy(true);
    setError('');
    try {
      await batchAPI.create({
        cropType: form.get('cropType'),
        quantity: Number(form.get('quantity')),
        harvestDate: form.get('harvestDate'),
        organic: form.has('organic'),
        pesticideUsed: form.has('pesticideUsed'),
        farmLocation: place.name,
        farmCoordinates: place.coordinates
      });
      onCreated();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="card" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
      <h2 style={{ fontSize: '1.25rem', marginTop: 0 }}>New batch</h2>
      <Notice>{error}</Notice>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0 1rem' }}>
        <label style={label}>
          Crop
          <select name="cropType" className="input" defaultValue="" required>
            <option value="" disabled>
              Select crop
            </option>
            {CROPS.map((crop) => (
              <option key={crop}>{crop}</option>
            ))}
          </select>
        </label>
        <label style={label}>
          Quantity (kg)
          <input name="quantity" type="number" min="0.1" step="0.1" className="input" required />
        </label>
        <label style={label}>
          Harvest date
          <input name="harvestDate" type="date" max={new Date().toISOString().slice(0, 10)} className="input" required />
        </label>
      </div>
      <LocationField label="Farm location" value={place} onChange={setPlace} />
      <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '1.5rem' }}>
        <label>
          <input name="organic" type="checkbox" /> Organic
        </label>
        <label>
          <input name="pesticideUsed" type="checkbox" /> Pesticides used
        </label>
      </div>
      <button disabled={busy} className="btn-primary">
        {busy ? 'Saving to the blockchain…' : 'Create batch'}
      </button>
    </form>
  );
};

export default BatchForm;
