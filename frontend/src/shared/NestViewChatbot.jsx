import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bot, Loader2, MapPin, Send, Sparkles, X } from 'lucide-react';
import { apiRequest } from './api';

const QUICK_PROMPTS = [
  '3 BHK sale house in Dindigul under 60 lakhs',
  'Room sizes & square feet',
  '2 BHK rent in Chennai below 20000',
  'EMI for 58 lakhs house',
];

const WELCOME_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  text: 'Hi! I’m **NestView AI**. Ask me in English, தமிழ், or हिन्दी to find Rent & Sale homes across all 38 Tamil Nadu districts, estimate EMI, or explore 3D/360° features.',
  properties: [],
};

export default function NestViewChatbot() {
  const navigate = useNavigate();
  const location = useLocation();
  const activePropertyId = new URLSearchParams(location.search).get('property') || '';
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sourceTag, setSourceTag] = useState('NestView AI');
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const endRef = useRef(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, loading]);

  const sendMessage = async (textToSend) => {
    const clean = String(textToSend || '').trim();
    if (!clean || loading) return;

    const userMsg = { id: `u-${Date.now()}`, role: 'user', text: clean };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const history = messages
        .filter((m) => m.id !== 'welcome')
        .slice(-6)
        .map((m) => ({ role: m.role, content: m.text }));

      const res = await apiRequest('/api/ai/chat', {
        method: 'POST',
        body: { message: clean, history, propertyId: activePropertyId },
      });

      if (res?.source === 'cloudflare-ai') setSourceTag('Cloudflare AI · Live');
      else if (res?.source === 'gemini-ai') setSourceTag('Gemini AI · Live');
      else setSourceTag('Smart Search AI');

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res?.reply || 'I could not generate a response right now. Please try again.',
          properties: Array.isArray(res?.properties) ? res.properties : [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: 'Connection issue reaching NestView AI. Please check that the backend is running on port 5000.',
          properties: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating AI Assistant Toggle Button (bottom-left so it never overlaps the Weather Pill!) */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open NestView AI Assistant"
          title="Ask NestView AI"
          className="nv-chat-fab"
        >
          <Sparkles size={17} />
          <span>Ask AI</span>
        </button>
      )}

      {/* Glassmorphic Floating Chat Window */}
      {open && (
        <section className="nv-chat-window" aria-label="NestView AI Chatbot">
          <header className="nv-chat-header">
            <div className="nv-chat-brand">
              <span className="nv-chat-avatar">
                <Bot size={16} />
              </span>
              <div>
                <strong>NestView AI</strong>
                <span className="nv-chat-status">{sourceTag}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close AI chat"
              className="nv-chat-close"
            >
              <X size={16} />
            </button>
          </header>

          <div className="nv-chat-body">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`nv-chat-msg ${msg.role === 'user' ? 'is-user' : 'is-bot'}`}
              >
                <div className="nv-chat-bubble" style={{ whiteSpace: 'pre-line' }}>
                  {msg.text.replace(/\*\*/g, '')}
                </div>

                {msg.properties?.length > 0 && (
                  <div className="nv-chat-props">
                    {msg.properties.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          navigate(`/explore?property=${encodeURIComponent(p.id)}`);
                          setOpen(false);
                        }}
                        className="nv-chat-prop-card"
                      >
                        {p.photo && (
                          <img src={p.photo} alt={p.name} className="nv-chat-prop-img" />
                        )}
                        <div className="nv-chat-prop-info">
                          <strong>{p.name}</strong>
                          <span>
                            <MapPin size={10} /> {p.location}
                          </span>
                          <div className="nv-chat-prop-meta">
                            <b>{p.priceLabel}</b>
                            {p.bedrooms ? ` · ${p.bedrooms} BHK` : ''}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="nv-chat-msg is-bot">
                <div className="nv-chat-bubble nv-chat-typing">
                  <Loader2 size={14} className="spin" />
                  <span>Thinking...</span>
                </div>
              </div>
            )}

            {messages.length === 1 && !loading && (
              <div className="nv-chat-chips">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessage(q)}
                    className="nv-chat-chip"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            <div ref={endRef} />
          </div>

          <form
            className="nv-chat-form"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask in English, தமிழ், or हिन्दी..."
              className="nv-chat-input"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="Send message"
              className="nv-chat-send"
            >
              <Send size={15} />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
