import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';

function renderMarkdown(text) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/\n/g, '<br/>');
}

function MessageBubble({ msg }) {
  const isUser = msg.role === 'user';

  if (isUser) {
    return (
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '12px' }}>
        <div style={{
          background: 'var(--accent)',
          color: '#fff',
          borderRadius: '14px 14px 4px 14px',
          padding: '10px 14px',
          maxWidth: '75%',
          fontSize: '13px',
          lineHeight: '1.5',
        }}>
          {msg.content}
        </div>
      </div>
    );
  }

  if (msg.type === 'error') {
    return (
      <div style={{ marginBottom: '12px' }}>
        <div style={{
          background: 'var(--error-bg)',
          border: '1px solid var(--error)',
          borderRadius: '4px 14px 14px 14px',
          padding: '10px 14px',
          maxWidth: '85%',
          fontSize: '13px',
          color: 'var(--error)',
        }}>
          {msg.content}
        </div>
      </div>
    );
  }

  if (msg.type === 'clarification') {
    return (
      <div style={{ marginBottom: '12px', maxWidth: '85%' }}>
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: '4px 14px 14px 14px',
          padding: '12px 14px',
          fontSize: '13px',
        }}>
          <p style={{ marginBottom: '10px', color: 'var(--text-secondary)' }}>{msg.content}</p>
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {msg.questions.map((q, i) => (
              <li key={i} style={{
                display: 'flex',
                gap: '8px',
                alignItems: 'flex-start',
                color: 'var(--text-primary)',
              }}>
                <span style={{ color: 'var(--accent)', fontWeight: 600, flexShrink: 0 }}>{i + 1}.</span>
                <span>{q}</span>
              </li>
            ))}
          </ul>
          <p style={{ marginTop: '10px', color: 'var(--text-muted)', fontSize: '12px' }}>
            Answer these questions in your next message to generate the form.
          </p>
        </div>
      </div>
    );
  }

  if (msg.type === 'schema') {
    return (
      <div style={{ marginBottom: '12px', maxWidth: '85%' }}>
        <div style={{
          background: 'var(--success-bg)',
          border: '1px solid rgba(74,222,128,0.3)',
          borderRadius: '4px 14px 14px 14px',
          padding: '10px 14px',
          fontSize: '13px',
        }}>
          <span dangerouslySetInnerHTML={{ __html: renderMarkdown(msg.content) }} />
        </div>
      </div>
    );
  }

  return (
    <div style={{ marginBottom: '12px', maxWidth: '85%' }}>
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: '4px 14px 14px 14px',
        padding: '10px 14px',
        fontSize: '13px',
        lineHeight: '1.6',
      }}>
        <span dangerouslySetInnerHTML={{ __html: renderMarkdown(msg.content) }} />
      </div>
    </div>
  );
}

export default function ChatPane() {
  const { messages, isLoading, sendMessage, resetConversation, conversationId } = useApp();
  const [input, setInput] = useState('');
  const bottomRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = () => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    setInput('');
    sendMessage(trimmed);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const suggestions = [
    'Contact form with name, email, message',
    'Job application with experience and skills',
    'Newsletter signup with conditional frequency',
    'Patient intake form for a clinic',
  ];

  return (
    <div data-testid="chat-pane" style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      background: 'var(--bg-secondary)',
      borderRight: '1px solid var(--border)',
    }}>
      {/* Header */}
      <div style={{
        padding: '16px 20px',
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexShrink: 0,
      }}>
        <div>
          <h2 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
            AI Assistant
          </h2>
          {conversationId && (
            <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
              Session: {conversationId.slice(0, 8)}...
            </p>
          )}
        </div>
        <button
          onClick={resetConversation}
          style={{
            background: 'var(--bg-input)',
            border: '1px solid var(--border)',
            color: 'var(--text-secondary)',
            padding: '5px 10px',
            borderRadius: 'var(--radius-sm)',
            fontSize: '12px',
          }}
        >
          New Chat
        </button>
      </div>

      {/* Messages */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '16px',
      }}>
        {messages.map((msg) => <MessageBubble key={msg.id} msg={msg} />)}

        {isLoading && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)', fontSize: '12px', marginBottom: '12px' }}>
            <LoadingDots />
            <span>Generating form schema...</span>
          </div>
        )}

        {/* Quick suggestions if no conversation yet */}
        {messages.length === 1 && !isLoading && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '8px' }}>
            {suggestions.map((s, i) => (
              <button
                key={i}
                onClick={() => sendMessage(s)}
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '8px 12px',
                  color: 'var(--text-secondary)',
                  fontSize: '12px',
                  textAlign: 'left',
                  transition: 'all 0.15s',
                }}
                onMouseEnter={e => {
                  e.target.style.borderColor = 'var(--accent)';
                  e.target.style.color = 'var(--text-primary)';
                }}
                onMouseLeave={e => {
                  e.target.style.borderColor = 'var(--border)';
                  e.target.style.color = 'var(--text-secondary)';
                }}
              >
                {s}
              </button>
            ))}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input area */}
      <div style={{
        padding: '12px 16px',
        borderTop: '1px solid var(--border)',
        flexShrink: 0,
      }}>
        <div style={{
          display: 'flex',
          gap: '8px',
          alignItems: 'flex-end',
          background: 'var(--bg-input)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-md)',
          padding: '8px 12px',
        }}>
          <textarea
            ref={textareaRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe your form..."
            disabled={isLoading}
            rows={1}
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: 'var(--text-primary)',
              resize: 'none',
              lineHeight: '1.5',
              fontSize: '13px',
              maxHeight: '100px',
              overflow: 'auto',
            }}
          />
          <button
            onClick={handleSubmit}
            disabled={!input.trim() || isLoading}
            style={{
              background: 'var(--accent)',
              color: '#fff',
              borderRadius: 'var(--radius-sm)',
              width: '32px',
              height: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              transition: 'background 0.15s',
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
            </svg>
          </button>
        </div>
        <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px', textAlign: 'center' }}>
          Shift+Enter for new line · Enter to send
        </p>
      </div>
    </div>
  );
}

function LoadingDots() {
  return (
    <div style={{ display: 'flex', gap: '3px', alignItems: 'center' }}>
      {[0, 1, 2].map(i => (
        <div
          key={i}
          style={{
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            background: 'var(--accent)',
            animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
          }}
        />
      ))}
      <style>{`
        @keyframes bounce {
          0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
          40% { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
