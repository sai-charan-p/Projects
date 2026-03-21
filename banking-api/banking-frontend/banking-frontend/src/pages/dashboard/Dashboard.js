import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getAccounts, getMyTransactions } from '../../services/api';
import { TrendingUp, TrendingDown, ArrowLeftRight, Plus, CreditCard, Activity } from 'lucide-react';

const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
const fmtDate = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

const txColor = (type) => type === 'DEPOSIT' ? 'var(--success)' : type === 'WITHDRAWAL' ? 'var(--danger)' : 'var(--accent)';
const txIcon = (type) => type === 'DEPOSIT' ? <TrendingUp size={14} /> : type === 'WITHDRAWAL' ? <TrendingDown size={14} /> : <ArrowLeftRight size={14} />;

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getAccounts(), getMyTransactions(0, 5)])
      .then(([accRes, txRes]) => {
        setAccounts(accRes.data.data);
        setTransactions(txRes.data.data.content);
      })
      .finally(() => setLoading(false));
  }, []);

  const totalBalance = accounts.reduce((sum, a) => sum + (a.status === 'ACTIVE' ? a.balance : 0), 0);

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
      <div style={{ color: 'var(--text-muted)' }}>Loading...</div>
    </div>
  );

  return (
    <div>
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: '700', letterSpacing: '-0.5px' }}>
          Good day, {user?.username} 👋
        </h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: '4px', fontSize: '14px' }}>
          Here's your financial overview
        </p>
      </div>

      {/* Total Balance Card */}
      <div style={{ background: 'linear-gradient(135deg, #1e3a8a 0%, #1e40af 50%, #3b82f6 100%)',
        borderRadius: '16px', padding: '28px', marginBottom: '24px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: '-30px', right: '-30px', width: '150px', height: '150px',
          borderRadius: '50%', background: 'rgba(255,255,255,0.05)' }} />
        <div style={{ position: 'absolute', bottom: '-20px', right: '60px', width: '100px', height: '100px',
          borderRadius: '50%', background: 'rgba(255,255,255,0.05)' }} />
        <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.7)', marginBottom: '8px', fontWeight: '500' }}>
          Total Portfolio Balance
        </div>
        <div style={{ fontSize: '40px', fontWeight: '700', letterSpacing: '-1px', fontFamily: 'DM Mono, monospace' }}>
          {fmt(totalBalance)}
        </div>
        <div style={{ display: 'flex', gap: '16px', marginTop: '20px' }}>
          <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.7)' }}>
            {accounts.filter(a => a.status === 'ACTIVE').length} active accounts
          </div>
          <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.7)' }}>•</div>
          <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.7)' }}>
            {accounts.length} total accounts
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '24px' }}>
        {[
          { label: 'New Account', icon: Plus, color: 'var(--accent)', to: '/accounts' },
          { label: 'Transfer', icon: ArrowLeftRight, color: 'var(--success)', to: '/transactions' },
          { label: 'History', icon: Activity, color: 'var(--warning)', to: '/history' },
        ].map(({ label, icon: Icon, color, to }) => (
          <button key={label} onClick={() => navigate(to)}
            style={{ padding: '16px', background: 'var(--bg-card)', border: '1px solid var(--border)',
              borderRadius: '12px', cursor: 'pointer', display: 'flex', flexDirection: 'column',
              alignItems: 'center', gap: '8px', transition: 'all 0.15s' }}
            onMouseEnter={e => e.currentTarget.style.borderColor = color}
            onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}>
            <div style={{ width: '40px', height: '40px', borderRadius: '10px',
              background: `${color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icon size={18} color={color} />
            </div>
            <span style={{ fontSize: '13px', fontWeight: '500', color: 'var(--text-secondary)' }}>{label}</span>
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        {/* Accounts */}
        <div style={{ background: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border)', padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div style={{ fontSize: '15px', fontWeight: '600' }}>My Accounts</div>
            <button onClick={() => navigate('/accounts')} style={{ fontSize: '12px', color: 'var(--accent)',
              background: 'none', border: 'none', cursor: 'pointer', fontWeight: '500' }}>View all</button>
          </div>
          {accounts.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)', fontSize: '13px' }}>
              No accounts yet
            </div>
          ) : accounts.map(acc => (
            <div key={acc.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '12px', borderRadius: '10px', background: 'var(--bg-secondary)', marginBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '34px', height: '34px', borderRadius: '8px',
                  background: acc.status === 'ACTIVE' ? 'var(--accent-glow)' : 'rgba(239,68,68,0.1)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CreditCard size={15} color={acc.status === 'ACTIVE' ? 'var(--accent)' : 'var(--danger)'} />
                </div>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: '600' }}>{acc.accountType}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'DM Mono, monospace' }}>
                    •••• {acc.accountNumber.slice(-4)}
                  </div>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '14px', fontWeight: '600', fontFamily: 'DM Mono, monospace' }}>
                  {fmt(acc.balance)}
                </div>
                <div style={{ fontSize: '11px', color: acc.status === 'ACTIVE' ? 'var(--success)' : 'var(--danger)' }}>
                  {acc.status}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Recent Transactions */}
        <div style={{ background: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border)', padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div style={{ fontSize: '15px', fontWeight: '600' }}>Recent Activity</div>
            <button onClick={() => navigate('/history')} style={{ fontSize: '12px', color: 'var(--accent)',
              background: 'none', border: 'none', cursor: 'pointer', fontWeight: '500' }}>View all</button>
          </div>
          {transactions.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)', fontSize: '13px' }}>
              No transactions yet
            </div>
          ) : transactions.map(tx => (
            <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '30px', height: '30px', borderRadius: '8px',
                  background: `${txColor(tx.transactionType)}20`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: txColor(tx.transactionType) }}>
                  {txIcon(tx.transactionType)}
                </div>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: '500' }}>{tx.transactionType}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{fmtDate(tx.createdAt)}</div>
                </div>
              </div>
              <div style={{ fontSize: '13px', fontWeight: '600', fontFamily: 'DM Mono, monospace',
                color: tx.transactionType === 'DEPOSIT' ? 'var(--success)' : 'var(--text-primary)' }}>
                {tx.transactionType === 'DEPOSIT' ? '+' : '-'}{fmt(tx.amount)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
