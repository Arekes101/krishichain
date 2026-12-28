const COLORS = {
  error: { backgroundColor: '#fee2e2', color: '#b91c1c' },
  success: { backgroundColor: '#d1fae5', color: '#065f46' }
};

const Notice = ({ type = 'error', children }) =>
  children ? (
    <p role={type === 'error' ? 'alert' : 'status'} style={{ ...COLORS[type], padding: '0.75rem 1rem', borderRadius: '0.5rem', margin: '0 0 1rem' }}>
      {children}
    </p>
  ) : null;

export default Notice;
