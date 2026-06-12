import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';

function ArrayField({ fieldKey, fieldDef, value = [], onChange }) {
  const { items, title } = fieldDef;
  const itemType = items?.type || 'string';

  const handleItemChange = (index, newValue) => {
    const nextVal = [...value];
    nextVal[index] = newValue;
    onChange(fieldKey, nextVal);
  };

  const addItem = () => {
    if (itemType === 'object') {
      onChange(fieldKey, [...value, {}]);
    } else {
      onChange(fieldKey, [...value, '']);
    }
  };

  const removeItem = (index) => {
    const nextVal = value.filter((_, i) => i !== index);
    onChange(fieldKey, nextVal);
  };

  // Case A: Multi-select Enum
  if (items?.enum) {
    const options = items.enum;
    const handleCheckboxToggle = (opt, checked) => {
      const nextVal = checked
        ? [...value, opt]
        : value.filter(v => v !== opt);
      onChange(fieldKey, nextVal);
    };

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
        {options.map(opt => (
          <label key={opt} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px' }}>
            <input
              type="checkbox"
              checked={value.includes(opt)}
              onChange={e => handleCheckboxToggle(opt, e.target.checked)}
              style={{ accentColor: 'var(--accent)', width: '15px', height: '15px' }}
            />
            <span style={{ color: 'var(--text-primary)' }}>{opt}</span>
          </label>
        ))}
      </div>
    );
  }

  // Case B: Array of Objects (nested schemas)
  if (itemType === 'object') {
    const properties = items.properties || {};
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '6px' }}>
        {value.map((itemVal, index) => (
          <div key={index} style={{
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-sm)',
            padding: '14px',
            background: 'var(--bg-secondary)',
            position: 'relative'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '10px',
              borderBottom: '1px solid var(--border)',
              paddingBottom: '6px'
            }}>
              <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', uppercase: 'true' }}>
                {items.title || 'Item'} #{index + 1}
              </span>
              <button
                type="button"
                onClick={() => removeItem(index)}
                style={{
                  background: 'var(--error-bg)',
                  color: 'var(--error)',
                  border: '1px solid rgba(239,68,68,0.3)',
                  borderRadius: '4px',
                  padding: '2px 8px',
                  fontSize: '11px',
                  cursor: 'pointer'
                }}
              >
                Remove
              </button>
            </div>
            {Object.entries(properties).map(([subKey, subDef]) => (
              <FormField
                key={subKey}
                fieldKey={subKey}
                fieldDef={subDef}
                value={itemVal[subKey]}
                onChange={(k, val) => {
                  const updatedItem = { ...itemVal, [k]: val };
                  handleItemChange(index, updatedItem);
                }}
                allValues={itemVal}
              />
            ))}
          </div>
        ))}
        <button
          type="button"
          onClick={addItem}
          style={{
            background: 'var(--bg-input)',
            border: '1px solid var(--border)',
            color: 'var(--text-secondary)',
            borderRadius: 'var(--radius-sm)',
            padding: '6px 12px',
            fontSize: '12px',
            fontWeight: 500,
            cursor: 'pointer',
            alignSelf: 'flex-start'
          }}
        >
          + Add {items.title || 'Item'}
        </button>
      </div>
    );
  }

  // Case C: Array of Primitives (strings/numbers)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '6px' }}>
      {value.map((itemVal, index) => (
        <div key={index} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <input
            type={items.type === 'number' || items.type === 'integer' ? 'number' : 'text'}
            value={itemVal || ''}
            onChange={e => {
              const val = items.type === 'number' || items.type === 'integer' ? e.target.valueAsNumber : e.target.value;
              handleItemChange(index, val);
            }}
            style={{
              flex: 1,
              background: 'var(--bg-input)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)',
              padding: '6px 10px',
              color: 'var(--text-primary)',
              fontSize: '13px'
            }}
          />
          <button
            type="button"
            onClick={() => removeItem(index)}
            style={{
              background: 'var(--error-bg)',
              color: 'var(--error)',
              border: '1px solid rgba(239,68,68,0.3)',
              borderRadius: '4px',
              padding: '6px 10px',
              fontSize: '12px',
              cursor: 'pointer'
            }}
          >
            Remove
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={addItem}
        style={{
          background: 'var(--bg-input)',
          border: '1px solid var(--border)',
          color: 'var(--text-secondary)',
          borderRadius: 'var(--radius-sm)',
          padding: '6px 12px',
          fontSize: '12px',
          fontWeight: 500,
          cursor: 'pointer',
          alignSelf: 'flex-start'
        }}
      >
        + Add Item
      </button>
    </div>
  );
}

function FormField({ fieldKey, fieldDef, value, onChange, allValues }) {
  const { type, title, description, enum: enumValues, format, 'x-widget': widget, 'x-show-when': showWhen } = fieldDef;

  // Conditional visibility
  if (showWhen) {
    const { field, equals } = showWhen;
    const currentVal = allValues[field];
    const shouldShow = currentVal === equals || String(currentVal) === String(equals);
    if (!shouldShow) return null;
  }

  const inputStyle = {
    width: '100%',
    background: 'var(--bg-input)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-sm)',
    padding: '8px 10px',
    color: 'var(--text-primary)',
    fontSize: '13px',
    outline: 'none',
    transition: 'border-color 0.15s',
  };

  const labelStyle = {
    display: 'block',
    fontSize: '12px',
    fontWeight: 500,
    color: 'var(--text-secondary)',
    marginBottom: '5px',
  };

  const wrapStyle = {
    marginBottom: '14px',
  };

  const renderInput = () => {
    // Boolean → checkbox
    if (type === 'boolean') {
      return (
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
          <input
            data-testid={`field-${fieldKey}`}
            type="checkbox"
            name={fieldKey}
            checked={!!value}
            onChange={e => onChange(fieldKey, e.target.checked)}
            style={{ width: '16px', height: '16px', accentColor: 'var(--accent)', cursor: 'pointer' }}
          />
          <span style={{ fontSize: '13px', color: 'var(--text-primary)' }}>{title}</span>
        </label>
      );
    }

    // Enum with select or radio
    if (enumValues) {
      if (widget === 'radio') {
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {enumValues.map(opt => (
              <label key={opt} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px' }}>
                <input
                  type="radio"
                  name={fieldKey}
                  value={opt}
                  checked={value === opt}
                  onChange={() => onChange(fieldKey, opt)}
                  style={{ accentColor: 'var(--accent)' }}
                />
                {opt}
              </label>
            ))}
          </div>
        );
      }
      return (
        <select
          data-testid={`field-${fieldKey}`}
          name={fieldKey}
          value={value || ''}
          onChange={e => onChange(fieldKey, e.target.value)}
          style={{ ...inputStyle, cursor: 'pointer' }}
        >
          <option value="">Select an option...</option>
          {enumValues.map(opt => <option key={opt} value={opt}>{opt}</option>)}
        </select>
      );
    }

    // Textarea
    if (widget === 'textarea' || (type === 'string' && fieldDef.maxLength > 200)) {
      return (
        <textarea
          data-testid={`field-${fieldKey}`}
          name={fieldKey}
          value={value || ''}
          onChange={e => onChange(fieldKey, e.target.value)}
          placeholder={description || `Enter ${title?.toLowerCase()}...`}
          rows={4}
          style={{ ...inputStyle, resize: 'vertical', lineHeight: '1.5' }}
        />
      );
    }

    // Number/integer
    if (type === 'number' || type === 'integer') {
      return (
        <input
          data-testid={`field-${fieldKey}`}
          type="number"
          name={fieldKey}
          value={value || ''}
          onChange={e => onChange(fieldKey, e.target.valueAsNumber || e.target.value)}
          placeholder={description || '0'}
          min={fieldDef.minimum}
          max={fieldDef.maximum}
          style={inputStyle}
        />
      );
    }

    // String with format
    const inputType = format === 'email' ? 'email'
      : format === 'date' ? 'date'
      : format === 'tel' ? 'tel'
      : format === 'url' ? 'url'
      : 'text';

    return (
      <input
        data-testid={`field-${fieldKey}`}
        type={inputType}
        name={fieldKey}
        value={value || ''}
        onChange={e => onChange(fieldKey, e.target.value)}
        placeholder={description || `Enter ${title?.toLowerCase()}...`}
        minLength={fieldDef.minLength}
        maxLength={fieldDef.maxLength}
        style={inputStyle}
      />
    );
  };

  if (type === 'boolean') {
    return (
      <div data-testid={`field-container-${fieldKey}`} style={wrapStyle}>
        {renderInput()}
        {description && <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>{description}</p>}
      </div>
    );
  }

  if (type === 'array') {
    return (
      <div data-testid={`field-container-${fieldKey}`} style={wrapStyle}>
        <label style={labelStyle}>{title || fieldKey}</label>
        <ArrayField
          fieldKey={fieldKey}
          fieldDef={fieldDef}
          value={value}
          onChange={onChange}
        />
        {description && <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>{description}</p>}
      </div>
    );
  }

  return (
    <div data-testid={`field-container-${fieldKey}`} style={wrapStyle}>
      <label style={labelStyle}>{title || fieldKey}</label>
      {renderInput()}
      {description && <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>{description}</p>}
    </div>
  );
}

