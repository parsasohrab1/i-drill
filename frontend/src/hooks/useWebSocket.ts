import { useState, useEffect, useRef, useCallback } from 'react'

export interface WebSocketMessage {
  message_type: string
  data: any
  timestamp: string
}

export interface UseWebSocketReturn {
  data: WebSocketMessage | null
  isConnected: boolean
  error: Error | null
  sendMessage: (message: any) => void
  reconnect: () => void
}

export interface UseWebSocketOptions {
  /**
   * Access token for authentication.
   * If not provided, will try to get from cookies (httpOnly cookies are automatically sent).
   * For better security, prefer using cookies over query parameter.
   */
  token?: string | null
  /**
   * Whether to include credentials (cookies) in WebSocket connection.
   * Default: true (recommended for httpOnly cookie authentication)
   */
  withCredentials?: boolean
}

export function useWebSocket(url: string, options?: UseWebSocketOptions): UseWebSocketReturn {
  const [data, setData] = useState<WebSocketMessage | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const reconnectAttemptsRef = useRef(0)
  const intentionalCloseRef = useRef(false)
  const urlRef = useRef(url)
  const tokenRef = useRef(options?.token)
  const maxReconnectAttempts = 5

  urlRef.current = url
  tokenRef.current = options?.token

  const clearReconnectTimer = () => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current)
      reconnectTimeoutRef.current = null
    }
  }

  const connect = useCallback(() => {
    clearReconnectTimer()

    // Avoid stacking sockets
    if (wsRef.current) {
      const prev = wsRef.current
      wsRef.current = null
      try {
        prev.onopen = null
        prev.onmessage = null
        prev.onerror = null
        prev.onclose = null
        if (prev.readyState === WebSocket.OPEN || prev.readyState === WebSocket.CONNECTING) {
          prev.close()
        }
      } catch {
        // ignore
      }
    }

    try {
      let wsUrl = urlRef.current
      const token = tokenRef.current
      if (token) {
        const separator = wsUrl.includes('?') ? '&' : '?'
        wsUrl = `${wsUrl}${separator}token=${encodeURIComponent(token)}`
      }

      intentionalCloseRef.current = false
      const ws = new WebSocket(wsUrl)
      wsRef.current = ws

      ws.onopen = () => {
        reconnectAttemptsRef.current = 0
        setIsConnected(true)
        setError(null)
      }

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data)
          // Ignore keepalive/status noise for chart updates
          if (message?.message_type === 'status_update' || message?.message_type === 'ping') {
            return
          }
          setData(message)
        } catch (err) {
          console.error('Error parsing WebSocket message:', err)
        }
      }

      ws.onerror = () => {
        setError(new Error('WebSocket connection error'))
      }

      ws.onclose = () => {
        setIsConnected(false)
        wsRef.current = null

        if (intentionalCloseRef.current) {
          return
        }

        if (reconnectAttemptsRef.current < maxReconnectAttempts) {
          const attempt = reconnectAttemptsRef.current
          const delay = Math.min(1000 * Math.pow(2, attempt), 15000)
          reconnectAttemptsRef.current = attempt + 1
          reconnectTimeoutRef.current = setTimeout(() => {
            connect()
          }, delay)
        } else {
          setError(new Error('Max reconnection attempts reached'))
        }
      }
    } catch (err) {
      console.error('Error creating WebSocket:', err)
      setError(err as Error)
    }
  }, [])

  const reconnect = useCallback(() => {
    reconnectAttemptsRef.current = 0
    intentionalCloseRef.current = false
    connect()
  }, [connect])

  const sendMessage = useCallback((message: any) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message))
    }
  }, [])

  // Connect once per url/token change — stable connect() avoids reconnect storms
  useEffect(() => {
    reconnectAttemptsRef.current = 0
    connect()

    return () => {
      intentionalCloseRef.current = true
      clearReconnectTimer()
      if (wsRef.current) {
        const ws = wsRef.current
        wsRef.current = null
        try {
          ws.onopen = null
          ws.onmessage = null
          ws.onerror = null
          ws.onclose = null
          ws.close()
        } catch {
          // ignore
        }
      }
      setIsConnected(false)
    }
  }, [url, options?.token, connect])

  return {
    data,
    isConnected,
    error,
    sendMessage,
    reconnect,
  }
}
