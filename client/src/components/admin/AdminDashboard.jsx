import React, { useState, useEffect } from 'react';
import { BarChart3, Users, Vote, FileCheck, ArrowLeft, TrendingUp } from 'lucide-react';
import api from '../../services/api.js';
import { useI18n } from '../../contexts/I18nContext.jsx';

const StatCard = ({ icon: Icon, label, value, color }) => (
  <div className="card" style={{ padding: '20px 24px', display: 'flex', alignItems: 'center', gap: 16 }}>
    <div style={{ width: 48, height: 48, borderRadius: 8, background: `${color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={24} style={{ color }} />
    </div>
    <div>
      <p style={{ fontFamily: 'var(--font-sans)', fontSize: 28, fontWeight: 700, color: 'var(--color-navy)', margin: 0, lineHeight: 1 }}>{value}</p>
      <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--color-muted-fg)', margin: '4px 0 0', letterSpacing: '0.04em' }}>{label}</p>
    </div>
  </div>
);

const AdminDashboard = ({ onBack }) => {
  const [analytics, setAnalytics] = useState(null);
  const [elections, setElections] = useState([]);
  const [loading, setLoading] = useState(true);
  const { t } = useI18n();

  useEffect(() => {
    Promise.all([api.getAnalytics(), api.getAdminElections()])
      .then(([a, e]) => { setAnalytics(a); setElections(e.elections); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: 'var(--color-subtle)' }}>{t('loading')}</div>;

  return (
    <div style={{ padding: '24px', maxWidth: 1000, margin: '0 auto' }}>
      <button onClick={onBack} style={{ background: 'none', border: 'none', color: 'var(--color-navy)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, fontFamily: 'var(--font-sans)', fontWeight: 600, padding: 0, marginBottom: 20, minHeight: 'unset', minWidth: 'unset' }}>
        <ArrowLeft size={16} /> {t('back')}
      </button>

      <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 24, fontWeight: 700, color: 'var(--color-navy)', marginBottom: 24 }}>
        Admin {t('dashboard')}
      </h2>

      {analytics && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 32 }}>
          <StatCard icon={Users} label="Total Users" value={analytics.totalUsers} color="#1a2b3c" />
          <StatCard icon={Vote} label="Voters" value={analytics.totalVoters} color="#b8943f" />
          <StatCard icon={TrendingUp} label="Completed Workflows" value={analytics.completedWorkflows} color="#2ecc71" />
          <StatCard icon={FileCheck} label="Pending Documents" value={analytics.pendingDocs} color="#e67e22" />
        </div>
      )}

      <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: 18, fontWeight: 700, color: 'var(--color-navy)', marginBottom: 16 }}>Elections</h3>
      <div className="card" style={{ overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'var(--font-sans)', fontSize: 14 }}>
          <thead>
            <tr style={{ background: 'var(--color-parchment)', borderBottom: '1px solid #ddd6c8' }}>
              <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: 'var(--color-navy)' }}>Name</th>
              <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: 'var(--color-navy)' }}>Type</th>
              <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: 'var(--color-navy)' }}>Election Day</th>
              <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: 'var(--color-navy)' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {elections.map(el => (
              <tr key={el._id} style={{ borderBottom: '1px solid #f0ebe0' }}>
                <td style={{ padding: '12px 16px' }}>{el.name}</td>
                <td style={{ padding: '12px 16px', textTransform: 'capitalize' }}>{el.type}</td>
                <td style={{ padding: '12px 16px' }}>{new Date(el.electionDay).toLocaleDateString()}</td>
                <td style={{ padding: '12px 16px' }}>
                  <span style={{ padding: '3px 10px', borderRadius: 12, fontSize: 12, fontWeight: 600, ...(el.status === 'active' ? { background: '#e8f5e9', color: '#2e7d32' } : el.status === 'upcoming' ? { background: '#fff3e0', color: '#ef6c00' } : { background: '#f3f3f3', color: '#888' }) }}>
                    {el.status}
                  </span>
                </td>
              </tr>
            ))}
            {elections.length === 0 && (
              <tr><td colSpan={4} style={{ padding: '20px 16px', textAlign: 'center', color: 'var(--color-subtle)' }}>No elections found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminDashboard;
