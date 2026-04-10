import { useQuery } from '@tanstack/react-query'
import type { ThreadMessage } from '../constants'

interface GmailMessage {
  id: string
  threadId: string
  snippet: string
  subject: string
  from: string
  to: string
  date: string
  labelIds: string[]
  body: {
    text: string
    html: string
  }
}

interface MessageResponse {
  ok: boolean
  id: string
  messages: GmailMessage[]
  messageCount: number
}

interface ThreadResponse {
  ok: boolean
  threadId: string
  messages: ThreadMessage[]
  messageCount: number
}

interface MessageDetails {
  id: string
  threadId: string
  subject: string
  senderName: string
  senderEmail: string
  receivedAt: string
  status: 'Needs reply' | 'Draft ready' | 'Replied'
  lastAction: string
  body: string
  htmlBody: string
  tags: string[]
}

interface ThreadDetails {
  threadId: string
  messages: ThreadMessage[]
  totalMessages: number
}

function parseEmailAddress(emailString: string): { name: string; email: string } {
  // Handle formats like: "Name <email@domain.com>" or just "email@domain.com"
  const match = emailString.match(/^([^<]+)\s*<([^>]+)>$/)
  if (match) {
    return {
      name: match[1].trim(),
      email: match[2].trim(),
    }
  }
  return {
    name: emailString,
    email: emailString,
  }
}

function formatDate(dateString: string): string {
  try {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

    if (diffDays === 0) {
      return date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      })
    } else if (diffDays === 1) {
      return 'Yesterday'
    } else if (diffDays < 7) {
      return date.toLocaleDateString('en-US', { weekday: 'short' })
    } else {
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      })
    }
  } catch {
    return dateString
  }
}

function mapGmailMessageToDetails(message: any): MessageDetails {
  const { name: senderName, email: senderEmail } = parseEmailAddress(message.from)

  return {
    id: message?.id,
    threadId: message?.threadId,
    subject: message?.subject,
    senderName,
    senderEmail,
    receivedAt: formatDate(message?.date),
    status: "Needs reply",
    lastAction: "New message",
    body: message?.body?.text,
    htmlBody: message?.body?.html,
    tags: message?.labelIds?.map((label: string) => {
      // Map Gmail labels to more user-friendly tags
      switch (label) {
        case "CATEGORY_PERSONAL":
          return "Personal";
        case "CATEGORY_SOCIAL":
          return "Social";
        case "CATEGORY_PROMOTIONS":
          return "Promotions";
        case "CATEGORY_UPDATES":
          return "Updates";
        case "CATEGORY_FORUMS":
          return "Forums";
        case "UNREAD":
          return "Unread";
        case "INBOX":
          return "Inbox";
        default:
          return label?.replace("CATEGORY_", "").toLowerCase();
      }
    }),
  };
}

async function fetchMessageDetails(messageId: string): Promise<MessageDetails> {
  const response = await fetch(
    `http://localhost:4000/api/gmail/message/${messageId}`,
  );

  if (!response.ok) {
    throw new Error(`Failed to fetch message details: ${response.status}`)
  }

  const data: MessageResponse = await response.json()
  console.log("data.messages", data);
  if (!data.ok || !data.id) {
    throw new Error('Message not found')
  }

  return mapGmailMessageToDetails(data);
}

async function fetchThreadDetails(threadId: string): Promise<ThreadDetails> {
  const response = await fetch(
    `http://localhost:4000/api/gmail/thread/${threadId}`,
  );

  if (!response.ok) {
    throw new Error(`Failed to fetch thread details: ${response.status}`)
  }

  const data: ThreadResponse = await response.json()

  if (!data.ok) {
    throw new Error('Thread not found')
  }

  return {
    threadId: data.threadId,
    messages: data.messages,
    totalMessages: data.messageCount,
  }
}

export function useMessageDetails(messageId: string | null) {
  return useQuery({
    queryKey: ['messageDetails', messageId],
    queryFn: () => fetchMessageDetails(messageId ?? ''),
    enabled: !!messageId,
    staleTime: 1000 * 60 * 5, // 5 minutes
    retry: 1,
  })
}

export function useThreadDetails(threadId: string | null) {
  return useQuery({
    queryKey: ['threadDetails', threadId],
    queryFn: () => fetchThreadDetails(threadId ?? ''),
    enabled: !!threadId,
    staleTime: 1000 * 60 * 5, // 5 minutes
    retry: 1,
  })
}
