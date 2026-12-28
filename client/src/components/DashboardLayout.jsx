import { useAuth } from '../context/useAuth';

/** The frame of a dashboard: who is signed in, and a row of tabs. Only shown to users with the right role. */
const DashboardLayout = ({ role, title, tabs, tab, onTab, action, children }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user?.role !== role) return <p style={{ textAlign: 'center', padding: '3rem' }}>Sign in as a {role} to see this page.</p>;

  return (
    <div>
      <div style={{ backgroundColor: 'white', borderBottom: '1px solid #e5e7eb', padding: '1.5rem 1rem 0' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
            <h1 style={{ fontSize: '1.5rem', margin: 0 }}>{title}</h1>
            {action}
          </div>
          <p style={{ color: '#6b7280' }}>
            Welcome back, <strong>{user.name}</strong>
          </p>
          {Object.entries(tabs).map(([id, name]) => (
            <button key={id} onClick={() => onTab(id)} aria-current={tab === id ? 'page' : undefined} className="tab">
              {name}
            </button>
          ))}
        </div>
      </div>
      <div style={{ maxWidth: '1200px', margin: '2rem auto', padding: '0 1rem' }}>{children}</div>
    </div>
  );
};

export default DashboardLayout;
