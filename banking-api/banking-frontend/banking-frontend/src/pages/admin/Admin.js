import React, { useState, useEffect } from 'react';
import { adminGetAllAccounts, adminGetUserAccounts, adminFreezeAccount } from '../../services/api';
import toast from 'react-hot-toast';
import { Shield, Snowflake, Search } from 'lucide-react';

const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
const statusColor = { ACTIVE: 'var(--success)', FROZEN: '#60a5fa', INACTIVE: 'var(--text-muted)', CLOSED: 'var(--danger)' };

export default function Admin() {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState('');
  const [searching, setSearching] = useState(false);

  const fetchAll = () => {
    setLoading(true);
    adminGetAllAccounts().then(res => setAccounts(res.data.data)).finally(() => setLoading(false));
  };

  useEffect(() => { fetchAll(); }, []);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!userId) { fetchAll(); return; }
    setSearching(true);
    try {
      const res = await adminGetUserAccounts(userId);
      setAccounts(res.data.data);
    } catch (err) {
      toast.error('User not found');
    } finally { setSearching(false); }
  };

  const handleFreeze = async (accountNumber) => {
    try {
      await adminFreezeAccount(accountNumber);
      toast.success('Account frozen');
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to freeze account');
    }
  };

  return (
    <div>
      <div style={{ marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
          <div style={{ width: '32px', height: '32px', borderRadius: '8px',
            background: 'rgba(245,158,11,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Shield size={16} color="var(--gold)" />
          </div>
          <h1 style={{ fontSize: '24px', fontWeight: '700', letterSpacing: '-0.5px' }}>Admin Panel</h1>
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
          System-wide account management
        </p>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '24px' }}>
        {[
          { label: 'Total Accounts', value: accounts.length },
          { label: 'Active', value: accounts.filter(a => a.status === 'ACTIVE').length, color: 'var(--success)' },
          { label: 'Frozen', value: accounts.filter(a => a.status === 'FROZEN').length, color: '#60a5fa' },
          { label: 'Total Assets', value: fmt(accounts.reduce((s, a) => s + a.balance, 0)), mono: true },
        ].map(({ label, value, color, mono }) => (
          <div key={label} style={{ background: 'var(--bg-card)', borderRadius: '12px',
            border: '1px solid var(--border)', padding: '16px' }}>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '6px' }}>{label}</div>
            <div style={{ fontSize: '22px', fontWeight: '700', color: color || 'var(--text-primary)',
              fontFamily: mono ? 'DM Mono, monospace' : 'inherit' }}>{value}</div>
          </div>
        ))}
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: '320px' }}>
          <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%',
            transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input value={userId} onChange={e => setUserId(e.target.value)} placeholder="Search by User ID..."
            style={{ width: '100%', padding: '10px 12px 10px 36px', background: 'var(--bg-card)',
              border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-primary)',
              fontSize: '14px', outline: 'none', boxSizing: 'border-box' }} />
        </div>
        <button type="submit" disabled={searching}
          style={{ padding: '10px 18px', background: 'var(--accent)', border: 'none',
            borderRadius: '8px', color: 'white', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}>
          {searching ? 'Searching...' : 'Search'}
        </button>
        {userId && (
          <button type="button" onClick={() => { setUserId(''); fetchAll(); }}
            style={{ padding: '10px 18px', background: 'var(--bg-card)', border: '1px solid var(--border)',
              borderRadius: '8px', color: 'var(--text-secondary)', fontSize: '13px', cursor: 'pointer' }}>
            Clear
          </button>
        )}
      </form>

      {/* Table */}
      <div style={{ background: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border)', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {['Owner', 'Account Number', 'Type', 'Balance', 'Status', 'Created', 'Actions'].map(h => (
                <th key={h} style={{ padding: '14px 16px', textAlign: 'left', fontSize: '12px',
                  fontWeight: '600', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</td></tr>
            ) : accounts.map(acc => (
              <tr key={acc.id} style={{ borderBottom: '1px solid var(--border)' }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-card-hover)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                <td style={{ padding: '14px 16px', fontSize: '13px', fontWeight: '500' }}>{acc.ownerName}</td>
                <td style={{ padding: '14px 16px', fontSize: '12px', fontFamily: 'DM Mono, monospace',
                  color: 'var(--text-secondary)' }}>{acc.accountNumber}</td>
                <td style={{ padding: '14px 16px', fontSize: '13px' }}>{acc.accountType}</td>
                <td style={{ padding: '14px 16px', fontSize: '13px', fontWeight: '600',
                  fontFamily: 'DM Mono, monospace' }}>{fmt(acc.balance)}</td>
                <td style={{ padding: '14px 16px' }}>
                  <span style={{ fontSize: '11px', fontWeight: '600', padding: '3px 8px', borderRadius: '12px',
                    background: `${statusColor[acc.status]}20`, color: statusColor[acc.status] }}>
                    {acc.status}
                  </span>
                </td>
                <td style={{ padding: '14px 16px', fontSize: '12px', color: 'var(--text-muted)' }}>
                  {new Date(acc.createdAt).toLocaleDateString()}
                </td>
                <td style={{ padding: '14px 16px' }}>
                  {acc.status === 'ACTIVE' && (
                    <button onClick={() => handleFreeze(acc.accountNumber)}
                      style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 12px',
                        background: 'rgba(96,165,250,0.1)', border: '1px solid rgba(96,165,250,0.3)',
                        borderRadius: '6px', color: '#60a5fa', fontSize: '12px', fontWeight: '500', cursor: 'pointer' }}>
                      <Snowflake size={12} /> Freeze
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
