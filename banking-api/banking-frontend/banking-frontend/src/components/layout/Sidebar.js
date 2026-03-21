import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard, CreditCard, ArrowLeftRight,
  History, Shield, LogOut, Building2
} from 'lucide-react';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/accounts', icon: CreditCard, label: 'Accounts' },
  { to: '/transactions', icon: ArrowLeftRight, label: 'Transfer' },
  { to: '/history', icon: History, label: 'History' },
];

export default function Sidebar() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <aside style={{
      width: '240px', minHeight: '100vh', background: 'var(--bg-secondary)',
      borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column',
      position: 'fixed', left: 0, top: 0, bottom: 0, zIndex: 100
    }}>
      <div style={{ padding: '24px 20px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '36px', height: '36px', borderRadius: '10px',
            background: 'linear-gradient(135deg, var(--accent), #6366f1)',
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <Building2 size={20} color="white" />
          </div>
          <div>
            <div style={{ fontWeight: '700', fontSize: '15px', letterSpacing: '-0.3px' }}>NexBank</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Enterprise Banking</div>
          </div>
        </div>
      </div>

      <div style={{ padding: '16px 12px', flex: 1 }}>
        <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600',
          letterSpacing: '0.08em', textTransform: 'uppercase', padding: '0 8px', marginBottom: '8px' }}>
          Main Menu
        </div>
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to} style={({ isActive }) => ({
            display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px',
            borderRadius: '8px', marginBottom: '2px', textDecoration: 'none', fontSize: '14px',
            fontWeight: '500', transition: 'all 0.15s',
            background: isActive ? 'var(--accent-glow)' : 'transparent',
            color: isActive ? 'var(--accent)' : 'var(--text-secondary)',
            borderLeft: isActive ? '2px solid var(--accent)' : '2px solid transparent'
          })}>
            <Icon size={16} />
            {label}
          </NavLink>
        ))}

        {isAdmin() && (
          <>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600',
              letterSpacing: '0.08em', textTransform: 'uppercase', padding: '0 8px',
              marginTop: '16px', marginBottom: '8px' }}>
              Admin
            </div>
            <NavLink to="/admin" style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px',
              borderRadius: '8px', marginBottom: '2px', textDecoration: 'none', fontSize: '14px',
              fontWeight: '500', transition: 'all 0.15s',
              background: isActive ? 'rgba(245, 158, 11, 0.1)' : 'transparent',
              color: isActive ? 'var(--gold)' : 'var(--text-secondary)',
              borderLeft: isActive ? '2px solid var(--gold)' : '2px solid transparent'
            })}>
              <Shield size={16} />
              Admin Panel
            </NavLink>
          </>
        )}
      </div>

      <div style={{ padding: '16px 12px', borderTop: '1px solid var(--border)' }}>
        <div style={{ padding: '10px 12px', borderRadius: '8px', background: 'var(--bg-card)',
          marginBottom: '8px' }}>
          <div style={{ fontSize: '13px', fontWeight: '600' }}>{user?.username}</div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
            {user?.roles?.[0]?.replace('ROLE_', '')}
          </div>
        </div>
        <button onClick={handleLogout} style={{
          display: 'flex', alignItems: 'center', gap: '10px', width: '100%',
          padding: '10px 12px', borderRadius: '8px', border: 'none', cursor: 'pointer',
          background: 'transparent', color: 'var(--danger)', fontSize: '14px', fontWeight: '500'
        }}>
          <LogOut size={16} /> Logout
        </button>
      </div>
    </aside>
  );
}
