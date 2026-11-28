import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { assistantService } from '../services/assistantService';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { PageHeader } from '../components/common/PageHeader';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { Loader } from '../components/common/Loader';
import { extractApiError, formatTime } from '../utils/formatters';
import { Send, Trash2, Plus, X, Menu, Sparkles } from 'lucide-react';

const SUGGESTIONS = [
  'Find me a ride to Boston tomorrow',
  'How much should I charge for a 40 mile trip?',
  "What's my driver reliability?",
  'Show popular routes',
];

/** "FARE_ESTIMATE" -> "Fare estimate" (display-only). */
function prettyLabel(value) {
  if (!value) return '';
  const text = String(value).toLowerCase().replace(/_/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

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

function statusVariant(status) {
  const value = String(status || '').toUpperCase();
  if (['SUCCESS', 'OK', 'COMPLETED'].includes(value)) return 'success';
  if (['ERROR', 'FAILED'].includes(value)) return 'error';
  return 'neutral';
}

function SuggestionChips({ onPick, disabled }) {
  return (
    <div className="flex flex-wrap gap-2">
      {SUGGESTIONS.map((question) => (
        <button
          key={question}
          type="button"
          disabled={disabled}
          onClick={() => onPick(question)}
          className="px-3 py-1.5 rounded-full text-xs font-medium bg-surface-container-low border border-brand-border text-on-surface hover:bg-brand-pill hover:text-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {question}
        </button>
      ))}
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex justify-start">
      <div className="bg-surface-container-low border border-brand-border/70 rounded-2xl rounded-bl-md px-4 py-3 inline-flex items-center gap-1.5">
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

function MissingFieldsPrompt({ fields }) {
  return (
    <div className="w-full max-w-md rounded-2xl border border-brand-border bg-surface-container-lowest px-4 py-3">
      <p className="text-xs font-semibold text-on-surface">I still need: {fields.join(', ')}</p>
      <p className="text-[11px] text-on-surface-variant mt-1">
        Add these details in your next message and I'll keep going.
      </p>
    </div>
  );
}

function ConfirmationBanner({ toolResults }) {
  const rideId = findRideId(toolResults);
  return (
    <div className="w-full max-w-md rounded-2xl border border-secondary-container bg-secondary-container/30 px-4 py-3">
      <div className="flex items-start gap-2.5">
        <span className="material-symbols-outlined text-[20px] text-secondary shrink-0" aria-hidden="true">
          info
        </span>
        <div className="space-y-2">
          <p className="text-xs font-semibold text-on-surface leading-relaxed">
            Suggestion only — this is not a confirmed booking. Review and book on the ride page.
          </p>
          {rideId ? (
            <Link
              to={`/rides/${rideId}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary underline underline-offset-2"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                directions_car
              </span>
              View ride
            </Link>
          ) : (
            <Link
              to="/search"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary underline underline-offset-2"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                search
              </span>
              Search rides
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

function ToolResultCard({ result }) {
  const data = result?.data;
  const rideId = data && typeof data === 'object' ? data.rideId ?? data.ride?.id ?? null : null;
  return (
    <div className="w-full max-w-md rounded-xl border border-brand-border bg-surface-container-lowest px-3.5 py-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="material-symbols-outlined text-[16px] text-on-surface-variant" aria-hidden="true">
            build
          </span>
          <span className="text-xs font-semibold text-on-surface truncate">
            {prettyLabel(result?.tool) || 'Tool result'}
          </span>
        </div>
        {result?.status && <Badge variant={statusVariant(result.status)}>{prettyLabel(result.status)}</Badge>}
      </div>
      {result?.summary && (
        <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">{result.summary}</p>
      )}
      {rideId && (
        <Link
          to={`/rides/${rideId}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-primary mt-1.5 underline underline-offset-2"
        >
          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
            open_in_new
          </span>
          View ride
        </Link>
      )}
    </div>
  );
}

function MessageBubble({ message }) {
  const isUser = String(message.role || '').toLowerCase() === 'user';
  const missingFields = Array.isArray(message.missingFields) ? message.missingFields : [];
  const toolResults = Array.isArray(message.toolResults) ? message.toolResults : [];

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex flex-col gap-1.5 max-w-[85%] md:max-w-[75%] ${isUser ? 'items-end' : 'items-start'}`}>
        <div className="flex items-center gap-2 px-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
            {isUser ? 'You' : 'Assistant'}
          </span>
          {message.createdAt && (
            <span className="text-[11px] text-outline">{formatTime(message.createdAt)}</span>
          )}
        </div>

        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap break-words ${
            isUser
              ? 'bg-primary text-on-primary rounded-br-md'
              : 'bg-surface-container-low text-on-surface border border-brand-border/70 rounded-bl-md'
          }`}
        >
          {message.content}
        </div>

        {!isUser && (message.source || message.intent) && (
          <div className="flex items-center gap-2 px-1 flex-wrap">
            {message.source && <Badge variant="neutral">{prettyLabel(message.source)}</Badge>}
            {message.intent && (
              <span className="text-[11px] text-outline">intent: {prettyLabel(message.intent)}</span>
            )}
          </div>
        )}

        {!isUser && missingFields.length > 0 && <MissingFieldsPrompt fields={missingFields} />}

        {!isUser && message.requiresConfirmation && <ConfirmationBanner toolResults={toolResults} />}

        {!isUser && toolResults.length > 0 && (
          <div className="w-full space-y-2">
            {toolResults.map((result, index) => (
              <ToolResultCard key={`${result?.tool || 'tool'}-${index}`} result={result} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function HistorySidebar({ conversations, loading, error, activeId, onSelect, onDelete, onRetry, onNew }) {
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold text-primary">
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            history
          </span>
          Conversations
        </h2>
        <Button size="sm" variant="ghost" onClick={onNew}>
          <Plus className="w-3.5 h-3.5" />
          New
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-1.5 -mr-1 pr-1">
        {loading && <Loader label="Loading conversations..." />}
        {!loading && error && (
          <div className="rounded-xl border border-error/25 bg-error-container/20 px-3 py-3">
            <p className="text-xs text-on-error-container">{error}</p>
            <Button size="sm" variant="outline" className="mt-2" onClick={onRetry}>
              Try again
            </Button>
          </div>
        )}
        {!loading && !error && conversations.length === 0 && (
          <p className="text-xs text-on-surface-variant px-1 py-4">
            No conversations yet. Start chatting and they'll appear here.
          </p>
        )}
        {!loading &&
          !error &&
          conversations.map((conversation) => {
            const isActive = conversation.id === activeId;
            return (
              <div
                key={conversation.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelect(conversation.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') onSelect(conversation.id);
                }}
                className={`group flex items-start gap-2 rounded-xl px-3 py-2.5 cursor-pointer border transition-colors ${
                  isActive
                    ? 'bg-brand-pill border-brand-border'
                    : 'border-transparent hover:bg-surface-container-low'
                }`}
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-on-surface truncate">
                    {conversation.lastMessage || 'Untitled conversation'}
                  </p>
                  <p className="text-[11px] text-on-surface-variant mt-0.5">
                    {conversation.messageCount ?? 0} messages
                    {conversation.updatedAt ? ` · ${formatTime(conversation.updatedAt)}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Delete conversation"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(conversation);
                  }}
                  className="p-1.5 rounded-full text-on-surface-variant hover:text-error hover:bg-error-container/40 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
      </div>
    </div>
  );
}

export default function AssistantPage() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [lastUserMessage, setLastUserMessage] = useState('');
  const [errorRetry, setErrorRetry] = useState(false);
  const [loadingConversation, setLoadingConversation] = useState(false);

  const [conversations, setConversations] = useState([]);
  const [convLoading, setConvLoading] = useState(true);
  const [convError, setConvError] = useState(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const endRef = useRef(null);

  const refreshConversations = async () => {
    setConvLoading(true);
    setConvError(null);
    try {
      const list = await assistantService.getConversations();
      setConversations(Array.isArray(list) ? list : []);
    } catch (err) {
      setConvError(extractApiError(err, 'Could not load your conversations.'));
    } finally {
      setConvLoading(false);
    }
  };

  useEffect(() => {
    refreshConversations();
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  const requestReply = async (content) => {
    setSending(true);
    setErrorRetry(false);
    try {
      const response = await assistantService.chat({ message: content, conversationId });
      if (response?.conversationId && response.conversationId !== conversationId) {
        setConversationId(response.conversationId);
        refreshConversations();
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: response?.reply ?? '',
          source: response?.source,
          intent: response?.intent,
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

  const startNewChat = () => {
    setConversationId(null);
    setMessages([]);
    setErrorRetry(false);
    setLastUserMessage('');
    setHistoryOpen(false);
  };

  const loadConversation = async (id) => {
    setHistoryOpen(false);
    setLoadingConversation(true);
    setErrorRetry(false);
    try {
      const detail = await assistantService.getConversation(id);
      setConversationId(detail?.id ?? id);
      setMessages(
        (detail?.messages || []).map((message) => ({
          id: message.id,
          role: message.role,
          content: message.content,
          source: message.source,
          createdAt: message.createdAt,
        }))
      );
    } catch (err) {
      toast.error(extractApiError(err, 'Could not load that conversation.'));
    } finally {
      setLoadingConversation(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await assistantService.deleteConversation(deleteTarget.id);
      toast.success('Conversation deleted.');
      if (conversationId === deleteTarget.id) startNewChat();
      setDeleteTarget(null);
      refreshConversations();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not delete the conversation.'));
    } finally {
      setDeleting(false);
    }
  };

  const sidebarProps = {
    conversations,
    loading: convLoading,
    error: convError,
    activeId: conversationId,
    onSelect: loadConversation,
    onDelete: setDeleteTarget,
    onRetry: refreshConversations,
    onNew: startNewChat,
  };

  return (
    <div className="max-w-[1240px] mx-auto px-5 md:px-8 lg:px-12 py-10">
      <PageHeader
        title="Travel assistant"
        eyebrow="AI"
        icon="smart_toy"
        description="Plan rides, estimate fares, and check reliability. The assistant always shows suggestions you review before booking."
        actions={
          <>
            <Button variant="outline" className="lg:hidden" onClick={() => setHistoryOpen(true)}>
              <Menu className="w-4 h-4" />
              History
            </Button>
            <Button variant="primary" onClick={startNewChat}>
              <Plus className="w-4 h-4" />
              New chat
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-6">
        {/* Desktop history sidebar */}
        <aside className="hidden lg:flex flex-col bg-surface-container-lowest rounded-2xl border border-brand-border p-4 h-[70vh] min-h-[520px]">
          <HistorySidebar {...sidebarProps} />
        </aside>

        {/* Chat panel */}
        <Card padding="p-0" className="flex flex-col overflow-hidden h-[70vh] min-h-[520px]">
          <div className="flex-1 overflow-y-auto px-4 md:px-6 py-6 space-y-5">
            {loadingConversation ? (
              <Loader label="Loading conversation..." />
            ) : messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4">
                <div className="w-16 h-16 rounded-2xl bg-brand-pill flex items-center justify-center text-primary mb-5">
                  <Sparkles className="w-7 h-7" />
                </div>
                <h2 className="font-editorial text-2xl font-medium text-primary mb-2">
                  Hi, I'm your Enroute travel assistant
                </h2>
                <p className="text-sm text-on-surface-variant max-w-md mb-6 leading-relaxed">
                  Ask me to find rides, estimate a fare, check driver reliability, or suggest popular
                  routes. I'll always mark anything that needs your review before booking.
                </p>
                <SuggestionChips onPick={sendMessage} disabled={sending} />
              </div>
            ) : (
              <>
                {messages.map((message) => (
                  <MessageBubble key={message.id} message={message} />
                ))}
                {sending && <TypingIndicator />}
              </>
            )}
            <div ref={endRef} />
          </div>

          {/* Retry banner */}
          {errorRetry && (
            <div className="mx-4 md:mx-6 mb-2 flex items-center justify-between gap-3 rounded-xl border border-error/25 bg-error-container/20 px-3.5 py-2.5">
              <p className="text-xs text-on-error-container">
                The assistant didn't respond. You can try sending that message again.
              </p>
              <Button size="sm" variant="outline" onClick={retryLast} disabled={sending}>
                Retry
              </Button>
            </div>
          )}

          {/* Composer */}
          <div className="border-t border-brand-border px-4 md:px-6 py-3 bg-surface-container-lowest">
            {messages.length > 0 && (
              <div className="mb-3">
                <SuggestionChips onPick={sendMessage} disabled={sending} />
              </div>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex items-center gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about rides, fares, routes, or reliability..."
                aria-label="Message the travel assistant"
                className="flex-1 rounded-xl bg-surface-container-low border border-brand-border px-4 py-3 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:border-primary focus:ring-primary/15"
              />
              <Button type="submit" variant="primary" disabled={sending || !input.trim()}>
                <Send className="w-4 h-4" />
                Send
              </Button>
            </form>
          </div>
        </Card>
      </div>

      {/* Mobile history drawer */}
      {historyOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-primary/40 backdrop-blur-sm"
            onClick={() => setHistoryOpen(false)}
          />
          <div className="absolute left-0 top-0 h-full w-80 max-w-[85%] bg-surface-container-lowest border-r border-brand-border p-4 flex flex-col">
            <div className="flex justify-end mb-2">
              <button
                type="button"
                aria-label="Close conversation history"
                onClick={() => setHistoryOpen(false)}
                className="p-2 rounded-full text-on-surface-variant hover:text-primary hover:bg-surface-container-low"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 min-h-0">
              <HistorySidebar {...sidebarProps} />
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete conversation"
        message="This will permanently remove the conversation and its messages. This cannot be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        loading={deleting}
      />
    </div>
  );
}
