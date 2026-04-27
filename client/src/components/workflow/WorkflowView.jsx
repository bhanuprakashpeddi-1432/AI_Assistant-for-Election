import React, { useState, useEffect } from 'react';
import { Check, ChevronRight, Play, ArrowLeft, Upload, FileText } from 'lucide-react';
import api from '../../services/api.js';
import { useI18n } from '../../contexts/I18nContext.jsx';

const WorkflowView = ({ onBack }) => {
  const [workflows, setWorkflows] = useState([]);
  const [selected, setSelected] = useState(null);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const { t } = useI18n();

  useEffect(() => {
    api.getWorkflows().then(d => { setWorkflows(d.workflows); setLoading(false); }).catch(e => { setError(e.message); setLoading(false); });
  }, []);

  const selectWorkflow = async (wf) => {
    try {
      const data = await api.getWorkflow(wf._id);
      setSelected(data.workflow);
      setProgress(data.progress);
    } catch (e) { setError(e.message); }
  };

  const handleStart = async () => {
    setActionLoading(true);
    try {
      await api.startWorkflow(selected._id);
      const data = await api.getWorkflow(selected._id);
      setSelected(data.workflow);
      setProgress(data.progress);
    } catch (e) { setError(e.message); }
    setActionLoading(false);
  };

  const handleAdvance = async () => {
    setActionLoading(true);
    try {
      await api.advanceWorkflow(selected._id, {});
      const data = await api.getWorkflow(selected._id);
      setSelected(data.workflow);
      setProgress(data.progress);
    } catch (e) { setError(e.message); }
    setActionLoading(false);
  };

  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: 'var(--color-subtle)' }}>{t('loading')}</div>;

  // Detail view
  if (selected) {
    const steps = selected.steps || [];
    const completedIds = new Set((progress?.completedSteps || []).map(s => s.stepId));
    const currentStepId = progress?.currentStepId?._id || progress?.currentStepId;

    return (
      <div style={{ padding: '24px', maxWidth: 820, margin: '0 auto' }}>
        <button onClick={() => { setSelected(null); setProgress(null); }} style={{ background: 'none', border: 'none', color: 'var(--color-navy)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, fontFamily: 'var(--font-sans)', fontWeight: 600, padding: 0, marginBottom: 20, minHeight: 'unset', minWidth: 'unset' }}>
          <ArrowLeft size={16} /> {t('back')}
        </button>

        <div className="card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '20px 24px', borderBottom: '1px solid #ddd6c8', background: 'var(--color-parchment)' }}>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 20, fontWeight: 700, color: 'var(--color-navy)', margin: 0 }}>
              {selected.icon} {selected.name}
            </h2>
            <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--color-muted-fg)', margin: '4px 0 0' }}>{selected.description}</p>
            {progress && (
              <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ flex: 1, height: 6, background: '#e8e2d6', borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ width: `${progress.percentComplete || 0}%`, height: '100%', background: 'linear-gradient(90deg, var(--color-navy), var(--color-gold))', borderRadius: 3, transition: 'width 0.5s ease' }} />
                </div>
                <span style={{ fontSize: 12, fontFamily: 'var(--font-sans)', fontWeight: 600, color: 'var(--color-gold)' }}>{progress.percentComplete || 0}%</span>
              </div>
            )}
          </div>

          <div style={{ padding: '20px 24px' }}>
            {steps.map((step, idx) => {
              const isDone = completedIds.has(step._id);
              const isCurrent = step._id === currentStepId;
              return (
                <div key={step._id} style={{ display: 'flex', gap: 16, padding: '16px 0', borderBottom: idx < steps.length - 1 ? '1px solid #f0ebe0' : 'none' }}>
                  <div style={{ width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 14, fontWeight: 700, fontFamily: 'var(--font-sans)', border: '2px solid', ...(isDone ? { background: 'var(--color-navy)', borderColor: 'var(--color-navy)', color: '#fff' } : isCurrent ? { background: 'var(--color-gold)', borderColor: 'var(--color-gold)', color: '#fff', boxShadow: '0 0 0 4px rgba(184,148,63,0.25)' } : { background: '#fff', borderColor: '#c8bfaf', color: 'var(--color-subtle)' }) }}>
                    {isDone ? <Check size={18} /> : idx + 1}
                  </div>
                  <div style={{ flex: 1 }}>
                    <h3 style={{ fontFamily: 'var(--font-sans)', fontSize: 15, fontWeight: 600, color: isDone ? 'var(--color-navy)' : isCurrent ? 'var(--color-foreground)' : 'var(--color-subtle)', margin: 0 }}>{step.title}</h3>
                    <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--color-muted-fg)', margin: '4px 0 0', lineHeight: 1.5 }}>{step.description}</p>
                    {isCurrent && step.instructions && (
                      <div style={{ marginTop: 12, padding: '12px 16px', background: 'var(--color-parchment)', borderRadius: 4, borderLeft: '3px solid var(--color-gold)', fontSize: 13, lineHeight: 1.6, fontFamily: 'var(--font-sans)', color: 'var(--color-foreground)', whiteSpace: 'pre-line' }}>
                        {step.instructions}
                      </div>
                    )}
                    {isCurrent && step.requiresDocument && (
                      <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--color-gold)', fontWeight: 600 }}>
                        <Upload size={14} /> Document upload required
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ padding: '16px 24px', borderTop: '1px solid #ddd6c8', background: 'var(--color-parchment)', display: 'flex', justifyContent: 'flex-end' }}>
            {!progress || progress.status === 'not_started' ? (
              <button onClick={handleStart} disabled={actionLoading} className="btn-send" style={{ padding: '12px 24px', display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                <Play size={16} /> {t('startWorkflow')}
              </button>
            ) : progress.status === 'in_progress' ? (
              <button onClick={handleAdvance} disabled={actionLoading} className="btn-send" style={{ padding: '12px 24px', display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                <ChevronRight size={16} /> Complete Step & Continue
              </button>
            ) : (
              <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-navy)', fontFamily: 'var(--font-sans)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Check size={16} /> {t('completed')}
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  // List view
  return (
    <div style={{ padding: '24px', maxWidth: 820, margin: '0 auto' }}>
      <button onClick={onBack} style={{ background: 'none', border: 'none', color: 'var(--color-navy)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, fontFamily: 'var(--font-sans)', fontWeight: 600, padding: 0, marginBottom: 20, minHeight: 'unset', minWidth: 'unset' }}>
        <ArrowLeft size={16} /> {t('back')}
      </button>

      <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 24, fontWeight: 700, color: 'var(--color-navy)', marginBottom: 20 }}>{t('workflows')}</h2>

      {error && <div className="toast toast-error" style={{ marginBottom: 16 }}>{error}</div>}

      <div style={{ display: 'grid', gap: 16 }}>
        {workflows.map(wf => (
          <button key={wf._id} onClick={() => selectWorkflow(wf)} className="card" style={{ display: 'flex', alignItems: 'center', padding: '20px 24px', cursor: 'pointer', border: '1px solid #ddd6c8', textAlign: 'left', background: 'var(--color-surface)', transition: 'box-shadow 0.2s, border-color 0.2s', width: '100%' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--color-gold)'; e.currentTarget.style.boxShadow = 'var(--shadow-glow)'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = '#ddd6c8'; e.currentTarget.style.boxShadow = 'var(--shadow-card)'; }}
          >
            <span style={{ fontSize: 28, marginRight: 16 }}>{wf.icon}</span>
            <div style={{ flex: 1 }}>
              <h3 style={{ fontFamily: 'var(--font-sans)', fontSize: 16, fontWeight: 600, color: 'var(--color-navy)', margin: 0 }}>{wf.name}</h3>
              <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--color-muted-fg)', margin: '4px 0 0' }}>{wf.description}</p>
              {wf.estimatedMinutes && <p style={{ fontSize: 11, color: 'var(--color-subtle)', margin: '4px 0 0' }}>~{wf.estimatedMinutes} min</p>}
            </div>
            <ChevronRight size={20} style={{ color: 'var(--color-gold)', flexShrink: 0 }} />
          </button>
        ))}
        {workflows.length === 0 && <p style={{ textAlign: 'center', color: 'var(--color-subtle)', fontSize: 14 }}>No workflows available.</p>}
      </div>
    </div>
  );
};

export default WorkflowView;
