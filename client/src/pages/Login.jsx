import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isDemo, userAPI } from '../services/api';
import { proveWallet } from '../services/wallet';
import { useAuth } from '../context/useAuth';
import Notice from '../components/Notice';

const ROLES = { farmer: 'Farmer', trader: 'Trader', retailer: 'Retailer' };

const Field = ({ label, children, ...props }) => (
  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#374151', marginBottom: '1rem' }}>
    {label}
    {children || <input className="input" required {...props} />}
  </label>
);

const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [registering, setRegistering] = useState(false);
  const [demo, setDemo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    isDemo().then(setDemo).catch(() => {});
  }, []);

  /** Signs in with the wallet, or on a demo server with whatever was typed. */
  const submit = async (event) => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.target));
    setBusy(true);
    setError('');
    try {
      const proof = demo ? {} : await proveWallet();
      const { user } = await (registering ? userAPI.register : userAPI.login)({ ...form, ...proof });
      login(user);
      navigate(`/${user.role}-dashboard`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem 1rem' }}>
      <div className="card" style={{ width: '100%', maxWidth: '450px', padding: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', textAlign: 'center', marginTop: 0 }}>{registering ? 'Create account' : 'Sign in'}</h1>
        <Notice>{error}</Notice>
        <form onSubmit={submit}>
          {registering && (
            <>
              <Field label="Full name" name="name" autoComplete="name" />
              <Field label="Role">
                <select name="role" className="input">
                  {Object.entries(ROLES).map(([value, name]) => (
                    <option key={value} value={value}>
                      {name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Location" name="location" />
            </>
          )}
          {(registering || demo) && <Field label="Phone number" name="phone" type="tel" autoComplete="tel" />}
          {registering && demo && <Field label="Wallet address" name="walletAddress" placeholder="0x…" pattern="0x[0-9a-fA-F]{40}" />}
          <button disabled={busy} className="btn-primary" style={{ width: '100%' }}>
            {busy ? 'Please wait…' : demo ? (registering ? 'Create account' : 'Sign in') : 'Continue with wallet'}
          </button>
        </form>
        <p style={{ fontSize: '0.875rem', color: '#6b7280', textAlign: 'center' }}>
          {demo
            ? 'This is a demo server. Anyone can sign in with any registered phone number.'
            : 'Your wallet signs a short message to prove who you are. It is free and sends no transaction.'}
        </p>
        <button
          onClick={() => setRegistering(!registering)}
          style={{ display: 'block', margin: '1rem auto 0', background: 'none', border: 'none', color: '#047857', fontWeight: 600, cursor: 'pointer' }}
        >
          {registering ? 'I already have an account' : 'Create an account'}
        </button>
      </div>
    </div>
  );
};

export default Login;
