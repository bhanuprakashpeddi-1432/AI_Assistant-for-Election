import React, { useState, useEffect } from 'react';
import { Calendar, MapPin, Users, Clock, AlertTriangle, ChevronRight } from 'lucide-react';
import api from '../services/api.js';
import { useI18n } from '../contexts/I18nContext.jsx';

const ElectionDetails = () => {
  const { t } = useI18n();
  const [elections, setElections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.getElections()
      .then(data => setElections(data.elections || []))
      .catch(() => setError('Could not load election data.'))
      .finally(() => setLoading(false));
  }, []);

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-IN', {
      weekday: 'short', year: 'numeric', month: 'short', day: 'numeric',
    });
  };

  const getDaysUntil = (dateStr) => {
    if (!dateStr) return null;
    const diff = Math.ceil((new Date(dateStr) - new Date()) / (1000 * 60 * 60 * 24));
    return diff;
  };

  const statusColor = (status) => {
    switch (status) {
      case 'upcoming': return { bg: '#eef6ff', border: '#3b82f6', text: '#1e40af' };
      case 'active':   return { bg: '#f0fdf4', border: '#22c55e', text: '#166534' };
      case 'completed':return { bg: '#f5f5f5', border: '#9ca3af', text: '#4b5563' };
      default:         return { bg: '#fef2f2', border: '#ef4444', text: '#991b1b' };
    }
  };

  if (loading) {
    return (
      <section style={{ padding: '32px 20px', textAlign: 'center' }}>
        <div style={{
          width: 36, height: 36, border: '3px solid #ddd6c8',
          borderTopColor: 'var(--color-gold)', borderRadius: '50%',
          animation: 'spin 0.8s linear infinite', margin: '0 auto',
        }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </section>
    );
  }

  if (error) {
    return (
      <section style={{ padding: '24px 20px' }}>
        <div className="mx-auto" style={{ maxWidth: 780 }}>
          <div className="toast toast-error">
            <AlertTriangle size={16} />
            <span>{error}</span>
          </div>
        </div>
      </section>
    );
  }

  if (elections.length === 0) return null;

  return (
    <section style={{ padding: '0 20px 32px', background: 'var(--color-background)' }}>
      <div className="mx-auto" style={{ maxWidth: 780 }}>
        {/* Section title */}
        <div style={{ textAlign: 'center', padding: '28px 0 20px' }}>
          <h2 style={{
            fontFamily: 'var(--font-serif)', fontSize: 22, fontWeight: 700,
            color: 'var(--color-navy)', margin: '0 0 4px',
          }}>
            ━━  Upcoming Elections  ━━
          </h2>
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--color-subtle)', letterSpacing: '0.04em' }}>
            Official dates and deadlines from the Election Commission
          </p>
        </div>

        {/* Election cards */}
        <div style={{ display: 'grid', gap: 16 }}>
          {elections.map((election, idx) => {
            const sc = statusColor(election.status);
            const daysUntilElection = getDaysUntil(election.electionDay);
            const daysUntilReg      = getDaysUntil(election.registrationDeadline);

            return (
              <div
                key={election._id || idx}
                style={{
                  background: '#fff', borderRadius: 12,
                  border: '1px solid #ddd6c8',
                  boxShadow: '0 2px 12px rgba(26,43,60,0.06)',
                  overflow: 'hidden',
                  animation: `fadeSlideUp 0.4s ease ${idx * 0.1}s both`,
                }}
              >
                {/* Card header */}
                <div style={{
                  padding: '16px 20px',
                  background: 'linear-gradient(135deg, var(--color-parchment), #f7f3eb)',
                  borderBottom: '1px solid #ddd6c8',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  gap: 12,
                }}>
                  <div>
                    <h3 style={{
                      fontFamily: 'var(--font-serif)', fontSize: 18, fontWeight: 700,
                      color: 'var(--color-navy)', margin: 0,
                    }}>
                      {election.name}
                    </h3>
                    {election.metadata?.description && (
                      <p style={{ fontSize: 12, color: 'var(--color-muted-fg)', margin: '2px 0 0', fontFamily: 'var(--font-sans)' }}>
                        {election.metadata.description}
                      </p>
                    )}
                  </div>
                  <span style={{
                    padding: '4px 12px', borderRadius: 20, fontSize: 11, fontWeight: 600,
                    textTransform: 'uppercase', letterSpacing: '0.06em',
                    background: sc.bg, color: sc.text, border: `1px solid ${sc.border}`,
                    fontFamily: 'var(--font-sans)', whiteSpace: 'nowrap',
                  }}>
                    {election.status}
                  </span>
                </div>

                {/* Card body */}
                <div style={{ padding: '16px 20px' }}>
                  {/* Date grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                    {/* Registration deadline */}
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                      <div style={{
                        width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                        background: daysUntilReg !== null && daysUntilReg <= 7 ? '#fef2f2' : 'var(--color-parchment)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: daysUntilReg !== null && daysUntilReg <= 7 ? '#e74c3c' : 'var(--color-gold)',
                      }}>
                        <Clock size={16} />
                      </div>
                      <div>
                        <p style={{ fontSize: 10, color: 'var(--color-subtle)', margin: 0, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>
                          Registration Deadline
                        </p>
                        <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-foreground)', margin: '2px 0 0', fontFamily: 'var(--font-sans)' }}>
                          {formatDate(election.registrationDeadline)}
                        </p>
                        {daysUntilReg !== null && daysUntilReg > 0 && (
                          <p style={{ fontSize: 11, color: daysUntilReg <= 7 ? '#e74c3c' : 'var(--color-gold)', margin: '2px 0 0', fontWeight: 600 }}>
                            {daysUntilReg} days remaining
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Early voting */}
                    {election.earlyVotingStart && (
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                        <div style={{
                          width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                          background: 'var(--color-parchment)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          color: 'var(--color-gold)',
                        }}>
                          <Calendar size={16} />
                        </div>
                        <div>
                          <p style={{ fontSize: 10, color: 'var(--color-subtle)', margin: 0, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>
                            Early Voting Starts
                          </p>
                          <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-foreground)', margin: '2px 0 0', fontFamily: 'var(--font-sans)' }}>
                            {formatDate(election.earlyVotingStart)}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Election day */}
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                      <div style={{
                        width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                        background: 'rgba(184,148,63,0.12)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: 'var(--color-navy)',
                      }}>
                        <MapPin size={16} />
                      </div>
                      <div>
                        <p style={{ fontSize: 10, color: 'var(--color-subtle)', margin: 0, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>
                          Election Day
                        </p>
                        <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-foreground)', margin: '2px 0 0', fontFamily: 'var(--font-sans)' }}>
                          {formatDate(election.electionDay)}
                        </p>
                        {daysUntilElection !== null && daysUntilElection > 0 && (
                          <p style={{ fontSize: 11, color: 'var(--color-navy)', margin: '2px 0 0', fontWeight: 700 }}>
                            {daysUntilElection} days to go
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Extra info row */}
                  <div style={{
                    marginTop: 14, paddingTop: 12, borderTop: '1px solid #eee8dd',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    flexWrap: 'wrap', gap: 8,
                  }}>
                    <div className="flex items-center gap-3" style={{ flexWrap: 'wrap' }}>
                      {election.state && (
                        <span style={{ fontSize: 11, color: 'var(--color-muted-fg)', fontFamily: 'var(--font-sans)', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <MapPin size={12} /> {election.state}
                        </span>
                      )}
                      {election.type && (
                        <span style={{
                          fontSize: 10, padding: '2px 8px', borderRadius: 4,
                          background: 'var(--color-parchment)', color: 'var(--color-navy)',
                          fontWeight: 600, textTransform: 'capitalize', fontFamily: 'var(--font-sans)',
                        }}>
                          {election.type}
                        </span>
                      )}
                      {election.metadata?.totalVoters && (
                        <span style={{ fontSize: 11, color: 'var(--color-muted-fg)', fontFamily: 'var(--font-sans)', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Users size={12} /> {election.metadata.totalVoters.toLocaleString()} voters
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <style>{`
        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </section>
  );
};

export default ElectionDetails;
