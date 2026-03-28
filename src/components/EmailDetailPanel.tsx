import { useMessageDetails, useThreadDetails } from '../hooks/useEmailDetails'

type EmailDetailPanelProps = {
  messageId: string | null
}

export function EmailDetailPanel({ messageId }: Readonly<EmailDetailPanelProps>) {
  const { data: messageDetails, isLoading: isLoadingMessage, error: messageError } = useMessageDetails(messageId)
  const { data: threadDetails, isLoading: isLoadingThread, error: threadError } = useThreadDetails(messageDetails?.threadId ?? null)

  if (!messageId) {
    return (
      <section className="panel email-detail-panel">
        <div className="empty-state">Select an email to view the full message.</div>
      </section>
    )
  }

  if (isLoadingMessage || isLoadingThread) {
    return (
      <section className="panel email-detail-panel">
        <div className="empty-state">Loading email details...</div>
      </section>
    )
  }

  const errorMessage = messageError instanceof Error ? messageError.message :
                      threadError instanceof Error ? threadError.message : 'Failed to load email details'

  if (messageError || threadError) {
    return (
      <section className="panel email-detail-panel">
        <div className="empty-state">Error: {errorMessage}</div>
      </section>
    )
  }

  if (!messageDetails || !threadDetails) {
    return (
      <section className="panel email-detail-panel">
        <div className="empty-state">Email details not found.</div>
      </section>
    )
  }

  return (
    <section className="panel email-detail-panel">
      <div className="panel-header">
        <div>
          <p className="card-kicker">Selected email</p>
          <h2>{messageDetails.subject}</h2>
        </div>
        <span className="status-badge">{messageDetails.status}</span>
      </div>

      <div className="detail-meta">
        <div>
          <span className="meta-label">From</span>
          <strong>{messageDetails.senderName}</strong>
          <p>{messageDetails.senderEmail}</p>
        </div>
        <div>
          <span className="meta-label">Last action</span>
          <strong>{messageDetails.lastAction}</strong>
          <p>{messageDetails.receivedAt}</p>
        </div>
      </div>

      <div className="thread-header">
        <span className="meta-label">Message content</span>
      </div>

      <div className="email-body" dangerouslySetInnerHTML={{ __html: messageDetails.htmlBody || messageDetails.body?.replace(/\n/g, '<br>') }} />

      {threadDetails.totalMessages > 1 && (
        <>
          <div className="thread-header">
            <span className="meta-label">Thread view</span>
            <strong>{threadDetails.totalMessages} messages in this conversation</strong>
          </div>

          <div className="thread-list">
            {threadDetails.messages.map((message) => (
              <article
                key={message.id}
                className={`thread-message ${message.direction === 'outbound' ? 'is-outbound' : 'is-inbound'}`}
              >
                <div className="thread-message-meta">
                  <div>
                    <strong>{message.authorName}</strong>
                    <p>{message.authorEmail}</p>
                  </div>
                  <span>{message.sentAt}</span>
                </div>

                <div className="email-body">
                  {message.body.html ? (
                    <div dangerouslySetInnerHTML={{ __html: message.body.html }} />
                  ) : (
                    message.body.text.split('\n').map((paragraph, index) => (
                      <p key={`${message.id}-${index}`}>{paragraph || '\u00A0'}</p>
                    ))
                  )}
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
