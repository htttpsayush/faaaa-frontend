import { Fragment, useEffect, useRef, useState, type FormEvent } from 'react'
import { Loader2, Send, Trash2, X } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api'
import type { CoachChatMessage, CoachChatResponse } from '@/types/pulse'

const STORAGE_HISTORY_KEY = 'pulseai_cr7_history'
const STORAGE_OPEN_KEY = 'pulseai_cr7_open'
const QUICK_PROMPTS = [
  'Fix my macro gap today',
  'Plan my next workout',
  'Rate my discipline this week',
]

function loadHistory(): CoachChatMessage[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_HISTORY_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveHistory(history: CoachChatMessage[]): void {
  try {
    sessionStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(history.slice(-20)))
  } catch {
    // Ignore storage quota errors
  }
}

function FormattedMessage({ text }: { text: string }) {
  const lines = text.split('\n')
  return (
    <>
      {lines.map((line, lineIdx) => {
        const parts = line.split(/(\*\*[^*]+\*\*)/g)
        return (
          <Fragment key={lineIdx}>
            {parts.map((part, partIdx) => {
              if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
                return (
                  <strong key={partIdx} className="font-semibold">
                    {part.slice(2, -2)}
                  </strong>
                )
              }
              return <Fragment key={partIdx}>{part}</Fragment>
            })}
            {lineIdx < lines.length - 1 && <br />}
          </Fragment>
        )
      })}
    </>
  )
}

