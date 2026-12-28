import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

const Navbar = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { pathname } = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const dashboard = `/${user?.role}-dashboard`;

  const navStyle = {
    backgroundColor: '#059669',
    borderBottom: '1px solid #047857',
    padding: '1rem 0',
    position: 'sticky',
    top: 0,
    zIndex: 50
  };

  const containerStyle = {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '0 1rem',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  };

  const linkStyle = {
    color: '#ffffff',
    textDecoration: 'none',
    padding: '0.5rem 1rem',
    borderRadius: '0.5rem',
    backgroundColor: '#059669',
    fontWeight: '600'
  };

  const activeLinkStyle = {
    ...linkStyle,
    backgroundColor: '#047857',
    color: '#ffffff'
  };

  return (
    <nav style={navStyle}>
      <div style={containerStyle}>
        {/* Logo */}
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none' }}>
          <span style={{ fontSize: '1.5rem' }}>🌾</span>
          <span style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#ffffff' }}>KrishiChain</span>
        </Link>

        {/* Desktop Navigation */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Link to="/scan" style={pathname === '/scan' ? activeLinkStyle : linkStyle}>
            Scan
          </Link>
          <Link to="/consumer" style={pathname === '/consumer' ? activeLinkStyle : linkStyle}>
            Verify
          </Link>
          <Link to="/participants" style={pathname === '/participants' ? activeLinkStyle : linkStyle}>
            Participants
          </Link>

          {user ? (
            <>
              <Link to={dashboard} style={pathname === dashboard ? activeLinkStyle : linkStyle}>
                Dashboard
              </Link>
              <button
                onClick={handleLogout}
                style={{
                  backgroundColor: '#ef4444',
                  color: 'white',
                  padding: '0.5rem 1rem',
                  borderRadius: '0.5rem',
                  border: 'none',
                  cursor: 'pointer',
                  marginLeft: '0.5rem'
                }}
              >
                Logout
              </button>
            </>
          ) : (
            <Link to="/login" style={{ textDecoration: 'none', marginLeft: '0.5rem', backgroundColor: '#ffffff', color: '#059669', padding: '0.5rem 1rem', borderRadius: '0.5rem', fontWeight: '600' }}>
              Login
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
