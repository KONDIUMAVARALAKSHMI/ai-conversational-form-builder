require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const { generateForm } = require('./llm');
const { validateSchema } = require('./validator');

const app = express();
const PORT = process.env.API_PORT || 8080;

app.use(cors());
app.use(express.json());

// In-memory conversation store: Map<conversationId, { history: [], schema: {}, version: number, formId: string }>
const conversations = new Map();

// GET /health
app.get('/health', (req, res) => {
  res.json({ status: 'healthy' });
});

// POST /api/form/generate
app.post('/api/form/generate', async (req, res) => {
  const { prompt, conversationId } = req.body;
  const mockFailures = parseInt(req.query.mock_llm_failure || '0', 10);

  if (!prompt) {
    return res.status(400).json({ error: 'prompt is required' });
  }

  // Load or create conversation
  let conversation;
  let isNew = false;
  if (conversationId && conversations.has(conversationId)) {
    conversation = conversations.get(conversationId);
  } else {
    conversation = {
      id: uuidv4(),
      formId: uuidv4(),
      history: [],
      schema: null,
      version: 0,
    };
    isNew = true;
  }

  // Add user message to history
  conversation.history.push({ role: 'user', content: prompt });

  try {
    // Call LLM with retry logic
    const MAX_RETRIES = 2;
    let lastError = null;
    let result = null;
    let mockFailCount = 0;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      try {
        // Mock failure logic for testing
        if (mockFailures > 0 && mockFailCount < mockFailures) {
          mockFailCount++;
          throw new Error(`Mock LLM failure #${mockFailCount}`);
        }

        const llmResponse = await generateForm(
          conversation.history,
          conversation.schema,
          lastError
        );

        // Check if clarification is needed
        if (llmResponse.type === 'clarification') {
          conversation.history.push({
            role: 'assistant',
            content: JSON.stringify(llmResponse),
          });
          if (isNew) conversations.set(conversation.id, conversation);
          return res.json({
            status: 'clarification_needed',
            conversationId: conversation.id,
            questions: llmResponse.questions,
          });
        }

        // Validate the schema
        const schema = llmResponse.schema;
        const validationResult = validateSchema(schema);
        if (!validationResult.valid) {
          lastError = validationResult.errors.join('; ');
          throw new Error(`Schema validation failed: ${lastError}`);
        }

        result = { schema, llmResponse };
        break;
      } catch (err) {
        lastError = err.message;
        if (attempt === MAX_RETRIES) {
          return res.status(500).json({
            error: 'Failed to generate valid schema after multiple attempts.',
          });
        }
      }
    }

    // Success
    conversation.schema = result.schema;
    conversation.version += 1;
    conversation.history.push({
      role: 'assistant',
      content: JSON.stringify(result.llmResponse),
    });
    conversations.set(conversation.id, conversation);

    return res.json({
      formId: conversation.formId,
      conversationId: conversation.id,
      version: conversation.version,
      schema: conversation.schema,
    });
  } catch (err) {
    console.error('Unhandled error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

app.listen(PORT, () => {
  console.log(`Backend server running on port ${PORT}`);
});
