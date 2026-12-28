import Notice from './Notice';
import { useAnswer } from '../hooks/useRequests';

const gray = { color: '#6b7280', fontSize: '0.875rem', margin: '0.25rem 0' };
const button = { padding: '0.5rem 1rem', color: 'white', border: 'none', borderRadius: '0.375rem', cursor: 'pointer', fontWeight: 'bold' };

/** Requests from others to buy the user's batches. */
const RequestList = ({ requests, onAnswered }) => {
  const { answer, busy, error } = useAnswer(onAnswered);

  return (
    <div>
      <Notice>{error}</Notice>
      {requests.length === 0 && (
        <div className="card" style={{ padding: '2rem', textAlign: 'center' }}>
          <p style={{ color: '#6b7280' }}>No open requests. When someone wants to buy from you, you will see it here.</p>
        </div>
      )}
      {requests.map((request) => (
        <div key={request._id} className="card" style={{ padding: '1.5rem', marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <h3 style={{ margin: 0 }}>{request.batch?.cropType || 'Produce'}</h3>
            <p style={gray}>Batch ID: {request.batchId}</p>
            <p style={gray}>
              {request.buyerId?.name} ({request.buyerId?.role}) offers <strong>₹{request.price}</strong> for {request.quantity} kg
            </p>
            <p style={gray}>
              {request.location}, {new Date(request.timestamp).toLocaleString()}
            </p>
            {request.buyerMessage && <p style={{ ...gray, fontStyle: 'italic' }}>&ldquo;{request.buyerMessage}&rdquo;</p>}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <button onClick={() => answer(request, 'accept')} disabled={busy} style={{ ...button, backgroundColor: '#059669' }}>
              {busy ? 'Please wait…' : 'Accept'}
            </button>
            <button onClick={() => answer(request, 'reject')} disabled={busy} style={{ ...button, backgroundColor: '#dc2626' }}>
              Decline
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default RequestList;
