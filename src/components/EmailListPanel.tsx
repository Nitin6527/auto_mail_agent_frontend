import type { EmailRecord } from '../constants'
import type { UIEvent } from 'react'

type EmailListPanelProps = {
  emails: EmailRecord[]
  selectedEmailId: string
  onSelectEmail: (id: string) => void
  onLoadMore?: () => void
  hasMore?: boolean
  isLoadingMore?: boolean
}

export function EmailListPanel({
  emails,
  selectedEmailId,
  onSelectEmail,
  onLoadMore,
  hasMore,
  isLoadingMore,
}: Readonly<EmailListPanelProps>) {
  const handleScroll = (event: UIEvent<HTMLDivElement>) => {
    const target = event.currentTarget

    if (!onLoadMore || !hasMore || isLoadingMore) {
      return
    }

    if (target.scrollTop + target.clientHeight >= target.scrollHeight - 120) {
      onLoadMore()
    }
  }

  return (
    <aside className="panel inbox-panel">
      <div className="panel-header">
        <div>
          <p className="card-kicker">Inbox results</p>
          <h2>Filtered emails</h2>
        </div>
      </div>

      <div className="email-list" onScroll={handleScroll}>
        {emails.length === 0 ? (
          <div className="empty-state">
            No emails match this search yet. Try another sender name or email ID.
          </div>
        ) : (
          emails.map((email) => (
            <button
              key={email.id}
              type="button"
              className={`email-item ${selectedEmailId === email.id ? 'is-active' : ''}`}
              onClick={() => onSelectEmail(email.id)}
            >
              <div className="email-item-top">
                <strong>{email.senderName}</strong>
                <span>{email.receivedAt}</span>
              </div>
              <div className="email-address">{email.senderEmail}</div>
              <div className="email-subject">{email.subject}</div>
              <p>{email.preview}</p>
              <div className="email-meta">
                <span className="status-badge">{email.status}</span>
                <span>{email.tags.join(' • ')}</span>
              </div>
            </button>
          ))
        )}

        {isLoadingMore && (
          <div className="infinite-loader">Loading more emails…</div>
        )}

        {!hasMore && !isLoadingMore && emails.length > 0 && (
          <div className="infinite-end">No more emails</div>
        )}
      </div>
    </aside>
  )
}
