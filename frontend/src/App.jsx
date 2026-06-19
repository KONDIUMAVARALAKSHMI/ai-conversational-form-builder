import React, { useState, useEffect } from 'react';
import { AppProvider } from './context/AppContext';
import ChatPane from './components/ChatPane';
import FormRenderer from './components/FormRenderer';
import SchemaDiffPanel from './components/SchemaDiffPanel';
import ExportPanel from './components/ExportPanel';

function Layout() {
  const [activeTab, setActiveTab] = useState('chat');
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      overflow: 'hidden',
    }}>
      {/* Top bar */}
      <div style={{
        height: '50px',
        background: 'var(--bg-card)',
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        alignItems: 'center',
        padding: '0 24px',
        gap: '12px',
        flexShrink: 0,
      }}>
        <div style={{
          width: '28px',
          height: '28px',
          borderRadius: '8px',
          background: 'linear-gradient(135deg, var(--accent), #a78bfa)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
            <rect x="3" y="3" width="18" height="18" rx="2"/>
            <path d="M7 8h10M7 12h7M7 16h5"/>
          </svg>
        </div>
        <span style={{ fontWeight: 700, fontSize: '15px', letterSpacing: '-0.02em' }}>
          FormCraft <span style={{ color: 'var(--accent)', fontWeight: 400 }}>AI</span>
        </span>
        <span style={{
          background: 'var(--accent-glow)',
          color: 'var(--accent)',
          border: '1px solid rgba(108,142,255,0.3)',
          borderRadius: '20px',
          padding: '2px 10px',
          fontSize: '11px',
          marginLeft: '4px',
        }}>
          AI-Powered Conversational Form Builder
        </span>
        <div style={{ flex: 1 }} />
        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
          
        </span>
      </div>

      {/* Mobile Tab Bar */}
      {isMobile && (
        <div style={{
          display: 'flex',
          height: '42px',
          background: 'var(--bg-card)',
          borderBottom: '1px solid var(--border)',
          flexShrink: 0,
        }}>
          <button
            onClick={() => setActiveTab('chat')}
            style={{
              flex: 1,
              border: 'none',
              background: activeTab === 'chat' ? 'var(--bg-primary)' : 'transparent',
              color: activeTab === 'chat' ? 'var(--accent)' : 'var(--text-muted)',
              fontWeight: 600,
              fontSize: '13px',
              borderBottom: activeTab === 'chat' ? '2px solid var(--accent)' : 'none',
              cursor: 'pointer',
            }}
          >
            AI Assistant
          </button>
          <button
            onClick={() => setActiveTab('form')}
            style={{
              flex: 1,
              border: 'none',
              background: activeTab === 'form' ? 'var(--bg-primary)' : 'transparent',
              color: activeTab === 'form' ? 'var(--accent)' : 'var(--text-muted)',
              fontWeight: 600,
              fontSize: '13px',
              borderBottom: activeTab === 'form' ? '2px solid var(--accent)' : 'none',
              cursor: 'pointer',
            }}
          >
            Form Preview
          </button>
        </div>
      )}

      {/* Main container */}
      <div style={{
        flex: 1,
        display: isMobile ? 'flex' : 'grid',
        flexDirection: isMobile ? 'column' : 'row',
        gridTemplateColumns: isMobile ? 'none' : '380px 1fr',
        overflow: 'hidden',
      }}>
        {/* Left: Chat */}
        {(!isMobile || activeTab === 'chat') && (
          <div style={{ flex: 1, height: '100%', overflow: 'hidden' }}>
            <ChatPane />
          </div>
        )}

        {/* Right: Form renderer + panels */}
        {(!isMobile || activeTab === 'form') && (
          <div style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
            overflow: 'hidden',
            background: 'var(--bg-primary)',
          }}>
            <div style={{ flex: 1, overflow: 'hidden' }}>
              <FormRenderer />
            </div>
            <SchemaDiffPanel />
            <ExportPanel />
          </div>
        )}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Layout />
    </AppProvider>
  );
}
