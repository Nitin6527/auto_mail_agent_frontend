import { useInfiniteQuery } from '@tanstack/react-query'
import type { EmailRecord } from '../constants'

interface GmailMessage {
  id: string
  threadId: string
  snippet: string
  subject: string
  from: string
  to: string
  date: string
  labelIds: string[]
}

interface SearchResponse {
  ok: boolean
  query: string
  count: number
  messages: GmailMessage[]
  nextPageToken?: string
  totalResults: number
}

interface SearchParams {
  query: string
  page?: number
  limit?: number
  pageToken?: string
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

function mapGmailMessageToEmailRecord(message: GmailMessage): EmailRecord {
  const { name: senderName, email: senderEmail } = parseEmailAddress(message.from)

  return {
    id: message.id,
    senderName,
    senderEmail,
    subject: message.subject,
    preview: message.snippet.length > 100
      ? message.snippet.substring(0, 100) + '...'
      : message.snippet,
    receivedAt: formatDate(message.date),
    tags: message.labelIds.map(label => {
      // Map Gmail labels to more user-friendly tags
      switch (label) {
        case 'CATEGORY_PERSONAL':
          return 'Personal'
        case 'CATEGORY_SOCIAL':
          return 'Social'
        case 'CATEGORY_PROMOTIONS':
          return 'Promotions'
        case 'CATEGORY_UPDATES':
          return 'Updates'
        case 'CATEGORY_FORUMS':
          return 'Forums'
        case 'UNREAD':
          return 'Unread'
        case 'INBOX':
          return 'Inbox'
        default:
          return label?.replace('CATEGORY_', '').toLowerCase()
      }
    }),
    status: 'Needs reply',
    lastAction: 'New message',
    thread: [],
  }
}

async function searchEmails(params: SearchParams): Promise<{
  emails: EmailRecord[]
  nextPageToken?: string
  hasMore?: boolean
  totalCount: number
}> {
  const { query, page = 1, limit = 20, pageToken } = params

  if (!query.trim()) {
    return { emails: [], hasMore: false, totalCount: 0 }
  }

  const response = await fetch("http://localhost:4000/api/gmail/search", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query: query,
      page,
      limit,
      ...(pageToken && { pageToken }),
    }),
  });

  if (!response.ok) {
    throw new Error(`API error: ${response.status}`)
  }

  const data: SearchResponse = await response.json()

  if (!data.ok) {
    throw new Error('Search failed')
  }

  return {
    emails: data.messages.map(mapGmailMessageToEmailRecord),
    nextPageToken: data.nextPageToken,
    hasMore: !!data.nextPageToken,
    totalCount: data.totalResults,
  }
}

export function useEmailSearch(query: string, limit: number = 20) {
  return useInfiniteQuery({
    queryKey: ['emailSearch', query],
    queryFn: ({ pageParam }: { pageParam?: string }) =>
      searchEmails({ query, limit, pageToken: pageParam }),
    getNextPageParam: (lastPage) => lastPage.nextPageToken,
    initialPageParam: undefined,
    enabled: query.trim().length > 0,
    staleTime: 1000 * 60 * 5, // 5 minutes
    retry: 1,
  })
}
