import { useEffect, useRef, useState } from 'react'
import './App.css'
import { AIAssistantPanel } from './components/AIAssistantPanel'
import { EmailDetailPanel } from './components/EmailDetailPanel'
import { EmailListPanel } from './components/EmailListPanel'
import { HeroSection } from './components/HeroSection'
import { ReplyComposer } from './components/ReplyComposer'
import { currentUser, type EmailRecord } from './constants'
import { useEmailSearch } from './hooks/useEmailSearch'
import { useDebounce } from './hooks/useDebounce'

type SpeechRecognitionConstructor = new () => {
  continuous: boolean
  interimResults: boolean
  lang: string
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

type SpeechRecognitionEventLike = {
  results: ArrayLike<{
    0: {
      transcript: string
    }
  }>
}

type VoiceTarget = 'search' | 'reply' | null

const getRecognitionConstructor = (): SpeechRecognitionConstructor | null => {
  if (typeof window === 'undefined') {
    return null
  }

  const speechWindow = window as Window & {
    webkitSpeechRecognition?: SpeechRecognitionConstructor
    SpeechRecognition?: SpeechRecognitionConstructor
  }

  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition ?? null
}

const sentenceCase = (text: string) => {
  const trimmed = text.trim()

  if (!trimmed) {
    return ''
  }

  const normalized = trimmed?.replace(/\s+/g, ' ')
  return normalized.charAt(0).toUpperCase() + normalized.slice(1)
}

const formatReplyDraft = (reply: string, senderName: string, subject: string) => {
  const normalizedReply = sentenceCase(reply)
  const firstName = senderName.split(' ')[0]
  const replyBody = normalizedReply.endsWith('.')
    ? normalizedReply
    : `${normalizedReply}.`

  return [
    `Subject: Re: ${subject}`,
    '',
    `Hi ${firstName},`,
    '',
    replyBody || 'Thank you for your email. I will review it and get back to you shortly.',
    '',
    'Best regards,',
    currentUser.name,
  ].join('\n')
}

function App() {
  const recognitionSupported = Boolean(getRecognitionConstructor())
  const [emails, setEmails] = useState<EmailRecord[]>([])
  const [selectedEmailId, setSelectedEmailId] = useState<string>('')
  const [searchQuery, setSearchQuery] = useState('')
  const [replyDraft, setReplyDraft] = useState('')
  const [formattedReply, setFormattedReply] = useState('')
  const [activeVoiceTarget, setActiveVoiceTarget] = useState<VoiceTarget>(null)
  const recognitionRef = useRef<InstanceType<SpeechRecognitionConstructor> | null>(null)
  const activeVoiceTargetRef = useRef<VoiceTarget>(null)
  const voiceSeedRef = useRef('')

  const emailsPerPage = 20

  // Debounce search query to avoid excessive API calls
  const debouncedSearchQuery = useDebounce(searchQuery, 500)

  // React Query hook for email search using infinite scroll (uses debounced query)
  const {
    data: searchResult,
    isLoading: isSearching,
    error: searchError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useEmailSearch(debouncedSearchQuery, emailsPerPage)

  // Extract paginated data from search results
  const searchResults = searchResult?.pages.flatMap((page) => page.emails) ?? []
  const totalCount = searchResult?.pages?.[0]?.totalCount ?? 0

  // Determine filtered emails based on search results or mock data
  const filteredEmails = searchQuery.trim() ? searchResults : []

  const selectedEmail =
    filteredEmails.find((email) => email.id === selectedEmailId) ??
    emails.find((email) => email.id === selectedEmailId) ??
    filteredEmails[0] ??
    null

  // Compute status message based on search and voice targets
  const computeStatus = (): string => {
    if (activeVoiceTarget === 'search') {
      return 'Listening for an email search request.'
    }

    if (activeVoiceTarget === 'reply') {
      return 'Listening for reply instructions.'
    }

    const query = searchQuery.trim()
    const debouncedQuery = debouncedSearchQuery.trim()

    if (!query) {
      return recognitionSupported
        ? 'Search emails by sender name or email, then select one to draft a reply.'
        : 'Speech recognition is not available in this browser. You can still type.'
    }

    // Show typing status when user is actively typing (query != debouncedQuery)
    if (query !== debouncedQuery) {
      return 'Typing search query...'
    }

    if (isSearching) {
      return 'Searching for emails...'
    }

    if (searchError) {
      const errorMessage = searchError instanceof Error ? searchError.message : 'Failed to fetch emails'
      return `Search error: ${errorMessage}`
    }

    if (searchResults.length === 0) {
      return 'No emails match your search. Try another sender name or email ID.'
    }

    return `Found ${totalCount} email(s) matching your search.`
  }

  const displayStatus = computeStatus()

  useEffect(() => {
    const Recognition = getRecognitionConstructor()

    if (!Recognition) {
      return
    }

    const recognition = new Recognition()
    recognition.continuous = false
    recognition.interimResults = true
    recognition.lang = 'en-US'

    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript?.trim() ?? '')
        .join(' ')
        .trim()

      const merged = [voiceSeedRef.current.trim(), transcript].filter(Boolean).join(' ')
      const currentTarget = activeVoiceTargetRef.current

      if (currentTarget === 'search') {
        setSearchQuery(merged)
      }

      if (currentTarget === 'reply') {
        setReplyDraft(merged)
      }
    }

    recognition.onerror = () => {
      activeVoiceTargetRef.current = null
      setActiveVoiceTarget(null)
    }

    recognition.onend = () => {
      activeVoiceTargetRef.current = null
      setActiveVoiceTarget(null)
    }

    recognitionRef.current = recognition

    return () => {
      recognition.stop()
      recognitionRef.current = null
    }
  }, [])

  const startVoiceCapture = (target: Exclude<VoiceTarget, null>) => {
    if (!recognitionRef.current) {
      return
    }

    voiceSeedRef.current = target === 'search' ? searchQuery : replyDraft
    activeVoiceTargetRef.current = target
    setActiveVoiceTarget(target)
    recognitionRef.current.start()
  }

  const stopVoiceCapture = () => {
    activeVoiceTargetRef.current = null
    recognitionRef.current?.stop()
    setActiveVoiceTarget(null)
  }

  const handleSearchChange = (value: string) => {
    setSearchQuery(value)
  }


  const handleSelectEmail = (id: string) => {
    setSelectedEmailId(id)
    setReplyDraft('')
    setFormattedReply('')
  }

  const handleGenerateReply = () => {
    if (!selectedEmail) {
      return
    }

    const nextReply = formatReplyDraft(
      replyDraft,
      selectedEmail.senderName,
      selectedEmail.subject,
    )

    setFormattedReply(nextReply)
  }

  const handleSendReply = () => {
    if (!selectedEmail || !formattedReply.trim()) {
      return
    }

    setEmails((currentEmails) =>
      currentEmails.map((email) =>
        email.id === selectedEmail.id
          ? {
              ...email,
              preview: formattedReply.split('\n').find((line) => line.trim()) ?? email.preview,
              receivedAt: 'Just now',
              status: 'Replied',
              lastAction: 'Reply staged for backend send',
              thread: [
                ...email.thread,
                {
                  id: `${email.id}-reply-${email.thread.length + 1}`,
                  authorName: currentUser.name,
                  authorEmail: currentUser.email,
                  sentAt: 'Just now',
                  direction: 'outbound',
                  body: {
                    text: formattedReply,
                    html: '',
                  },
                },
              ],
            }
          : email,
      ),
    )
  }

  return (
    <main className="app-shell">
      <HeroSection
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        onStartVoiceSearch={() => startVoiceCapture('search')}
        onStopVoiceSearch={stopVoiceCapture}
        isSearchListening={activeVoiceTarget === 'search'}
        supportsSpeechRecognition={recognitionSupported}
        totalResults={searchQuery.trim() ? totalCount : filteredEmails.length}
        isSearching={isSearching}
        isTyping={searchQuery.trim() !== debouncedSearchQuery.trim()}
      />

      <section className="workspace-grid">
        <div className="email-list-container">
          <EmailListPanel
            emails={filteredEmails}
            selectedEmailId={selectedEmail?.id ?? ''}
            onSelectEmail={handleSelectEmail}
            onLoadMore={() => {
              if (hasNextPage && !isFetchingNextPage) {
                fetchNextPage()
              }
            }}
            hasMore={hasNextPage}
            isLoadingMore={isFetchingNextPage}
          />
        </div>

        <div className="detail-stack">
          <EmailDetailPanel messageId={selectedEmailId} />
          <ReplyComposer
            selectedEmail={selectedEmail}
            replyDraft={replyDraft}
            formattedReply={formattedReply}
            status={displayStatus}
            supportsSpeechRecognition={recognitionSupported}
            isReplyListening={activeVoiceTarget === 'reply'}
            onReplyDraftChange={setReplyDraft}
            onStartVoiceReply={() => startVoiceCapture('reply')}
            onStopVoiceReply={stopVoiceCapture}
            onGenerateReply={handleGenerateReply}
            onSendReply={handleSendReply}
          />
        </div>
      </section>

      <AIAssistantPanel selectedEmail={selectedEmail} />
    </main>
  )
}

export default App
