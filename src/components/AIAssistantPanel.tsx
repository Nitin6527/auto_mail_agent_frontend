import { useState } from 'react'
import type { EmailRecord } from '../constants'

type AssistantMessage = {
  id: string
  role: 'assistant' | 'user'
  content: string
}

type AIAssistantPanelProps = {
  selectedEmail: EmailRecord | null
}

const starterPrompts = [
  'Summarize the selected email',
  'Draft a polite reply',
  'Find mail from a sender',
]

const createAssistantReply = (prompt: string, selectedEmail: EmailRecord | null) => {
  const normalizedPrompt = prompt.toLowerCase()

  if (!selectedEmail) {
    return 'Select an email first, or ask me to find one by sender, subject, or topic. The next step will connect this panel to the backend agent so I can open the right email automatically.'
  }

  if (normalizedPrompt.includes('summar')) {
    return `I can summarize "${selectedEmail.subject}" from ${selectedEmail.senderName}. Once the backend assistant endpoint is connected, I will fetch the full thread and generate a real summary here.`
  }

  if (normalizedPrompt.includes('reply') || normalizedPrompt.includes('draft')) {
    return `I can draft a reply to ${selectedEmail.senderName}. After backend wiring, I will use the opened thread context and return a ready-to-edit response.`
  }

  return `I understand you want help with "${selectedEmail.subject}". Backend agent integration will let me search Qdrant/Gmail, open the matching email, and answer using the full thread context.`
}

export function AIAssistantPanel({ selectedEmail }: Readonly<AIAssistantPanelProps>) {
  const [isOpen, setIsOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Ask me to summarize an email, draft a reply, or find a message by sender. I will use the selected email as context when one is open.',
    },
  ])

  const sendMessage = (content: string) => {
    const trimmedContent = content.trim()

    if (!trimmedContent) {
      return
    }

    const nextUserMessage: AssistantMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmedContent,
    }

    const nextAssistantMessage: AssistantMessage = {
      id: `assistant-${Date.now()}`,
      role: 'assistant',
      content: createAssistantReply(trimmedContent, selectedEmail),
    }

    setMessages((currentMessages) => [
      ...currentMessages,
      nextUserMessage,
      nextAssistantMessage,
    ])
    setDraft('')
  }

  return (
    <div className={`assistant-dock ${isOpen ? 'is-open' : ''}`}>
      <button
        type="button"
        className="assistant-launcher"
        onClick={() => setIsOpen((currentValue) => !currentValue)}
        aria-expanded={isOpen}
        aria-controls="ai-assistant-panel"
      >
        <span className="assistant-launcher-orb" />
        <span>{isOpen ? 'Close AI' : 'Ask AI'}</span>
      </button>

      {isOpen && (
        <aside className="assistant-panel" id="ai-assistant-panel" aria-label="AI assistant">
          <div className="assistant-panel-top">
            <div>
              <p className="card-kicker">AI assistant</p>
              <h2>Mailbox copilot</h2>
            </div>
            <button
              type="button"
              className="assistant-close"
              onClick={() => setIsOpen(false)}
              aria-label="Close AI assistant"
            >
              ×
            </button>
          </div>

          <div className="assistant-context-card">
            <span className="meta-label">Current context</span>
            {selectedEmail ? (
              <>
                <strong>{selectedEmail.subject}</strong>
                <p>{selectedEmail.senderName} · {selectedEmail.senderEmail}</p>
              </>
            ) : (
              <p>No email selected. Ask me to find one or select an email from the list.</p>
            )}
          </div>

          <div className="assistant-starters" aria-label="Suggested prompts">
            {starterPrompts.map((prompt) => (
              <button type="button" key={prompt} onClick={() => sendMessage(prompt)}>
                {prompt}
              </button>
            ))}
          </div>

          <div className="assistant-messages">
            {messages.map((message) => (
              <div key={message.id} className={`assistant-message is-${message.role}`}>
                <span>{message.role === 'assistant' ? 'AI' : 'You'}</span>
                <p>{message.content}</p>
              </div>
            ))}
          </div>

          <form
            className="assistant-input-row"
            onSubmit={(event) => {
              event.preventDefault()
              sendMessage(draft)
            }}
          >
            <input
              type="text"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Ask: open mail from Riya and summarize it"
            />
            <button type="submit" disabled={!draft.trim()}>
              Send
            </button>
          </form>
        </aside>
      )}
    </div>
  )
}