export default function FormRenderer() {
  const { currentSchema, version } = useApp();
  const [formValues, setFormValues] = useState({});
  const [submitted, setSubmitted] = useState(false);

  // Reset form when schema changes
  useEffect(() => {
    setFormValues({});
    setSubmitted(false);
  }, [currentSchema]);

  const handleChange = (key, value) => {
    setFormValues(prev => ({ ...prev, [key]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 3000);
  };

  if (!currentSchema) {
    return (
      <div data-testid="form-renderer-pane" style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        color: 'var(--text-muted)',
        padding: '40px',
        textAlign: 'center',
      }}>
        <div style={{
          width: '64px',
          height: '64px',
          borderRadius: '50%',
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '20px',
        }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5">
            <rect x="3" y="3" width="18" height="18" rx="2"/>
            <path d="M7 8h10M7 12h10M7 16h6"/>
          </svg>
        </div>
        <h3 style={{ fontSize: '15px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '8px' }}>
          Your form will appear here
        </h3>
        <p style={{ fontSize: '13px', maxWidth: '280px', lineHeight: '1.6' }}>
          Start a conversation to generate a form in real-time
        </p>
      </div>
    );
  }

  const properties = currentSchema.properties || {};
  const required = currentSchema.required || [];

  return (
    <div data-testid="form-renderer-pane" style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      overflow: 'hidden',
    }}>
      {/* Form header */}
      <div style={{
        padding: '16px 20px',
        borderBottom: '1px solid var(--border)',
        background: 'var(--bg-secondary)',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ fontSize: '14px', fontWeight: 600 }}>{currentSchema.title || 'Generated Form'}</h2>
            {currentSchema.description && (
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                {currentSchema.description}
              </p>
            )}
          </div>
          <span style={{
            background: 'var(--accent-glow)',
            color: 'var(--accent)',
            border: '1px solid rgba(108,142,255,0.3)',
            borderRadius: '20px',
            padding: '2px 10px',
            fontSize: '11px',
            fontWeight: 500,
          }}>
            v{version}
          </span>
        </div>
      </div>

      {/* Form body */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
        {submitted && (
          <div style={{
            background: 'var(--success-bg)',
            border: '1px solid rgba(74,222,128,0.3)',
            borderRadius: 'var(--radius-sm)',
            padding: '10px 14px',
            marginBottom: '16px',
            fontSize: '13px',
            color: 'var(--success)',
          }}>
            ✓ Form submitted successfully! (Demo mode)
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {Object.entries(properties).map(([key, def]) => (
            <FormField
              key={key}
              fieldKey={key}
              fieldDef={def}
              value={formValues[key]}
              onChange={handleChange}
              allValues={formValues}
            />
          ))}

          <button
            type="submit"
            style={{
              background: 'var(--accent)',
              color: '#fff',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              padding: '10px 20px',
              fontSize: '13px',
              fontWeight: 500,
              marginTop: '8px',
              cursor: 'pointer',
              transition: 'background 0.15s',
            }}
            onMouseEnter={e => e.target.style.background = 'var(--accent-hover)'}
            onMouseLeave={e => e.target.style.background = 'var(--accent)'}
          >
            Submit Form
          </button>
        </form>
      </div>
    </div>
  );
}
