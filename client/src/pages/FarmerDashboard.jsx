import { useCallback, useEffect, useState } from 'react';
import { batchAPI, transactionAPI } from '../services/api';
import { useAuth } from '../context/useAuth';
import BatchCard from '../components/BatchCard';
import BatchForm from '../components/BatchForm';
import BatchQrModal from '../components/BatchQrModal';
import DashboardLayout from '../components/DashboardLayout';
import Notice from '../components/Notice';
import RequestList from '../components/RequestList';

const FarmerDashboard = () => {
  const { user } = useAuth();
  const [tab, setTab] = useState('batches');
  const [batches, setBatches] = useState([]);
  const [requests, setRequests] = useState([]);
  const [creating, setCreating] = useState(false);
  const [qrBatch, setQrBatch] = useState(null);
  const [error, setError] = useState('');

  const farmerId = user?.role === 'farmer' ? user.id : null;

  const load = useCallback(async () => {
    try {
      const [mine, received] = await Promise.all([batchAPI.byFarmer(farmerId), transactionAPI.received(farmerId)]);
      setBatches(mine);
      setRequests(received);
    } catch (err) {
      setError(err.message);
    }
  }, [farmerId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() only sets state after the server answered
    if (farmerId) load();
  }, [farmerId, load]);

  return (
    <DashboardLayout
      role="farmer"
      title="Farmer Dashboard"
      tabs={{ batches: `My batches (${batches.length})`, requests: `Requests to me (${requests.length})` }}
      tab={tab}
      onTab={setTab}
      action={
        <button
          onClick={() => {
            setCreating(!creating);
            setTab('batches');
          }}
          className="btn-primary"
        >
          {creating ? 'Cancel' : 'New batch'}
        </button>
      }
    >
      <Notice>{error}</Notice>
      {tab === 'requests' && <RequestList requests={requests} onAnswered={load} />}
      {tab === 'batches' && (
        <>
          {creating && (
            <BatchForm
              onCreated={() => {
                setCreating(false);
                load();
              }}
            />
          )}
          {batches.length === 0 && !creating && (
            <div className="card" style={{ padding: '2rem', textAlign: 'center' }}>
              <p style={{ color: '#6b7280' }}>You have no batches yet. Create one to get its QR code.</p>
            </div>
          )}
          {batches.map((batch) => (
            <BatchCard key={batch._id} batch={batch} onShowQr={setQrBatch} />
          ))}
        </>
      )}
      {qrBatch && <BatchQrModal batch={qrBatch} onClose={() => setQrBatch(null)} />}
    </DashboardLayout>
  );
};

export default FarmerDashboard;
