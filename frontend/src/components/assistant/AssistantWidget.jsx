import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { assistantService } from '../../services/assistantService';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../common/Button';
import { extractApiError, formatTime } from '../../utils/formatters';
import { Send, X, Sparkles } from 'lucide-react';

const SUGGESTIONS = [
  'Find me a ride to Boston tomorrow',
  'How much should I charge for a 40 mile trip?',
  'Show popular routes',
];

/** Find a rideId surfaced by any tool result so it can be linked. */
function findRideId(toolResults = []) {
  for (const result of toolResults) {
    const data = result?.data;
    if (data && typeof data === 'object') {
      const rideId = data.rideId ?? data.ride?.id ?? null;
      if (rideId) return rideId;
    }
  }
  return null;
}

function TypingIndicator() {
  return (
    <div className="flex justify-start">
      <div className="bg-surface-container-low border border-brand-border/70 rounded-2xl rounded-bl-md px-3.5 py-2.5 inline-flex items-center gap-1.5">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="w-1.5 h-1.5 rounded-full bg-on-surface-variant animate-bounce"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
    </div>
  );
}

function WidgetMessage({ message }) {
  const isUser = String(message.role || '').toLowerCase() === 'user';
  const missingFields = Array.isArray(message.missingFields) ? message.missingFields : [];
  const toolResults = Array.isArray(message.toolResults) ? message.toolResults : [];
  const rideId = findRideId(toolResults);

  return (
    <div className={`flex flex-col gap-1.5 ${isUser ? 'items-end' : 'items-start'}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words ${
          isUser
            ? 'bg-primary text-on-primary rounded-br-md'
            : 'bg-surface-container-low text-on-surface border border-brand-border/70 rounded-bl-md'
        }`}
      >
        {message.content}
      </div>

      {!isUser && missingFields.length > 0 && (
        <div className="max-w-[85%] rounded-xl border border-brand-border bg-surface-container-lowest px-3 py-2">
          <p className="text-[11px] font-semibold text-on-surface">
            I still need: {missingFields.join(', ')}
          </p>
        </div>
      )}

      {!isUser && message.requiresConfirmation && (
        <div className="max-w-[85%] rounded-xl border border-secondary-container bg-secondary-container/30 px-3 py-2">
          <p className="text-[11px] font-semibold text-on-surface leading-relaxed">
            Suggestion only — this is not a confirmed booking. Review and book on the ride page.
          </p>
          <Link
            to={rideId ? `/rides/${rideId}` : '/search'}
            className="inline-block text-[11px] font-semibold text-primary underline underline-offset-2 mt-1"
          >
            {rideId ? 'Review this ride' : 'Search rides'}
          </Link>
        </div>
      )}

      {!isUser && message.createdAt && (
        <span className="text-[10px] text-outline px-1">{formatTime(message.createdAt)}</span>
      )}
    </div>
  );
}

export default function AssistantWidget() {
  const { isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [lastUserMessage, setLastUserMessage] = useState('');
  const [errorRetry, setErrorRetry] = useState(false);

  const endRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending, open]);

  const requestReply = async (content) => {
    setSending(true);
    setErrorRetry(false);
    try {
      const response = await assistantService.chat({ message: content, conversationId });
      if (response?.conversationId && response.conversationId !== conversationId) {
        setConversationId(response.conversationId);
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: response?.reply ?? '',
          missingFields: response?.missingFields ?? [],
          requiresConfirmation: Boolean(response?.requiresConfirmation),
          toolResults: response?.toolResults ?? [],
          createdAt: response?.createdAt ?? new Date().toISOString(),
        },
      ]);
    } catch (err) {
      toast.error(extractApiError(err, 'The assistant could not respond. Please try again.'));
      setErrorRetry(true);
    } finally {
      setSending(false);
    }
  };

  const sendMessage = (text) => {
    const content = (text ?? input).trim();
    if (!content || sending) return;
    setMessages((prev) => [
      ...prev,
      { id: `user-${Date.now()}`, role: 'user', content, createdAt: new Date().toISOString() },
    ]);
    setInput('');
    setLastUserMessage(content);
    requestReply(content);
  };

  const retryLast = () => {
    if (lastUserMessage) requestReply(lastUserMessage);
  };

  if (!isAuthenticated) return null;

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
      {open && (
        <div className="w-[calc(100vw-2.5rem)] sm:w-[360px] max-h-[70vh] bg-surface-container-lowest rounded-3xl border border-brand-border shadow-modal flex flex-col overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-brand-border bg-primary text-on-primary">
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                smart_toy
              </span>
              <div>
                <p className="text-sm font-semibold leading-tight">Travel assistant</p>
                <p className="text-[11px] text-on-primary/70 leading-tight">AI · suggestions only</p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close assistant"
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-full hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
            {messages.length === 0 ? (
              <div className="text-center py-6">
                <div className="w-12 h-12 rounded-2xl bg-brand-pill flex items-center justify-center text-primary mx-auto mb-3">
                  <Sparkles className="w-6 h-6" />
                </div>
                <p className="text-sm font-semibold text-primary">Hi! How can I help?</p>
                <p className="text-xs text-on-surface-variant mt-1">
                  Ask about rides, fares, routes, or reliability.
                </p>
                <div className="flex flex-wrap justify-center gap-2 mt-4">
                  {SUGGESTIONS.map((question) => (
                    <button
                      key={question}
                      type="button"
                      disabled={sending}
                      onClick={() => sendMessage(question)}
                      className="px-3 py-1.5 rounded-full text-[11px] font-medium bg-surface-container-low border border-brand-border text-on-surface hover:bg-brand-pill hover:text-primary transition-colors disabled:opacity-50"
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((message) => <WidgetMessage key={message.id} message={message} />)
            )}
            {sending && <TypingIndicator />}
            <div ref={endRef} />
          </div>

          {/* Retry */}
          {errorRetry && (
            <div className="mx-3 mb-2 flex items-center justify-between gap-2 rounded-xl border border-error/25 bg-error-container/20 px-3 py-2">
              <p className="text-[11px] text-on-error-container">No response — try again?</p>
              <Button size="sm" variant="outline" onClick={retryLast} disabled={sending}>
                Retry
              </Button>
            </div>
          )}

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="border-t border-brand-border p-3 flex items-center gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask the assistant..."
              aria-label="Message the travel assistant"
              className="flex-1 rounded-xl bg-surface-container-low border border-brand-border px-3.5 py-2.5 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:border-primary focus:ring-primary/15"
            />
            <Button type="submit" size="sm" variant="primary" disabled={sending || !input.trim()}>
              <Send className="w-4 h-4" />
            </Button>
          </form>
        </div>
      )}

      {/* Launcher */}
      <button
        type="button"
        aria-label={open ? 'Close travel assistant' : 'Open travel assistant'}
        onClick={() => setOpen((value) => !value)}
        className="w-14 h-14 rounded-full bg-primary text-on-primary shadow-modal flex items-center justify-center hover:bg-primary-container transition-colors"
      >
        <span className="material-symbols-outlined text-2xl" aria-hidden="true">
          {open ? 'close' : 'forum'}
        </span>
      </button>
    </div>
  );
}