export function CoachWidget() {
  const [isOpen, setIsOpen] = useState<boolean>(
    () => sessionStorage.getItem(STORAGE_OPEN_KEY) === 'true'
  )
  const [history, setHistory] = useState<CoachChatMessage[]>(loadHistory)
  const [inputValue, setInputValue] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    sessionStorage.setItem(STORAGE_OPEN_KEY, isOpen ? 'true' : 'false')
    if (isOpen) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 100)
      return () => window.clearTimeout(id)
    }
  }, [isOpen])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [history, isSending, errorMsg, isOpen])

  async function sendMessage(text: string) {
    const trimmed = text.trim()
    if (!trimmed || isSending) return

    const historyPayload = history.slice(-8).map((m) => ({
      role: m.role,
      content: m.content,
    }))

    const nextHistory: CoachChatMessage[] = [
      ...history,
      { role: 'user', content: trimmed },
    ]
    setHistory(nextHistory)
    saveHistory(nextHistory)
    setInputValue('')
    setErrorMsg('')
    setIsSending(true)

    try {
      const res = await api.post<CoachChatResponse>('/coach/chat', {
        message: trimmed,
        history: historyPayload,
      })
      const updated: CoachChatMessage[] = [
        ...nextHistory,
        {
          role: 'assistant',
          content: res.reply,
          topics: res.retrieved_topics || [],
        },
      ]
      setHistory(updated)
      saveHistory(updated)
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to reach Coach CR7 right now.'
      )
    } finally {
      setIsSending(false)
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    void sendMessage(inputValue)
  }

  function handleClear() {
    setHistory([])
    saveHistory([])
    setErrorMsg('')
  }

  return (
    <div className="fixed bottom-20 right-3 z-50 md:bottom-6 md:right-6">
      {isOpen && (
        <section
          role="dialog"
          aria-label="Coach CR7 AI Fitness Chat"
          className="mb-3 flex h-[min(480px,70dvh)] w-[min(380px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-border bg-muted/50 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <Avatar className="h-8 w-8 border border-border">
                <AvatarImage src="/assets/cr7-coach.png" alt="Coach CR7" />
                <AvatarFallback className="bg-muted text-xs font-bold text-foreground">
                  CR7
                </AvatarFallback>
              </Avatar>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                  <span className="text-sm font-semibold text-foreground">Coach CR7</span>
                </div>
                <p className="text-[11px] text-muted-foreground">Hybrid RAG Coach</p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={handleClear}
                aria-label="Clear chat"
                title="Clear chat"
                className="min-h-[44px] min-w-[44px] sm:min-h-8 sm:min-w-8 text-muted-foreground hover:text-foreground"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setIsOpen(false)}
                aria-label="Minimize Coach CR7"
                title="Minimize"
                className="min-h-[44px] min-w-[44px] sm:min-h-8 sm:min-w-8 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {history.length === 0 && !isSending && !errorMsg && (
              <div className="flex h-full flex-col items-center justify-center text-center px-4">
                <p className="text-sm font-medium text-foreground">
                  Ready when you are.
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Ask about your macros, next workout, or recovery.
                </p>
              </div>
            )}

            {history.map((msg, idx) =>
              msg.role === 'user' ? (
                <div key={idx} className="flex justify-end">
                  <div className="max-w-[82%] rounded-lg bg-[#FF4D2D] px-3.5 py-2 text-sm text-white">
                    <FormattedMessage text={msg.content} />
                  </div>
                </div>
              ) : (
                <div key={idx} className="flex items-start gap-2.5">
                  <Avatar className="mt-0.5 h-6 w-6 shrink-0 border border-border">
                    <AvatarImage src="/assets/cr7-coach.png" alt="Coach CR7" />
                    <AvatarFallback className="bg-muted text-[10px] font-bold">
                      CR7
                    </AvatarFallback>
                  </Avatar>
                  <div className="max-w-[82%] space-y-1.5">
                    <div className="rounded-lg border border-border bg-muted/40 px-3.5 py-2.5 text-sm leading-relaxed text-foreground">
                      <FormattedMessage text={msg.content} />
                    </div>
                    {msg.topics && msg.topics.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {msg.topics.map((topic) => (
                          <Badge
                            key={topic}
                            variant="outline"
                            className="border-border bg-muted px-1.5 py-0 text-[10px] text-muted-foreground"
                          >
                            {topic}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )
            )}

            {isSending && (
              <div className="flex items-center gap-2.5">
                <Avatar className="h-6 w-6 shrink-0 border border-border">
                  <AvatarImage src="/assets/cr7-coach.png" alt="Coach CR7" />
                  <AvatarFallback className="bg-muted text-[10px] font-bold">
                    CR7
                  </AvatarFallback>
                </Avatar>
                <div className="inline-flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FF4D2D]" aria-hidden="true" />
                  Thinking...
                </div>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                {errorMsg}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompts */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-border px-3 py-2">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={isSending}
                onClick={() => void sendMessage(prompt)}
                className="min-h-[36px] shrink-0 rounded-md border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-[#FF4D2D]/50 hover:text-foreground disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input Form */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-border bg-muted/30 p-3"
          >
            <Input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Ask Coach CR7..."
              maxLength={1000}
              autoComplete="off"
              className="min-h-[44px] sm:min-h-9 border-input bg-background text-sm text-foreground placeholder:text-muted-foreground"
            />
            <Button
              type="submit"
              size="icon"
              disabled={isSending || !inputValue.trim()}
              aria-label="Send message"
              className="min-h-[44px] min-w-[44px] sm:min-h-9 sm:min-w-9 shrink-0 bg-[#FF4D2D] text-white hover:bg-[#FF4D2D]/90"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </Button>
          </form>
        </section>
      )}

      {/* Floating Launcher Button */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className="flex min-h-[44px] items-center gap-2.5 rounded-full border border-border bg-card py-1.5 pl-1.5 pr-4 text-sm font-semibold text-card-foreground shadow-lg transition-colors hover:border-[#FF4D2D]/60 hover:bg-muted"
        >
          <Avatar className="h-8 w-8 border border-[#FF4D2D]/40">
            <AvatarImage src="/assets/cr7-coach.png" alt="Coach CR7" />
            <AvatarFallback className="bg-[#FF4D2D] text-xs font-bold text-white">
              CR7
            </AvatarFallback>
          </Avatar>
          <span>Ask CR7</span>
        </button>
      </div>
    </div>
  )
}
