import React from 'react'
import { useLocation } from 'react-router-dom'
import { DataTablePage } from './DataTablePage'

const labels: Record<string, string> = {
  'delivery-agents': 'Drivers', supervisors: 'Project Managers', staff: 'Unit Managers',
  dmart: 'Dmart', 'ramco-cement-limited': 'Ramco Cement Limited', 'hostel-services': 'Hostel Services',
  'tbs-service': 'TBS Service', notifications: 'Notifications', reports: 'Reports', payments: 'Payments', invoices: 'Invoices', documents: 'Documents', leaves: 'Leaves', attendances: 'Attendances',
}

export function WorkspacePage() {
  const location = useLocation()
  const { pathname } = location
  const key = pathname.split('/').filter(Boolean).at(-1) ?? ''
  const title = labels[key] ?? 'Workspace'
  const isUserPage = ['Drivers', 'Project Managers', 'Unit Managers'].includes(title)
  const isServicePage = ['Dmart', 'Ramco Cement Limited', 'Hostel Services', 'TBS Service'].includes(title)
  const isMoneyPage = ['Payments', 'Invoices'].includes(title)
  const isNotifications = title === 'Notifications'
  const summaries = isNotifications
    ? [{ label: 'Total Notifications', value: '128', tone: 'blue' }, { label: 'Unread', value: '3', tone: 'amber' }, { label: 'Today', value: '8', tone: 'mint' }, { label: 'Alerts', value: '2', tone: 'sky' }]
    : isUserPage
    ? [{ label: `Total ${title}`, value: '248', tone: 'blue', change: '+12.5%' }, { label: 'Active', value: '216', tone: 'mint' }, { label: 'Pending Review', value: '24', tone: 'amber' }, { label: 'New This Month', value: '18', tone: 'sky' }]
    : isServicePage
      ? [{ label: 'Active Services', value: '48', tone: 'blue', change: '+8.2%' }, { label: 'Vehicles', value: '148', tone: 'sky' }, { label: 'Scheduled Today', value: '32', tone: 'mint' }, { label: 'Needs Attention', value: '4', tone: 'amber' }]
      : isMoneyPage
        ? [{ label: 'Total Amount', value: '₹4,82,500', tone: 'blue', change: '+15.8%' }, { label: 'Paid', value: '186', tone: 'mint' }, { label: 'Pending', value: '12', tone: 'amber' }, { label: 'This Month', value: '₹82,400', tone: 'sky' }]
        : [{ label: `Total ${title}`, value: '320', tone: 'blue', change: '+10%' }, { label: 'Completed', value: '286', tone: 'mint' }, { label: 'Pending', value: '24', tone: 'amber' }, { label: 'This Month', value: '10', tone: 'sky' }]
  const columns = isNotifications ? ['Type', 'Notification', 'Received', 'Status'] : isUserPage ? ['Name', 'Role', 'Phone', 'Status'] : isServicePage ? ['Service', 'Route / Location', 'Schedule', 'Status'] : isMoneyPage ? ['Reference', 'Customer', 'Amount', 'Status'] : title === 'Leaves' ? ['Employee', 'Leave Type', 'Dates', 'Status'] : title === 'Attendances' ? ['Employee', 'Date', 'Check In', 'Status'] : ['Name', 'Category', 'Updated', 'Status']
  const rows = isNotifications
    ? [['Shipment', 'TR-2048 is out for delivery', '10 min ago', 'Unread'], ['Payment', 'Payment received from Northstar Foods', '1 hour ago', 'Unread'], ['Operations', 'Delivery schedule updated for Colombo route', '3 hours ago', 'Read'], ['Account', 'New staff member added to your workspace', 'Yesterday', 'Read']]
    : isUserPage
    ? [['Ravi Kumar', title, '+94 77 123 4567', 'Active'], ['Suresh Reddy', title, '+94 71 456 7890', 'Active'], ['Priya Sharma', title, '+94 76 555 1200', 'Pending'], ['Arun Kumar', title, '+94 72 340 8899', 'Active']]
    : isServicePage
      ? [[title, 'Colombo - Kandy', '08:30 AM', 'Active'], [title, 'Colombo - Galle', '10:00 AM', 'Active'], [title, 'Colombo - Matara', '01:15 PM', 'Pending'], [title, 'Kandy - Jaffna', '03:45 PM', 'Active']]
      : isMoneyPage
        ? [['INV-2048', 'Northstar Foods', 'LKR 42,500', 'Paid'], ['INV-2047', 'Ceylon Textiles', 'LKR 28,000', 'Pending'], ['INV-2046', 'Lanka Hardware', 'LKR 36,800', 'Paid'], ['INV-2045', 'Greenleaf Produce', 'LKR 51,200', 'Pending']]
        : title === 'Leaves'
          ? [
            ...((location.state as { createdLeave?: string[] } | null)?.createdLeave ? [(location.state as { createdLeave: string[] }).createdLeave] : []),
            ['Ravi Kumar', 'Annual leave', 'Nov 26 - Nov 28', 'Pending'], ['Priya Sharma', 'Sick leave', 'Nov 24', 'Approved'], ['Arun Kumar', 'Personal leave', 'Nov 30', 'Pending'],
          ]
          : title === 'Attendances'
            ? [['Ravi Kumar', 'Nov 25, 2025', '08:42 AM', 'Present'], ['Suresh Reddy', 'Nov 25, 2025', '08:55 AM', 'Present'], ['Priya Sharma', 'Nov 25, 2025', '--', 'Absent']]
            : [[`${title} Overview`, 'Operations', 'Nov 25, 2025', 'Active'], [`Monthly ${title}`, 'Finance', 'Nov 24, 2025', 'Completed'], [`${title} Summary`, 'Workspace', 'Nov 22, 2025', 'Pending']]

  return <DataTablePage key={title} title={title} description={`Manage ${title.toLowerCase()} in your workspace.`} summaries={summaries} columns={columns} rows={rows} addHref={title === 'Leaves' ? '/leaves/new' : undefined} />
}
