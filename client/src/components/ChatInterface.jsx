/**
 * @fileoverview AI-powered Chat Interface component.
 *
 * Provides a conversational UI with voice input/output, toast notifications,
 * message history, and typing indicators. Tracks all chat interactions via
 * Firebase Analytics for usage insights.
 *
 * @module components/ChatInterface
 */
import React, { useState, useEffect, useRef } from 'react';
import { Send, Mic, Volume2, AlertCircle, Info, X, Bot, UserCircle } from 'lucide-react';
import api from '../services/api.js';
import { useI18n } from '../contexts/I18nContext.jsx';
import { trackEvent } from '../firebase.js';

/* ─── Toast Notification ─────────────────────────────────────────────── */
const Toast = ({ message, type = 'error', onDismiss }) => {
  const icons = { error: AlertCircle, info: Info, success: Info };
  const Icon  = icons[type] ?? AlertCircle;

  useEffect(() => {
    const t = setTimeout(onDismiss, 5000);
    return () => clearTimeout(t);
  }, [onDismiss]);

  return (
    <div className={`toast toast-${type}`} role="alert" aria-live="assertive">
      <Icon size={16} style={{ flexShrink: 0 }} aria-hidden="true" />
      <span style={{ flex: 1 }}>{message}</span>
      <button
        onClick={onDismiss}
        aria-label="Dismiss notification"
        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, minHeight: 'unset', minWidth: 'unset', color: 'inherit', opacity: 0.6, lineHeight: 1 }}
      >
        <X size={12} />
      </button>
    </div>
  );
};

/* ─── Bot Avatar ─────────────────────────────────────────────────────── */
const BotAvatar = () => (
  <div
    aria-hidden="true"
    style={{
      width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
      background: 'linear-gradient(135deg, var(--color-navy), var(--color-navy-light))',
      color: 'var(--color-gold-light)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      border: '1.5px solid var(--color-gold)',
      boxShadow: '0 2px 8px rgba(26,43,60,0.2)',
    }}
  >
    <Bot size={18} />
  </div>
);

