import React, { useState, useEffect } from 'react';
import { getMyTransactions, getAccounts, getAccountHistory } from '../../services/api';
import { TrendingUp, TrendingDown, ArrowLeftRight, ChevronLeft, ChevronRight } from 'lucide-react';

const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
const fmtDate = (d) => new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const txColor = { DEPOSIT: 'var(--success)', WITHDRAWAL: 'var(--danger)', TRANSFER: 'var(--accent)', PAYMENT: 'var(--warning)', FEE: 'var(--text-muted)' };
const txIcon = { DEPOSIT: TrendingUp, WITHDRAWAL: TrendingDown, TRANSFER: ArrowLeftRight };

export default function History() {
  const [transactions, setTransactions] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [selectedAccount, setSelectedAccount] = useState('all');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => { getAccounts().then(res => setAccounts(res.data.data)); }, []);

  useEffect(() => {
    setLoading(true);
    const fn = selectedAccount === 'all'
      ? getMyTransactions(page, 10)
      : getAccountHistory(selectedAccount, page, 10);
    fn.then(res => {
      setTransactions(res.data.data.content);
      setTotalPages(res.data.data.totalPages);
    }).finally(() => setLoading(false));
  }, [selectedAccount, page]);

  return (
    <div>
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: '700', letterSpacing: '-0.5px' }}>Transaction History</h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: '4px', fontSize: '14px' }}>
          All your financial activity
        </p>
      </div>

      <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <button onClick={() => { setSelectedAccount('all'); setPage(0); }}
          style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid',
            borderColor: selectedAccount === 'all' ? 'var(--accent)' : 'var(--border)',
            background: selectedAccount === 'all' ? 'var(--accent-glow)' : 'transparent',
            color: selectedAccount === 'all' ? 'var(--accent)' : 'var(--text-secondary)',
            fontSize: '13px', fontWeight: '500', cursor: 'pointer' }}>
          All Accounts
        </button>
        {accounts.map(a => (
          <button key={a.id} onClick={() => { setSelectedAccount(a.accountNumber); setPage(0); }}
            style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid',
              borderColor: selectedAccount === a.accountNumber ? 'var(--accent)' : 'var(--border)',
              background: selectedAccount === a.accountNumber ? 'var(--accent-glow)' : 'transparent',
              color: selectedAccount === a.accountNumber ? 'var(--accent)' : 'var(--text-secondary)',
              fontSize: '13px', fontWeight: '500', cursor: 'pointer' }}>
            {a.accountType} ••{a.accountNumber.slice(-4)}
          </button>
        ))}
      </div>

      <div style={{ background: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border)', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {['Type', 'Reference', 'From', 'To', 'Amount', 'Date', 'Status'].map(h => (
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
            ) : transactions.length === 0 ? (
              <tr><td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>No transactions found</td></tr>
            ) : transactions.map(tx => {
              const Icon = txIcon[tx.transactionType] || ArrowLeftRight;
              const color = txColor[tx.transactionType] || 'var(--text-muted)';
              return (
                <tr key={tx.id} style={{ borderBottom: '1px solid var(--border)' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-card-hover)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{ width: '28px', height: '28px', borderRadius: '7px',
                        background: `${color}20`, display: 'flex', alignItems: 'center',
                        justifyContent: 'center', color }}>
                        <Icon size={13} />
                      </div>
                      <span style={{ fontSize: '13px', fontWeight: '500' }}>{tx.transactionType}</span>
                    </div>
                  </td>
                  <td style={{ padding: '14px 16px', fontSize: '12px', fontFamily: 'DM Mono, monospace',
                    color: 'var(--text-muted)' }}>{tx.referenceNumber}</td>
                  <td style={{ padding: '14px 16px', fontSize: '12px', fontFamily: 'DM Mono, monospace',
                    color: 'var(--text-secondary)' }}>{tx.sourceAccountNumber || '—'}</td>
                  <td style={{ padding: '14px 16px', fontSize: '12px', fontFamily: 'DM Mono, monospace',
                    color: 'var(--text-secondary)' }}>{tx.targetAccountNumber || '—'}</td>
                  <td style={{ padding: '14px 16px', fontSize: '14px', fontWeight: '700',
                    fontFamily: 'DM Mono, monospace', color }}>
                    {tx.transactionType === 'DEPOSIT' ? '+' : '-'}{fmt(tx.amount)}
                  </td>
                  <td style={{ padding: '14px 16px', fontSize: '12px', color: 'var(--text-muted)' }}>
                    {fmtDate(tx.createdAt)}
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <span style={{ fontSize: '11px', fontWeight: '600', padding: '3px 8px', borderRadius: '12px',
                      background: 'var(--success-glow)', color: 'var(--success)' }}>{tx.status}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px', padding: '16px',
            borderTop: '1px solid var(--border)' }}>
            <button onClick={() => setPage(p => p - 1)} disabled={page === 0}
              style={{ padding: '6px 10px', background: 'var(--bg-secondary)', border: '1px solid var(--border)',
                borderRadius: '6px', cursor: page === 0 ? 'not-allowed' : 'pointer', color: 'var(--text-secondary)',
                opacity: page === 0 ? 0.4 : 1 }}>
              <ChevronLeft size={16} />
            </button>
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              Page {page + 1} of {totalPages}
            </span>
            <button onClick={() => setPage(p => p + 1)} disabled={page >= totalPages - 1}
              style={{ padding: '6px 10px', background: 'var(--bg-secondary)', border: '1px solid var(--border)',
                borderRadius: '6px', cursor: page >= totalPages - 1 ? 'not-allowed' : 'pointer',
                color: 'var(--text-secondary)', opacity: page >= totalPages - 1 ? 0.4 : 1 }}>
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
