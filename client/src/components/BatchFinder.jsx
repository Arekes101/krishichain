import { useEffect, useRef, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { batchIdFrom } from '../services/batchId';

/** Scans a QR code with the camera. Calls onScan once with the text in it. */
const Scanner = ({ onScan }) => {
  const callback = useRef(onScan);

  useEffect(() => {
    const scanner = new Html5QrcodeScanner('qr-scanner', { qrbox: { width: 250, height: 250 }, fps: 10, aspectRatio: 1 });
    scanner.render(
      (text) => callback.current(text),
      () => {} // called for every frame without a code
    );
    return () => {
      scanner.clear().catch(() => {});
    };
  }, []);

  return <div id="qr-scanner" />;
};

/** Finds a batch by QR code or by typing its ID. */
const BatchFinder = ({ title, onFind, busy }) => {
  const [scanning, setScanning] = useState(false);
  const [text, setText] = useState('');

  const find = (value) => {
    setScanning(false);
    onFind(batchIdFrom(value));
  };

  return (
    <div className="card" style={{ padding: '2rem', textAlign: 'center' }}>
      <h3 style={{ marginTop: 0 }}>{title}</h3>
      {scanning && <Scanner onScan={find} />}
      <button onClick={() => setScanning(!scanning)} className={scanning ? 'btn-secondary' : 'btn-primary'}>
        {scanning ? 'Stop scanning' : 'Scan QR code'}
      </button>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          find(text);
        }}
        style={{ display: 'flex', gap: '0.5rem', maxWidth: '450px', margin: '1.5rem auto 0' }}
      >
        <input className="input" aria-label="Batch ID" placeholder="or type the batch ID" value={text} onChange={(event) => setText(event.target.value)} required />
        <button className="btn-secondary" disabled={busy}>
          {busy ? 'Searching…' : 'Find'}
        </button>
      </form>
    </div>
  );
};

export default BatchFinder;
