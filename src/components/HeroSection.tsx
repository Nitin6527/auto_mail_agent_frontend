type HeroSectionProps = {
  readonly searchQuery: string
  readonly onSearchChange: (value: string) => void
  readonly onStartVoiceSearch: () => void
  readonly onStopVoiceSearch: () => void
  readonly isSearchListening: boolean
  readonly supportsSpeechRecognition: boolean
  readonly totalResults: number
  readonly isSearching?: boolean
  readonly isTyping?: boolean
}

export function HeroSection({
  searchQuery,
  onSearchChange,
  onStartVoiceSearch,
  onStopVoiceSearch,
  isSearchListening,
  supportsSpeechRecognition,
  totalResults,
  isSearching = false,
  isTyping = false,
}: HeroSectionProps) {
  return (
    <section className="hero-section">
      <div className="hero-copy">
        <p className="eyebrow">Auto email replyer</p>
        <h1>Auto Email Handler.</h1>
        <p className="hero-text">
          Ask for an email from a sender, review the selected thread, and prepare a reply
          that an AI agent can later format and send from the backend.
        </p>
      </div>

      <div className="search-panel">
        <label className="search-field" htmlFor="email-search">
          <span>Search by sender name or email ID</span>
          <input
            id="email-search"
            type="text"
            placeholder="Try: check mail from riya.sharma@example.com"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </label>

        <div className="search-actions">
          <button
            type="button"
            className="primary-button"
            onClick={isSearchListening ? onStopVoiceSearch : onStartVoiceSearch}
            disabled={!supportsSpeechRecognition}
          >
            {isSearchListening ? 'Stop Voice Search' : 'Use Voice Search'}
          </button>
          <div className="result-chip">
            {isTyping
              ? 'Typing...'
              : isSearching
              ? 'Searching...'
              : `${totalResults} matching emails`}
          </div>
        </div>
      </div>
    </section>
  )
}