/* ─── Message Bubble ─────────────────────────────────────────────────── */
const MessageBubble = ({ msg, isSpeakingId, isLatest }) => {
  const isBot      = msg.sender === 'bot';
  const isError    = msg.isError;
  const isSpeaking = isSpeakingId === msg.id;

  if (isError) {
    return (
      <div className="flex justify-start px-2" style={{ animation: 'fadeSlideUp 0.3s ease' }}>
        <div className="toast toast-error" style={{ maxWidth: '80%', fontSize: 13 }}>
          <AlertCircle size={14} aria-hidden="true" />
          <span>{msg.text}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex gap-3 ${isBot ? 'justify-start' : 'justify-end'}`}
      style={{ padding: '0 4px', animation: isLatest ? 'fadeSlideUp 0.35s ease' : 'none' }}
    >
      {isBot && <BotAvatar />}

      <div
        style={{
          maxWidth: '75%',
          padding: '12px 16px',
          fontSize: 14,
          lineHeight: 1.7,
          position: 'relative',
          borderRadius: isBot ? '2px 12px 12px 12px' : '12px 2px 12px 12px',
          background: isBot
            ? 'linear-gradient(135deg, var(--color-parchment), #faf7f0)'
            : 'linear-gradient(135deg, var(--color-navy), var(--color-navy-light))',
          color: isBot ? 'var(--color-foreground)' : '#fff',
          border: isBot ? '1px solid #ddd6c8' : 'none',
          borderLeft: isBot ? '3px solid var(--color-gold)' : 'none',
          boxShadow: isBot
            ? '0 1px 6px rgba(0,0,0,0.05)'
            : '0 2px 10px rgba(26,43,60,0.2)',
          fontFamily: 'var(--font-sans)',
          transition: 'opacity 0.2s',
          opacity: isSpeaking ? 0.8 : 1,
        }}
      >
        {isBot && (
          <p style={{
            fontFamily: 'var(--font-serif)', fontSize: 9, fontWeight: 700,
            letterSpacing: '0.12em', textTransform: 'uppercase',
            color: 'var(--color-gold)', marginBottom: 4, marginTop: 0,
          }}>
            Official Response
          </p>
        )}
        <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{msg.text}</p>

        {isSpeaking && (
          <span style={{ position: 'absolute', bottom: 8, right: 10, color: isBot ? 'var(--color-gold)' : 'var(--color-gold-light)' }}>
            <Volume2 size={12} />
          </span>
        )}
      </div>

      {!isBot && (
        <div
          aria-hidden="true"
          style={{
            width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
            background: 'var(--color-muted)', color: 'var(--color-navy)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '1.5px solid #ddd6c8',
          }}
        >
          <UserCircle size={18} />
        </div>
      )}
    </div>
  );
};

/* ─── Typing Indicator ───────────────────────────────────────────────── */
const TypingIndicator = () => (
  <div className="flex gap-3 justify-start" style={{ padding: '0 4px', animation: 'fadeSlideUp 0.3s ease' }}>
    <BotAvatar />
    <div style={{
      padding: '12px 20px', display: 'flex', gap: 6, alignItems: 'center',
      background: 'var(--color-parchment)', border: '1px solid #ddd6c8',
      borderLeft: '3px solid var(--color-gold)', borderRadius: '2px 12px 12px 12px',
    }}>
      {[0, 1, 2].map(i => (
        <span
          key={i}
          style={{
            width: 6, height: 6, borderRadius: '50%',
            background: 'var(--color-gold)',
            animation: 'bounce 1.2s ease infinite',
            animationDelay: `${i * 0.15}s`,
            display: 'block',
          }}
        />
      ))}
    </div>
  </div>
);

/* ─── Chat Interface ─────────────────────────────────────────────────── */
const ChatInterface = () => {
  const { t } = useI18n();
  const [messages, setMessages] = useState([
    { id: 1, text: '', sender: 'bot' },
  ]);
  const [input, setInput]             = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeakingId, setIsSpeakingId] = useState(null);
  const [isTyping, setIsTyping]       = useState(false);
  const [toast, setToast]             = useState(null);
  const sessionIdRef  = useRef(null);
  const recognitionRef = useRef(null);
  const messagesEndRef = useRef(null);

  // Set greeting
  useEffect(() => {
    setMessages([{ id: 1, text: t('greeting'), sender: 'bot' }]);
  }, [t]);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Speech recognition
  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    const recognition = new SR();
    recognition.continuous     = false;
    recognition.interimResults = false;
    recognition.onstart  = () => setIsListening(true);
    recognition.onend    = () => setIsListening(false);
    recognition.onerror  = (e) => {
      setIsListening(false);
      setToast({ message: `Microphone error: ${e.error}`, type: 'error' });
    };
    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      setInput(transcript);
      sendMessage(transcript);
    };
    recognitionRef.current = recognition;
  }, []);

  /** Toggle the browser speech recognition microphone on/off. */
  const toggleListening = () => {
    if (!recognitionRef.current) {
      setToast({ message: 'Voice input is not supported in this browser.', type: 'info' });
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      recognitionRef.current.start();
      trackEvent('voice_input_started');
    }
  };

  const speakResponse = (text, msgId) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance     = new SpeechSynthesisUtterance(text);
    utterance.onstart   = () => setIsSpeakingId(msgId);
    utterance.onend     = () => setIsSpeakingId(null);
    utterance.onerror   = () => setIsSpeakingId(null);
    window.speechSynthesis.speak(utterance);
  };

  /**
   * Send a message to the AI chat backend and display the response.
   * @param {string} text - The user's message text.
   */
  const sendMessage = async (text) => {
    if (!text.trim()) return;
    const trimmed = text.trim();
    setMessages(prev => [...prev, { id: Date.now(), text: trimmed, sender: 'user' }]);
    setInput('');
    setIsTyping(true);

    // Track the chat message event in Firebase Analytics
    trackEvent('chat_message_sent', { length: trimmed.length });

    try {
      const data = await api.sendChat(trimmed, sessionIdRef.current);
      if (data.sessionId) {
        if (!sessionIdRef.current) {
          trackEvent('chat_session_started', { sessionId: data.sessionId });
        }
        sessionIdRef.current = data.sessionId;
      }
      const botText = data.response || 'I could not retrieve a response at this time.';
      const botId   = Date.now() + 1;
      setMessages(prev => [...prev, { id: botId, text: botText, sender: 'bot' }]);

      // Track successful AI response
      trackEvent('chat_response_received', {
        intent: data.intent || 'unknown',
        confidence: data.confidence || 0,
      });

      speakResponse(botText, botId);
    } catch {
      trackEvent('chat_error');
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        text: 'Unable to connect to the election server. Please verify your connection and try again.',
        sender: 'bot', isError: true,
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSend = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <section style={{ padding: '0 20px 40px', background: 'var(--color-background)' }}>
      <div className="mx-auto" style={{ maxWidth: 780 }}>
        {/* Section title */}
        <div style={{ textAlign: 'center', padding: '28px 0 20px' }}>
          <h2 style={{
            fontFamily: 'var(--font-serif)', fontSize: 22, fontWeight: 700,
            color: 'var(--color-navy)', margin: '0 0 4px',
          }}>
            {t('chatTitle')}
          </h2>
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--color-subtle)', letterSpacing: '0.04em' }}>
            {t('chatSubtitle')}
          </p>
        </div>

        {/* Toast */}
        {toast && (
          <div style={{ marginBottom: 12 }}>
            <Toast message={toast.message} type={toast.type} onDismiss={() => setToast(null)} />
          </div>
        )}

        {/* Chat card */}
        <div
          style={{
            background: '#fff', borderRadius: 12,
            border: '1px solid #ddd6c8',
            boxShadow: '0 4px 24px rgba(26,43,60,0.08), 0 1px 3px rgba(0,0,0,0.04)',
            overflow: 'hidden',
          }}
        >
          {/* Header bar */}
          <div style={{
            padding: '12px 20px',
            background: 'linear-gradient(135deg, var(--color-parchment), #f7f3eb)',
            borderBottom: '1px solid #ddd6c8',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}>
            <div className="flex items-center gap-3">
              <BotAvatar />
              <div>
                <p style={{ fontFamily: 'var(--font-serif)', fontSize: 14, fontWeight: 700, color: 'var(--color-navy)', margin: 0 }}>
                  AI Election Assistant
                </p>
                <p style={{ fontSize: 10, color: 'var(--color-subtle)', margin: 0 }}>
                  Powered by AI · Answers are informational
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span style={{
                width: 7, height: 7, borderRadius: '50%',
                background: '#2ecc71', display: 'inline-block',
                boxShadow: '0 0 6px rgba(46,204,113,0.5)',
                animation: 'pulse 2s ease infinite',
              }} />
              <span style={{ fontSize: 11, color: 'var(--color-muted-fg)', fontFamily: 'var(--font-sans)' }}>{t('online')}</span>
            </div>
          </div>

          {/* Messages */}
          <div
            aria-live="polite"
            aria-label="Conversation history"
            style={{
              padding: '20px 16px', display: 'flex', flexDirection: 'column', gap: 16,
              minHeight: 300, maxHeight: 420, overflowY: 'auto',
              background: 'linear-gradient(180deg, #faf9f6 0%, #f5f2ec 100%)',
            }}
          >
            {messages.map((msg, i) => (
              <MessageBubble key={msg.id} msg={msg} isSpeakingId={isSpeakingId} isLatest={i === messages.length - 1} />
            ))}
            {isTyping && <TypingIndicator />}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div style={{
            padding: '14px 16px',
            background: 'var(--color-parchment)',
            borderTop: '1px solid #ddd6c8',
          }}>
            <form onSubmit={handleSend} style={{ display: 'flex', gap: 8, alignItems: 'stretch' }}>
              {/* Mic */}
              <button
                type="button"
                onClick={toggleListening}
                aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
                style={{
                  padding: '0 14px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: isListening ? '#fff0f0' : '#fff',
                  border: `1.5px solid ${isListening ? '#e74c3c' : '#c8bfaf'}`,
                  borderRadius: 8, cursor: 'pointer', transition: 'all 0.2s',
                  color: isListening ? '#e74c3c' : 'var(--color-muted-fg)',
                  animation: isListening ? 'pulse 1s infinite' : 'none',
                }}
              >
                <Mic size={18} />
              </button>

              {/* Input */}
              <input
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder={t('chatPlaceholder')}
                aria-label="Message input"
                style={{
                  flex: 1, fontFamily: 'var(--font-sans)', fontSize: 14,
                  padding: '0 14px', border: '1.5px solid #c8bfaf', borderRadius: 8,
                  background: '#fff', color: 'var(--color-foreground)',
                  outline: 'none', transition: 'border-color 0.2s, box-shadow 0.2s',
                }}
                onFocus={e => { e.target.style.borderColor = 'var(--color-navy)'; e.target.style.boxShadow = '0 0 0 3px rgba(26,43,60,0.08)'; }}
                onBlur={e => { e.target.style.borderColor = '#c8bfaf'; e.target.style.boxShadow = 'none'; }}
              />

              {/* Send */}
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label="Send message"
                style={{
                  padding: '0 18px', display: 'flex', alignItems: 'center', gap: 6,
                  background: input.trim() ? 'var(--color-navy)' : 'transparent',
                  color: input.trim() ? '#fff' : 'var(--color-navy)',
                  border: '2px solid var(--color-navy)',
                  borderRadius: 8, cursor: input.trim() ? 'pointer' : 'not-allowed',
                  fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600,
                  letterSpacing: '0.03em',
                  transition: 'all 0.25s ease',
                  opacity: input.trim() ? 1 : 0.4,
                }}
              >
                <Send size={16} />
                <span className="hidden sm:inline">{t('send')}</span>
              </button>
            </form>

            <p style={{
              fontFamily: 'var(--font-sans)', fontSize: 10, color: 'var(--color-subtle)',
              marginTop: 8, textAlign: 'center', letterSpacing: '0.03em',
            }}>
              {t('disclaimer')}
            </p>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes bounce {
          0%,80%,100% { transform: translateY(0); }
          40% { transform: translateY(-6px); }
        }
        @keyframes pulse {
          0%,100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </section>
  );
};

export default ChatInterface;
