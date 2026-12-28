import { useState } from 'react';
import { qrAPI } from '../services/api';
import Notice from './Notice';

/** Shows the QR code of a batch. Retailers can add the shop price first. */
const BatchQrModal = ({ batch, canSetPrice, onClose }) => {
  const [price, setPrice] = useState('');
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const savePrice = async (event) => {
    event.preventDefault();
    setError('');
    try {
      await qrAPI.generate({ batchId: batch.batchId, finalPrice: Number(price) });
      setSaved(true);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0, 0, 0, 0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
      <div role="dialog" aria-modal="true" aria-labelledby="qr-title" className="card" style={{ padding: '2rem', maxWidth: '400px', width: '90%', textAlign: 'center' }}>
        <h3 id="qr-title" style={{ marginTop: 0 }}>
          {batch.cropType}
        </h3>
        <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>{batch.batchId}</p>
        <img src={batch.qrCode} alt={`QR code for batch ${batch.batchId}`} style={{ width: '220px', maxWidth: '100%' }} />
        {canSetPrice && !saved && (
          <form onSubmit={savePrice} style={{ display: 'flex', gap: '0.5rem', margin: '1rem 0' }}>
            <input type="number" min="0.01" step="0.01" className="input" aria-label="Shop price" placeholder="Shop price (₹)" value={price} onChange={(event) => setPrice(event.target.value)} required />
            <button className="btn-secondary">Save</button>
          </form>
        )}
        <Notice>{error}</Notice>
        <Notice type="success">{saved && 'Saved. Shoppers now see this price when they scan the code.'}</Notice>
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
          <a href={batch.qrCode} download={`${batch.batchId}.png`} className="btn-primary" style={{ textDecoration: 'none' }}>
            Download
          </a>
          <button onClick={onClose} className="btn-secondary">
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default BatchQrModal;
