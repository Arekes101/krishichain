import { useCallback, useEffect, useState } from 'react';
import { batchAPI, transactionAPI } from '../services/api';
import { useAuth } from '../context/useAuth';
import BatchCard from '../components/BatchCard';
import BatchFinder from '../components/BatchFinder';
import BatchQrModal from '../components/BatchQrModal';
import BuyForm from '../components/BuyForm';
import DashboardLayout from '../components/DashboardLayout';
import Notice from '../components/Notice';
import RequestList from '../components/RequestList';

/** The dashboard of traders and retailers. Both buy batches and sell them on. */
const BuyerDashboard = ({ role, title }) => {
  const { user } = useAuth();
  const [tab, setTab] = useState('owned');
  const [owned, setOwned] = useState([]);
  const [sent, setSent] = useState([]);
  const [received, setReceived] = useState([]);
  const [found, setFound] = useState(null);
  const [searching, setSearching] = useState(false);
  const [qrBatch, setQrBatch] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const userId = user?.role === role ? user.id : null;

  const load = useCallback(async () => {
    try {
      const [batches, mine, theirs] = await Promise.all([batchAPI.byOwner(userId), transactionAPI.sent(userId), transactionAPI.received(userId)]);
      setOwned(batches);
      setSent(mine);
      setReceived(theirs);
    } catch (err) {
      setError(err.message);
    }
  }, [userId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() only sets state after the server answered
    if (userId) load();
  }, [userId, load]);

  const clearNotices = () => {
    setError('');
    setMessage('');
  };

  const find = async (batchId) => {
    clearNotices();
    setSearching(true);
    try {
      const { batch } = await batchAPI.history(batchId);
      if (batch.currentOwner?._id === userId) setError('You already own this batch.');
      else setFound(batch);
    } catch (err) {
      setError(err.message);
    }
    setSearching(false);
  };

  return (
    <DashboardLayout
      role={role}
      title={title}
      tabs={{ owned: `My batches (${owned.length})`, buy: `Buy (${sent.length} waiting)`, requests: `Requests to me (${received.length})` }}
      tab={tab}
      onTab={(id) => {
        setTab(id);
        clearNotices();
      }}
    >
      <Notice>{error}</Notice>
      <Notice type="success">{message}</Notice>

      {tab === 'owned' && owned.length === 0 && (
        <div className="card" style={{ padding: '2rem', textAlign: 'center' }}>
          <p style={{ color: '#6b7280' }}>You do not own any batches yet. Open the Buy tab to request one.</p>
        </div>
      )}
      {tab === 'owned' && owned.map((batch) => <BatchCard key={batch._id} batch={batch} onShowQr={setQrBatch} />)}

      {tab === 'buy' && !found && <BatchFinder title="Find the batch you want to buy" onFind={find} busy={searching} />}
      {tab === 'buy' && found && (
        <BuyForm
          batch={found}
          onCancel={() => setFound(null)}
          onSent={() => {
            setFound(null);
            setMessage('Request sent. You will own the batch once the seller accepts.');
            load();
          }}
        />
      )}
      {tab === 'buy' && sent.length > 0 && (
        <div className="card" style={{ padding: '1.5rem', marginTop: '1rem' }}>
          <h3 style={{ marginTop: 0 }}>Waiting for the seller</h3>
          {sent.map((request) => (
            <p key={request._id} style={{ color: '#6b7280', fontSize: '0.875rem' }}>
              {request.batch?.cropType || 'Produce'}, {request.quantity} kg for ₹{request.price}, from {request.sellerId?.name}
            </p>
          ))}
        </div>
      )}

      {tab === 'requests' && <RequestList requests={received} onAnswered={load} />}
      {qrBatch && <BatchQrModal batch={qrBatch} canSetPrice={role === 'retailer'} onClose={() => setQrBatch(null)} />}
    </DashboardLayout>
  );
};

export default BuyerDashboard;
