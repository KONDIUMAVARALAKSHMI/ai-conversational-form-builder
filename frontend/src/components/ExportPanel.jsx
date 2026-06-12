import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

function generateReactCode(schema) {
  if (!schema) return '';

  const properties = schema.properties || {};
  const required = schema.required || [];

  let fieldsJsx = [];

  for (const [key, def] of Object.entries(properties)) {
    const isRequired = required.includes(key);
    const showWhen = def['x-show-when'];
    
    let conditionalWrapperOpen = '';
    let conditionalWrapperClose = '';
    if (showWhen) {
      conditionalWrapperOpen = `values['${showWhen.field}'] === ${JSON.stringify(showWhen.equals)} && (`;
      conditionalWrapperClose = `)`;
    }

    let inputJsx = '';
    if (def.type === 'boolean') {
      inputJsx = `
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={!!values['${key}']}
            onChange={e => handleChange('${key}', e.target.checked)}
            style={{ width: 16, height: 16 }}
          />
          <span>${def.title || key}</span>
        </label>`;
    } else if (def.enum) {
      if (def['x-widget'] === 'radio') {
        inputJsx = `
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 500, marginBottom: 5 }}>${def.title || key}</label>
          {${JSON.stringify(def.enum)}.map(opt => (
            <label key={opt} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, marginBottom: 4 }}>
              <input
                type="radio"
                name="${key}"
                value={opt}
                checked={values['${key}'] === opt}
                onChange={() => handleChange('${key}', opt)}
              />
              {opt}
            </label>
          ))}
        </div>`;
      } else {
        inputJsx = `
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 500, marginBottom: 5 }}>${def.title || key}</label>
          <select
            value={values['${key}'] || ''}
            onChange={e => handleChange('${key}', e.target.value)}
            style={{ width: '100%', padding: '8px 10px', borderRadius: 4, border: '1px solid #ccc' }}
            required={${isRequired}}
          >
            <option value="">Select an option...</option>
            {${JSON.stringify(def.enum)}.map(opt => <option key={opt} value={opt}>{opt}</option>)}
          </select>
        </div>`;
      }
    } else if (def['x-widget'] === 'textarea' || (def.type === 'string' && def.maxLength > 200)) {
      inputJsx = `
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 500, marginBottom: 5 }}>${def.title || key}</label>
          <textarea
            value={values['${key}'] || ''}
            onChange={e => handleChange('${key}', e.target.value)}
            placeholder="${def.description || ''}"
            rows={4}
            style={{ width: '100%', padding: '8px 10px', borderRadius: 4, border: '1px solid #ccc', resize: 'vertical' }}
            required={${isRequired}}
          />
        </div>`;
    } else if (def.type === 'number' || def.type === 'integer') {
      inputJsx = `
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 500, marginBottom: 5 }}>${def.title || key}</label>
          <input
            type="number"
            value={values['${key}'] === undefined ? '' : values['${key}']}
            onChange={e => handleChange('${key}', e.target.valueAsNumber || e.target.value)}
            placeholder="${def.description || ''}"
            min={${def.minimum}}
            max={${def.maximum}}
            style={{ width: '100%', padding: '8px 10px', borderRadius: 4, border: '1px solid #ccc' }}
            required={${isRequired}}
          />
        </div>`;
    } else {
      // String with formats
      const inputType = def.format === 'email' ? 'email'
        : def.format === 'date' ? 'date'
        : def.format === 'tel' ? 'tel'
        : def.format === 'url' ? 'url'
        : 'text';

      inputJsx = `
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 500, marginBottom: 5 }}>${def.title || key}</label>
          <input
            type="${inputType}"
            value={values['${key}'] || ''}
            onChange={e => handleChange('${key}', e.target.value)}
            placeholder="${def.description || ''}"
            style={{ width: '100%', padding: '8px 10px', borderRadius: 4, border: '1px solid #ccc' }}
            required={${isRequired}}
          />
        </div>`;
    }

    const fieldBlock = `
      {/* Field: ${key} */}
      \${${conditionalWrapperOpen.trim()}}
      <div style={{ marginBottom: 16 }}>
        ${inputJsx.trim()}
      </div>
      \${${conditionalWrapperClose.trim()}}`;
      
    fieldsJsx.push(fieldBlock.trim());
  }

  return `import React, { useState } from 'react';

export default function GeneratedForm() {
  const [values, setValues] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (key, value) => {
    setValues(prev => ({ ...prev, [key]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log('Form values submitted:', values);
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div style={{ padding: 20, textAlign: 'center', fontFamily: 'sans-serif' }}>
        <h3 style={{ color: '#4ade80' }}>✓ Submission Successful!</h3>
        <p>Your response has been logged to the console.</p>
        <button onClick={() => setSubmitted(false)} style={{ padding: '8px 16px', background: '#3b82f6', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer' }}>
          Fill Again
        </button>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 500, margin: '20px auto', padding: 20, border: '1px solid #ddd', borderRadius: 8, fontFamily: 'sans-serif', background: '#fff' }}>
      <form onSubmit={handleSubmit} noValidate>
        <h2 style={{ borderBottom: '1px solid #eee', paddingBottom: 10, marginBottom: 20 }}>\${schema.title || 'Form'}</h2>
        \${schema.description ? \`<p style={{ fontSize: 13, color: '#555', marginBottom: 20 }}>\${schema.description}</p>\` : ''}
        
        ${fieldsJsx.join('\n').trim()}

        <button
          type="submit"
          style={{
            background: '#3b82f6',
            color: '#fff',
            border: 'none',
            borderRadius: 4,
            padding: '10px 20px',
            fontSize: 14,
            fontWeight: 500,
            cursor: 'pointer',
            marginTop: 10,
            width: '100%'
          }}
        >
          Submit
        </button>
      </form>
    </div>
  );
}`;
}

