import React, { useMemo, useState } from 'react'

type NotificationItem = { id: number; category: string; title: string; detail: string; time: string; unread: boolean }

const startingNotifications: NotificationItem[] = [
  { id: 1, category: 'Shipment', title: 'Shipment is out for delivery', detail: 'TR-2048 · Colombo to Kandy · Ravi Kumar', time: '10 min ago', unread: true },
  { id: 2, category: 'Payment', title: 'Payment received', detail: 'LKR 42,500 received from Northstar Foods', time: '1 hour ago', unread: true },
  { id: 3, category: 'Team', title: 'New delivery agent added', detail: 'Kasun Perera joined the Colombo operations team', time: '3 hours ago', unread: true },
  { id: 4, category: 'Shipment', title: 'Delivery completed successfully', detail: 'TR-2039 · Colombo to Galle · Signed by recipient', time: 'Yesterday', unread: false },
  { id: 5, category: 'System', title: 'Weekly operations summary is ready', detail: 'Your report for Nov 18 – Nov 24 is ready to view', time: 'Yesterday', unread: false },
]

const categoryIcons: Record<string, string> = {
  Shipment: 'M3 12h13l4 4v3h-2a2 2 0 0 1-4 0H9a2 2 0 0 1-4 0H3zM3 12V6h11v6M14 8h3l3 4',
  Payment: 'M3 6h18v13H3zM3 10h18M7 15h4',
  Team: 'M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM20 21v-2a4 4 0 0 0-3-3.87',
  System: 'M12 3v2m0 14v2M3 12h2m14 0h2M5.64 5.64l1.42 1.42m9.88 9.88 1.42 1.42m0-12.72-1.42 1.42m-9.88 9.88-1.42 1.42M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
}

export function NotificationsPage() {
  const [notifications, setNotifications] = useState(startingNotifications)
  const [filter, setFilter] = useState<'All' | 'Unread'>('All')
  const unreadCount = notifications.filter((item) => item.unread).length
  const visibleNotifications = useMemo(() => filter === 'Unread' ? notifications.filter((item) => item.unread) : notifications, [filter, notifications])

  function markAllRead() {
    setNotifications((items) => items.map((item) => ({ ...item, unread: false })))
  }

  function toggleRead(id: number) {
    setNotifications((items) => items.map((item) => item.id === id ? { ...item, unread: !item.unread } : item))
  }

  return <section className="notifications-page">
    <div className="notification-summary-row">
      <article className="notification-summary-card"><span className="notification-summary-icon violet">◷</span><div><small>Total notifications</small><strong>{notifications.length}</strong></div></article>
      <article className="notification-summary-card"><span className="notification-summary-icon amber">●</span><div><small>Unread</small><strong>{unreadCount}</strong></div></article>
      <article className="notification-summary-card"><span className="notification-summary-icon green">✓</span><div><small>All caught up</small><strong>{unreadCount === 0 ? 'Yes' : 'Almost'}</strong></div></article>
    </div>
    <section className="notification-feed-card">
      <div className="notification-feed-heading"><div><h3>Recent activity</h3><p>Your latest updates in one place</p></div><div className="notification-feed-actions"><button className="feature-primary-button notification-mark-all" type="button" onClick={markAllRead} disabled={!unreadCount}>Mark all as read</button><div className="notification-filter" role="tablist" aria-label="Notification filter"><button type="button" role="tab" aria-selected={filter === 'All'} className={filter === 'All' ? 'selected' : ''} onClick={() => setFilter('All')}>All <span>{notifications.length}</span></button><button type="button" role="tab" aria-selected={filter === 'Unread'} className={filter === 'Unread' ? 'selected' : ''} onClick={() => setFilter('Unread')}>Unread <span>{unreadCount}</span></button></div></div></div>
      <div className="notification-list">{visibleNotifications.map((item) => <article className={`notification-row${item.unread ? ' is-unread' : ''}`} key={item.id}>
        <span className={`notification-category-icon ${item.category.toLowerCase()}`}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={categoryIcons[item.category]}/></svg></span>
        <div className="notification-copy"><div className="notification-title-line"><h4>{item.title}</h4>{item.unread && <span className="unread-indicator" aria-label="Unread"/>}</div><p>{item.detail}</p><small>{item.category} <span>·</span> {item.time}</small></div>
        <button className="notification-read-action" type="button" onClick={() => toggleRead(item.id)}>{item.unread ? 'Mark read' : 'Mark unread'}</button>
      </article>)}{visibleNotifications.length === 0 && <div className="notification-empty"><span>✓</span><h4>You’re all caught up</h4><p>No unread notifications right now.</p></div>}</div>
    </section>
  </section>
}


