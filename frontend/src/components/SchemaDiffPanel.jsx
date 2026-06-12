import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

export default function SchemaDiffPanel() {
  const { schemaDiff, currentSchema, previousSchema } = useApp();
  const [collapsed, setCollapsed] = useState(false);

  if (!schemaDiff || schemaDiff.length === 0 || !previousSchema) return null;

  const added = schemaDiff.filter(d => d.type === 'added');
  const removed = schemaDiff.filter(d => d.type === 'removed');
  const modified = schemaDiff.filter(d => d.type === 'modified');

  return (
    <div
      data-testid="schema-diff-panel"
      style={{
        margin: '0 0 0 0',
        borderTop: '1px solid var(--border)',
        background: 'var(--bg-secondary)',
        flexShrink: 0,
        maxHeight: collapsed ? '40px' : '200px',
        overflow: 'hidden',
        transition: 'max-height 0.2s ease',
      }}
    >
      <div
        onClick={() => setCollapsed(c => !c)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 16px',
          cursor: 'pointer',
          borderBottom: collapsed ? 'none' : '1px solid var(--border)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '12px', fontWeight: 500 }}>
          <span style={{ color: 'var(--text-secondary)' }}>Schema Changes</span>
          {added.length > 0 && (
            <span style={{ color: 'var(--add-color)', background: 'var(--success-bg)', padding: '1px 7px', borderRadius: '10px', fontSize: '11px' }}>
              +{added.length}
            </span>
          )}
          {removed.length > 0 && (
            <span style={{ color: 'var(--remove-color)', background: 'var(--error-bg)', padding: '1px 7px', borderRadius: '10px', fontSize: '11px' }}>
              -{removed.length}
            </span>
          )}
          {modified.length > 0 && (
            <span style={{ color: 'var(--modify-color)', background: 'var(--warning-bg)', padding: '1px 7px', borderRadius: '10px', fontSize: '11px' }}>
              ~{modified.length}
            </span>
          )}
        </div>
        <svg
          width="12" height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="var(--text-muted)"
          strokeWidth="2.5"
          style={{ transform: collapsed ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </div>

      {!collapsed && (
        <div style={{
          padding: '8px 16px 12px',
          overflowY: 'auto',
          maxHeight: '150px',
          fontFamily: 'var(--font-mono)',
          fontSize: '12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '3px',
        }}>
          {added.map((d, i) => (
            <div key={`add-${i}`} style={{ color: 'var(--add-color)' }}>
              + {d.key}{d.value?.title ? ` (${d.value.title})` : ''}
            </div>
          ))}
          {removed.map((d, i) => (
            <div key={`rem-${i}`} style={{ color: 'var(--remove-color)' }}>
              - {d.key}{d.value?.title ? ` (${d.value.title})` : ''}
            </div>
          ))}
          {modified.map((d, i) => (
            <div key={`mod-${i}`} style={{ color: 'var(--modify-color)' }}>
              ~ {d.key}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
