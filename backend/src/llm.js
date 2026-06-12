const Anthropic = require('@anthropic-ai/sdk');

const client = new Anthropic({ apiKey: process.env.LLM_API_KEY });

const SYSTEM_PROMPT = `You are an expert form builder AI assistant. Your job is to generate JSON Schema (Draft 7) objects for web forms based on user descriptions.

CRITICAL RULES:
1. You MUST respond with a single valid JSON object only — no markdown, no explanation.
2. If the user's request is clear enough, respond with a form schema object.
3. If the user's request is ambiguous and needs clarification, respond with a clarification object.
4. When refining an existing form, modify only what the user asked to change and keep everything else.

RESPONSE FORMAT FOR A FORM SCHEMA:
{
  "type": "schema",
  "schema": {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "title": "Form Title",
    "description": "Brief description",
    "type": "object",
    "properties": {
      "fieldName": {
        "type": "string",
        "title": "Field Label",
        "description": "Help text",
        "minLength": 1
      }
    },
    "required": ["fieldName"]
  }
}

RESPONSE FORMAT FOR CLARIFICATION:
{
  "type": "clarification",
  "questions": [
    "First clarifying question?",
    "Second clarifying question?"
  ]
}

SUPPORTED FIELD TYPES:
- string (text inputs, textareas, selects, radios)
- number / integer
- boolean (checkbox)
- array (multi-select)

EXTRA PROPERTIES YOU CAN USE:
- "format": "email" | "date" | "tel" | "url"
- "enum": ["Option A", "Option B"] for dropdowns/radios
- "x-widget": "textarea" | "select" | "radio" | "checkbox"
- "x-show-when": { "field": "otherFieldName", "equals": <value> } for conditional visibility
- "minLength", "maxLength", "minimum", "maximum", "pattern"

AMBIGUOUS PROMPTS that REQUIRE clarification (respond with clarification type):
- "Make a form for booking a meeting room" — unclear: what time slots? recurring? attendees? room requirements?
- Any prompt that is fewer than 5 words about a complex domain
- Any prompt where critical fields cannot be inferred

FEW-SHOT EXAMPLE:
User: "A contact form with name and email"
Response:
{
  "type": "schema",
  "schema": {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "title": "Contact Form",
    "description": "A simple contact form",
    "type": "object",
    "properties": {
      "name": { "type": "string", "title": "Full Name", "minLength": 1 },
      "email": { "type": "string", "title": "Email Address", "format": "email" },
      "message": { "type": "string", "title": "Message", "x-widget": "textarea" }
    },
    "required": ["name", "email"]
  }
}`;

function extractJSON(text) {
  try {
    // If the response is wrapped in markdown code blocks, extract the content
    const match = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    const jsonStr = match ? match[1] : text;
    return JSON.parse(jsonStr.trim());
  } catch (err) {
    throw new Error(`Failed to parse LLM response as JSON. Raw response: ${text.substring(0, 500)}`);
  }
}

async function generateForm(history, currentSchema, validationError) {
  const provider = process.env.LLM_PROVIDER || 'anthropic';
  const apiKey = process.env.LLM_API_KEY;

  if (!apiKey) {
    throw new Error('LLM_API_KEY is not defined in environment variables.');
  }

  if (provider === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

    // Map history to Gemini format: user/assistant -> user/model
    const contents = history.map(item => {
      let role = item.role;
      if (role === 'assistant') {
        role = 'model';
      }
      return {
        role: role,
        parts: [{ text: item.content }]
      };
    });

    if (validationError) {
      contents.push({
        role: 'user',
        parts: [{ text: `Your previous response failed validation with the following error:\n"${validationError}"\n\nPlease fix the JSON schema and try again. Ensure it strictly conforms to the JSON Schema Draft-7 meta-schema.` }]
      });
    }

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: SYSTEM_PROMPT }]
        },
        contents: contents,
        generationConfig: {
          responseMimeType: 'application/json'
        }
      })
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(`Gemini API returned status ${res.status}: ${JSON.stringify(errData)}`);
    }

    const data = await res.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new Error('Empty response from Gemini API');
    }

    return extractJSON(text);
  } else if (provider === 'anthropic') {
    const messages = history.map(item => {
      return {
        role: item.role === 'model' ? 'assistant' : item.role,
        content: item.content
      };
    });

    if (validationError) {
      messages.push({
        role: 'user',
        content: `Your previous response failed validation with the following error:\n"${validationError}"\n\nPlease fix the JSON schema and try again. Ensure it strictly conforms to the JSON Schema Draft-7 meta-schema.`
      });
    }

    const response = await client.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 4000,
      system: SYSTEM_PROMPT,
      messages: messages
    });

    const text = response.content[0].text;
    return extractJSON(text);
  } else {
    throw new Error(`Unsupported LLM provider: ${provider}`);
  }
}

module.exports = { generateForm };

