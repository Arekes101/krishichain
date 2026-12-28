import { useState } from 'react';
import { transactionAPI } from '../services/api';
import LocationField from './LocationField';
import Notice from './Notice';

const label = { display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' };

/** Asks the owner of a batch to sell it. */
const BuyForm = ({ batch, onSent, onCancel }) => {
  const [price, setPrice] = useState('');
  const [message, setMessage] = useState('');
  const [place, setPlace] = useState({ name: '', coordinates: null });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await transactionAPI.request({
        batchId: batch.batchId,
        price: Number(price),
        quantity: batch.quantity,
        location: place.name,
        coordinates: place.coordinates,
        buyerMessage: message
      });
      onSent();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="card" style={{ padding: '1.5rem' }}>
      <h3 style={{ marginTop: 0 }}>
        {batch.cropType}, {batch.quantity} kg
      </h3>
      <p style={{ color: '#6b7280' }}>
        From {batch.farmLocation}. Owned by <strong>{batch.currentOwner?.name}</strong>. A batch is always sold whole.
      </p>
      <Notice>{error}</Notice>
      <label style={{ ...label, marginBottom: '1rem' }}>
        Price for the whole batch (₹)
        <input type="number" min="0.01" step="0.01" className="input" value={price} onChange={(event) => setPrice(event.target.value)} required />
      </label>
      <LocationField label="Where it changes hands" value={place} onChange={setPlace} />
      <label style={{ ...label, marginBottom: '1rem' }}>
        Message (optional)
        <textarea className="input" rows={2} value={message} onChange={(event) => setMessage(event.target.value)} />
      </label>
      <div style={{ display: 'flex', gap: '1rem' }}>
        <button disabled={busy} className="btn-primary" style={{ flex: 1 }}>
          {busy ? 'Sending…' : 'Send request'}
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary">
          Cancel
        </button>
      </div>
    </form>
  );
};

export default BuyForm;
