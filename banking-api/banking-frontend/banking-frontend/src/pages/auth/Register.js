import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { register } from '../../services/api';
import toast from 'react-hot-toast';
import { Building2 } from 'lucide-react';

export default function Register() {
  const [form, setForm] = useState({ username: '', password: '', email: '', fullName: '' });
  const [loading, setLoading] = useState(false);
  const { loginUser } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await register(form);
      loginUser(res.data.data);
      toast.success('Account created successfully!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally { setLoading(false); }
  };

  const field = (key, label, type = 'text', placeholder) => (
    <div style={{ marginBottom: '16px' }}>
      <label style={{ display: 'block', fontSize: '13px', fontWeight: '500',
        color: 'var(--text-secondary)', marginBottom: '8px' }}>{label}</label>
      <input type={type} value={form[key]} onChange={e => setForm({...form, [key]: e.target.value})}
        placeholder={placeholder} required
        style={{ width: '100%', padding: '11px 14px', background: 'var(--bg-secondary)',
          border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-primary)',
          fontSize: '14px', outline: 'none', boxSizing: 'border-box' }} />
    </div>
  );

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', display: 'flex',
      alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div style={{ width: '100%', maxWidth: '400px' }}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <div style={{ width: '56px', height: '56px', borderRadius: '16px',
            background: 'linear-gradient(135deg, var(--accent), #6366f1)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <Building2 size={28} color="white" />
          </div>
          <h1 style={{ fontSize: '26px', fontWeight: '700', letterSpacing: '-0.5px' }}>Create Account</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '6px', fontSize: '14px' }}>
            Join NexBank today
          </p>
        </div>

        <div style={{ background: 'var(--bg-card)', borderRadius: '16px',
          border: '1px solid var(--border)', padding: '32px' }}>
          <form onSubmit={handleSubmit}>
            {field('fullName', 'Full Name', 'text', 'John Doe')}
            {field('username', 'Username', 'text', 'johndoe')}
            {field('email', 'Email', 'email', 'john@example.com')}
            {field('password', 'Password', 'password', 'Min 8 characters')}
            <button type="submit" disabled={loading}
              style={{ width: '100%', padding: '12px', background: 'var(--accent)',
                border: 'none', borderRadius: '8px', color: 'white', fontSize: '14px',
                fontWeight: '600', cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.7 : 1, marginTop: '8px' }}>
              {loading ? 'Creating...' : 'Create Account'}
            </button>
          </form>
          <p style={{ textAlign: 'center', marginTop: '20px', fontSize: '13px',
            color: 'var(--text-secondary)' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: '500' }}>
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
