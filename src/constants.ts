export type EmailRecord = {
  id: string
  senderName: string
  senderEmail: string
  subject: string
  preview: string
  receivedAt: string
  tags: string[]
  status: 'Needs reply' | 'Draft ready' | 'Replied'
  lastAction: string
  thread: ThreadMessage[]
}

export type ThreadMessage = {
  id: string
  authorName: string
  authorEmail: string
  sentAt: string
  direction: 'inbound' | 'outbound'
  body: {
    text: string
    html: string
  }
}

export const currentUser = {
  name: 'Nitin Bhatia',
  email: 'nitin@example.com',
}


