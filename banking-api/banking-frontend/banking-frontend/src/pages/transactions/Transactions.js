import React, { useState, useEffect } from 'react';
import { getAccounts, deposit, withdraw, transfer } from '../../services/api';
import toast from 'react-hot-toast';
import { TrendingUp, TrendingDown, ArrowLeftRight } from 'lucide-react';

const tabs = [
  { id: 'deposit', label: 'Deposit', icon: TrendingUp, color: 'var(--success)' },
  { id: 'withdraw', label: 'Withdraw', icon: TrendingDown, color: 'var(--danger)' },
  { id: 'transfer', label: 'Transfer', icon: ArrowLeftRight, color: 'var(--accent)' },
];

const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);

export default function Transactions() {
  const [activeTab, setActiveTab] = useState('deposit');
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ accountNumber: '', targetAccountNumber: '', amount: '', description: '' });
  const [result, setResult] = useState(null);

  useEffect(() => {
    getAccounts().then(res => {
      const active = res.data.data.filter(a => a.status === 'ACTIVE');
      setAccounts(active);
      if (active.length > 0) setForm(f => ({ ...f, accountNumber: active[0].accountNumber }));
    });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      let res;
      const data = { amount: parseFloat(form.amount), description: form.description };
      if (activeTab === 'deposit') res = await deposit(form.accountNumber, data);
      else if (activeTab === 'withdraw') res = await withdraw(form.accountNumber, data);
      else res = await transfer({ sourceAccountNumber: form.accountNumber, targetAccountNumber: form.targetAccountNumber, ...data });
      setResult(res.data.data);
      toast.success(`${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} successful!`);
      setForm(f => ({ ...f, amount: '', description: '' }));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Transaction failed');
    } finally { setLoading(false); }
  };

  const activeColor = tabs.find(t => t.id === activeTab)?.color;

  return (
    <div>
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: '700', letterSpacing: '-0.5px' }}>Transactions</h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: '4px', fontSize: '14px' }}>
          Deposit, withdraw, or transfer funds
        </p>
      </div>

      <div style={{ maxWidth: '520px' }}>
        {/* Tabs */}
        <div style={{ display: 'flex', gap: '4px', background: 'var(--bg-card)',
          borderRadius: '12px', padding: '4px', border: '1px solid var(--border)', marginBottom: '24px' }}>
          {tabs.map(({ id, label, icon: Icon, color }) => (
            <button key={id} onClick={() => { setActiveTab(id); setResult(null); }}
              style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', cursor: 'pointer',
                fontSize: '13px', fontWeight: '600', transition: 'all 0.15s',
                background: activeTab === id ? color : 'transparent',
                color: activeTab === id ? 'white' : 'var(--text-secondary)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>

        {/* Form */}
        <div style={{ background: 'var(--bg-card)', borderRadius: '16px',
          border: `1px solid var(--border)`, padding: '24px' }}>
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '500',
                color: 'var(--text-secondary)', marginBottom: '8px' }}>
                {activeTab === 'transfer' ? 'Source Account' : 'Account'}
              </label>
              <select value={form.accountNumber} onChange={e => setForm({...form, accountNumber: e.target.value})}
                style={{ width: '100%', padding: '11px 14px', background: 'var(--bg-secondary)',
                  border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-primary)',
                  fontSize: '14px', outline: 'none' }}>
                {accounts.map(a => (
                  <option key={a.id} value={a.accountNumber}>
                    {a.accountType} — {a.accountNumber} ({fmt(a.balance)})
                  </option>
                ))}
              </select>
            </div>

            {activeTab === 'transfer' && (
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '500',
                  color: 'var(--text-secondary)', marginBottom: '8px' }}>Target Account Number</label>
                <input value={form.targetAccountNumber}
                  onChange={e => setForm({...form, targetAccountNumber: e.target.value})}
                  placeholder="Enter account number" required
                  style={{ width: '100%', padding: '11px 14px', background: 'var(--bg-secondary)',
                    border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-primary)',
                    fontSize: '14px', outline: 'none', boxSizing: 'border-box' }} />
              </div>
            )}

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '500',
                color: 'var(--text-secondary)', marginBottom: '8px' }}>Amount (USD)</label>
              <input type="number" value={form.amount} onChange={e => setForm({...form, amount: e.target.value})}
                placeholder="0.00" min="0.01" step="0.01" required
                style={{ width: '100%', padding: '11px 14px', background: 'var(--bg-secondary)',
                  border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-primary)',
                  fontSize: '14px', outline: 'none', boxSizing: 'border-box' }} />
            </div>

            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '500',
                color: 'var(--text-secondary)', marginBottom: '8px' }}>Description (optional)</label>
              <input value={form.description} onChange={e => setForm({...form, description: e.target.value})}
                placeholder="Add a note..."
                style={{ width: '100%', padding: '11px 14px', background: 'var(--bg-secondary)',
                  border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-primary)',
                  fontSize: '14px', outline: 'none', boxSizing: 'border-box' }} />
            </div>

            <button type="submit" disabled={loading}
              style={{ width: '100%', padding: '12px', background: activeColor,
                border: 'none', borderRadius: '8px', color: 'white', fontSize: '14px',
                fontWeight: '600', cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
              {loading ? 'Processing...' : `Confirm ${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}`}
            </button>
          </form>
        </div>

        {/* Result */}
        {result && (
          <div style={{ marginTop: '16px', background: 'var(--success-glow)', border: '1px solid rgba(16,185,129,0.3)',
            borderRadius: '12px', padding: '16px' }}>
            <div style={{ fontSize: '13px', fontWeight: '600', color: 'var(--success)', marginBottom: '8px' }}>
              ✓ Transaction Completed
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontFamily: 'DM Mono, monospace' }}>
              REF: {result.referenceNumber}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
              Amount: {fmt(result.amount)} · Status: {result.status}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
