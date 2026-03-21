import React, { useState, useEffect } from 'react';
import { getAccounts, createAccount, updateAccountStatus } from '../../services/api';
import toast from 'react-hot-toast';
import { Plus, CreditCard, Snowflake, CheckCircle, X } from 'lucide-react';

const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
const fmtDate = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

const statusColor = { ACTIVE: 'var(--success)', FROZEN: '#60a5fa', INACTIVE: 'var(--text-muted)', CLOSED: 'var(--danger)' };

export default function Accounts() {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ accountType: 'CHECKING', currencyCode: 'USD' });
  const [creating, setCreating] = useState(false);

  const fetchAccounts = () => {
    getAccounts().then(res => setAccounts(res.data.data)).finally(() => setLoading(false));
  };

  useEffect(() => { fetchAccounts(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await createAccount(form);
      toast.success('Account created successfully!');
      setShowCreate(false);
      fetchAccounts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create account');
    } finally { setCreating(false); }
  };

  const handleStatusChange = async (accountNumber, status) => {
    try {
      await updateAccountStatus(accountNumber, status);
      toast.success(`Account ${status.toLowerCase()}`);
      fetchAccounts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  if (loading) return <div style={{ color: 'var(--text-muted)', padding: '40px' }}>Loading...</div>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '700', letterSpacing: '-0.5px' }}>Accounts</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '4px', fontSize: '14px' }}>
            Manage your bank accounts
          </p>
        </div>
        <button onClick={() => setShowCreate(true)}
          style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 18px',
            background: 'var(--accent)', border: 'none', borderRadius: '8px', color: 'white',
            fontSize: '14px', fontWeight: '600', cursor: 'pointer' }}>
          <Plus size={16} /> New Account
        </button>
      </div>

      {/* Create Modal */}
      {showCreate && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex',
          alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border)',
            padding: '28px', width: '380px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '700' }}>Open New Account</h3>
              <button onClick={() => setShowCreate(false)} style={{ background: 'none', border: 'none',
                cursor: 'pointer', color: 'var(--text-muted)' }}><X size={20} /></button>
            </div>
            <form onSubmit={handleCreate}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '500',
                  color: 'var(--text-secondary)', marginBottom: '8px' }}>Account Type</label>
                <select value={form.accountType} onChange={e => setForm({...form, accountType: e.target.value})}
                  style={{ width: '100%', padding: '11px 14px', background: 'var(--bg-secondary)',
                    border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-primary)',
                    fontSize: '14px', outline: 'none' }}>
                  <option value="CHECKING">Checking</option>
                  <option value="SAVINGS">Savings</option>
                  <option value="MONEY_MARKET">Money Market</option>
                  <option value="CERTIFICATE_OF_DEPOSIT">Certificate of Deposit</option>
                </select>
              </div>
              <div style={{ marginBottom: '24px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '500',
                  color: 'var(--text-secondary)', marginBottom: '8px' }}>Currency</label>
                <select value={form.currencyCode} onChange={e => setForm({...form, currencyCode: e.target.value})}
                  style={{ width: '100%', padding: '11px 14px', background: 'var(--bg-secondary)',
                    border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-primary)',
                    fontSize: '14px', outline: 'none' }}>
                  <option value="USD">USD — US Dollar</option>
                  <option value="EUR">EUR — Euro</option>
                  <option value="GBP">GBP — British Pound</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button type="button" onClick={() => setShowCreate(false)}
                  style={{ flex: 1, padding: '11px', background: 'var(--bg-secondary)',
                    border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-secondary)',
                    fontSize: '14px', cursor: 'pointer' }}>Cancel</button>
                <button type="submit" disabled={creating}
                  style={{ flex: 1, padding: '11px', background: 'var(--accent)',
                    border: 'none', borderRadius: '8px', color: 'white',
                    fontSize: '14px', fontWeight: '600', cursor: 'pointer' }}>
                  {creating ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Accounts Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px' }}>
        {accounts.map(acc => (
          <div key={acc.id} style={{ background: 'var(--bg-card)', borderRadius: '16px',
            border: '1px solid var(--border)', padding: '20px', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px',
              background: `${statusColor[acc.status] || 'var(--border)'}` }} />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '10px',
                  background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CreditCard size={18} color="var(--accent)" />
                </div>
                <div>
                  <div style={{ fontSize: '14px', fontWeight: '600' }}>{acc.accountType}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{acc.currencyCode}</div>
                </div>
              </div>
              <div style={{ fontSize: '12px', fontWeight: '600', padding: '4px 10px', borderRadius: '20px',
                background: `${statusColor[acc.status]}20`, color: statusColor[acc.status] }}>
                {acc.status}
              </div>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>Account Number</div>
              <div style={{ fontSize: '13px', fontFamily: 'DM Mono, monospace', letterSpacing: '1px' }}>
                {acc.accountNumber.replace(/(\d{4})/g, '$1 ').trim()}
              </div>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>Balance</div>
              <div style={{ fontSize: '24px', fontWeight: '700', fontFamily: 'DM Mono, monospace', letterSpacing: '-0.5px' }}>
                {fmt(acc.balance)}
              </div>
            </div>

            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '16px' }}>
              Opened {fmtDate(acc.createdAt)}
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              {acc.status === 'ACTIVE' && (
                <button onClick={() => handleStatusChange(acc.accountNumber, 'FROZEN')}
                  style={{ flex: 1, padding: '8px', background: 'rgba(96,165,250,0.1)',
                    border: '1px solid rgba(96,165,250,0.3)', borderRadius: '8px', color: '#60a5fa',
                    fontSize: '12px', fontWeight: '500', cursor: 'pointer', display: 'flex',
                    alignItems: 'center', justifyContent: 'center', gap: '5px' }}>
                  <Snowflake size={13} /> Freeze
                </button>
              )}
              {acc.status === 'FROZEN' && (
                <button onClick={() => handleStatusChange(acc.accountNumber, 'ACTIVE')}
                  style={{ flex: 1, padding: '8px', background: 'var(--success-glow)',
                    border: '1px solid rgba(16,185,129,0.3)', borderRadius: '8px', color: 'var(--success)',
                    fontSize: '12px', fontWeight: '500', cursor: 'pointer', display: 'flex',
                    alignItems: 'center', justifyContent: 'center', gap: '5px' }}>
                  <CheckCircle size={13} /> Unfreeze
                </button>
              )}
              {(acc.status === 'ACTIVE' || acc.status === 'FROZEN') && (
                <button onClick={() => handleStatusChange(acc.accountNumber, 'CLOSED')}
                  style={{ padding: '8px 12px', background: 'var(--danger-glow)',
                    border: '1px solid rgba(239,68,68,0.3)', borderRadius: '8px', color: 'var(--danger)',
                    fontSize: '12px', fontWeight: '500', cursor: 'pointer' }}>
                  Close
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
