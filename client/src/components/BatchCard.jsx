import MiniJourneyMap from './MiniJourneyMap';

const gray = { color: '#6b7280', fontSize: '0.875rem', margin: '0.25rem 0' };

/** A batch with its journey so far. */
const BatchCard = ({ batch, onShowQr }) => (
  <div className="card" style={{ padding: '1.5rem', marginBottom: '1rem' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'flex-start' }}>
      <div>
        <h3 style={{ margin: 0 }}>{batch.cropType}</h3>
        <p style={gray}>Batch ID: {batch.batchId}</p>
        <p style={gray}>
          {batch.quantity} kg from {batch.farmLocation}, harvested {new Date(batch.harvestDate).toLocaleDateString()}
        </p>
        <p style={gray}>{['Farm', ...batch.transactions.map((sale) => sale.buyerId?.name || 'Buyer')].join(' → ')}</p>
      </div>
      <button onClick={() => onShowQr(batch)} className="btn-secondary">
        QR code
      </button>
    </div>
    {batch.transactions.length > 0 && (
      <MiniJourneyMap transactions={batch.transactions} farmCoordinates={batch.farmCoordinates} farmLocation={batch.farmLocation} />
    )}
  </div>
);

export default BatchCard;
