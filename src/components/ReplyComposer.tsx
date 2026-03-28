import type { EmailRecord } from '../constants'

type ReplyComposerProps = {
  selectedEmail: EmailRecord | null
  replyDraft: string
  formattedReply: string
  status: string
  supportsSpeechRecognition: boolean
  isReplyListening: boolean
  onReplyDraftChange: (value: string) => void
  onStartVoiceReply: () => void
  onStopVoiceReply: () => void
  onGenerateReply: () => void
  onSendReply: () => void
}

export function ReplyComposer({
  selectedEmail,
  replyDraft,
  formattedReply,
  status,
  supportsSpeechRecognition,
  isReplyListening,
  onReplyDraftChange,
  onStartVoiceReply,
  onStopVoiceReply,
  onGenerateReply,
  onSendReply,
}: ReplyComposerProps) {
  return (
    <section className="panel reply-panel">
      <div className="panel-header">
        <div>
          <p className="card-kicker">Reply workspace</p>
          <h2>Draft for {selectedEmail?.senderName ?? 'selected email'}</h2>
        </div>
        <span className={`voice-pill ${isReplyListening ? 'listening' : 'idle'}`}>
          {isReplyListening ? 'Voice on' : 'Voice off'}
        </span>
      </div>

      <p className="panel-copy">
        Speak or type a rough response. The AI agent step can later turn it into the final
        mail reply and send it from the backend.
      </p>

      <label className="composer-field" htmlFor="reply-draft">
        <span>Your reply notes</span>
        <textarea
          id="reply-draft"
          value={replyDraft}
          placeholder="Example: thank them for the update, confirm Friday afternoon works, and promise to send the preview link by noon."
          onChange={(event) => onReplyDraftChange(event.target.value)}
        />
      </label>

      <div className="action-row">
        <button
          type="button"
          className="secondary-button"
          onClick={isReplyListening ? onStopVoiceReply : onStartVoiceReply}
          disabled={!supportsSpeechRecognition}
        >
          {isReplyListening ? 'Stop Voice Notes' : 'Use Voice Notes'}
        </button>
        <button type="button" className="primary-button" onClick={onGenerateReply}>
          Format with AI Agent
        </button>
        <button type="button" className="ghost-button" onClick={onSendReply}>
          Reply to Selected Email
        </button>
      </div>

      <p className="status-text">{status}</p>

      <div className="formatted-reply">
        <div className="formatted-header">Formatted reply preview</div>
        <pre>{formattedReply || 'The AI-formatted email reply will appear here.'}</pre>
      </div>
    </section>
  )
}
