import React, { createContext, useContext, useState, useCallback } from 'react';
import { generateForm } from '../utils/api';
import { computeSchemaDiff } from '../utils/diff';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      type: 'text',
      content: "Hi! I'm **FormCraft AI**. Describe the form you need and I'll build it in real-time. Try something like:\n\n• *\"A job application form with name, email, experience, and a cover letter\"*\n• *\"A newsletter signup with conditional email frequency\"*\n• *\"A patient intake form for a medical clinic\"*",
    }
  ]);
  const [conversationId, setConversationId] = useState(null);
  const [currentSchema, setCurrentSchema] = useState(null);
  const [previousSchema, setPreviousSchema] = useState(null);
  const [schemaDiff, setSchemaDiff] = useState([]);
  const [version, setVersion] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  const sendMessage = useCallback(async (prompt) => {
    const userMsg = { id: Date.now(), role: 'user', type: 'text', content: prompt };
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const data = await generateForm(prompt, conversationId);

      if (data.status === 'clarification_needed') {
        setConversationId(data.conversationId);
        setMessages(prev => [...prev, {
          id: Date.now() + 1,
          role: 'assistant',
          type: 'clarification',
          content: "I need a bit more information to build the right form:",
          questions: data.questions,
        }]);
      } else {
        setConversationId(data.conversationId);

        // Compute diff
        if (currentSchema) {
          const diff = computeSchemaDiff(currentSchema, data.schema);
          setSchemaDiff(diff);
          setPreviousSchema(currentSchema);
        }

        setCurrentSchema(data.schema);
        setVersion(data.version);

        const fieldCount = Object.keys(data.schema?.properties || {}).length;
        setMessages(prev => [...prev, {
          id: Date.now() + 1,
          role: 'assistant',
          type: 'schema',
          content: `✓ Form generated: **${data.schema?.title || 'Untitled Form'}** (v${data.version}) with ${fieldCount} field${fieldCount !== 1 ? 's' : ''}.`,
          version: data.version,
          schema: data.schema,
        }]);
      }
    } catch (err) {
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        role: 'assistant',
        type: 'error',
        content: `Error: ${err.message}`,
      }]);
    } finally {
      setIsLoading(false);
    }
  }, [conversationId, currentSchema]);

  const resetConversation = useCallback(() => {
    setMessages([{
      id: 'welcome',
      role: 'assistant',
      type: 'text',
      content: "Hi! I'm **FormCraft AI**. Describe the form you need and I'll build it in real-time.",
    }]);
    setConversationId(null);
    setCurrentSchema(null);
    setPreviousSchema(null);
    setSchemaDiff([]);
    setVersion(0);
  }, []);

  return (
    <AppContext.Provider value={{
      messages, conversationId, currentSchema, previousSchema,
      schemaDiff, version, isLoading, sendMessage, resetConversation,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