export default function ExportPanel() {
  const { currentSchema } = useApp();
  const [copied, setCopied] = useState(null);

  if (!currentSchema) return null;

  const copyToClipboard = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      // Fallback
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(key);
      setTimeout(() => setCopied(null), 2000);
    }
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(currentSchema, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentSchema.title?.replace(/\s+/g, '-').toLowerCase() || 'form-schema'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const reactCode = generateReactCode(currentSchema);

  const curlCommand = `curl -X POST http://localhost:8080/api/form/generate \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify({ prompt: currentSchema.title || 'Generate this form' })}'`;

  const btnStyle = (key) => ({
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    background: copied === key ? 'var(--success-bg)' : 'var(--bg-input)',
    border: `1px solid ${copied === key ? 'rgba(74,222,128,0.3)' : 'var(--border)'}`,
    color: copied === key ? 'var(--success)' : 'var(--text-secondary)',
    borderRadius: 'var(--radius-sm)',
    padding: '6px 12px',
    fontSize: '12px',
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'all 0.15s',
    flex: 1,
    justifyContent: 'center',
  });

  return (
    <div
      data-testid="export-panel"
      style={{
        borderTop: '1px solid var(--border)',
        padding: '12px 16px',
        background: 'var(--bg-secondary)',
        flexShrink: 0,
      }}
    >
      <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 500 }}>
        EXPORT
      </p>
      <div style={{ display: 'flex', gap: '6px' }}>
        <button
          data-testid="export-json-button"
          onClick={exportJson}
          style={btnStyle('json')}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/>
          </svg>
          JSON Schema
        </button>

        <button
          data-testid="copy-code-button"
          onClick={() => copyToClipboard(reactCode, 'code')}
          style={btnStyle('code')}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="9" y="9" width="13" height="13" rx="2"/>
            <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
          </svg>
          {copied === 'code' ? 'Copied!' : 'React Code'}
        </button>

        <button
          data-testid="copy-curl-button"
          onClick={() => copyToClipboard(curlCommand, 'curl')}
          style={btnStyle('curl')}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>
          </svg>
          {copied === 'curl' ? 'Copied!' : 'cURL'}
        </button>
      </div>
    </div>
  );
}
