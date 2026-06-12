const API_BASE = import.meta.env.VITE_API_URL || '';

export async function generateForm(prompt, conversationId = null, mockFailures = 0) {
  const url = mockFailures > 0
    ? `${API_BASE}/api/form/generate?mock_llm_failure=${mockFailures}`
    : `${API_BASE}/api/form/generate`;

  const body = { prompt };
  if (conversationId) body.conversationId = conversationId;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}

export async function checkHealth() {
  const res = await fetch(`${API_BASE}/health`);
  return res.json();
}
