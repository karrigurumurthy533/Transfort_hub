import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom';
import type { FormEvent } from 'react'
import type { Summary } from './DataPage'

type Props = {
  title: string
  description: string
  summaries: Summary[]
  columns: string[]
  rows: string[][]
  addHref?: string
  showAdd?: boolean
  onRowClick?: (row: string[], index: number) => void
  rowAction?: (row: string[], index: number) => React.ReactNode
  headerAction?: React.ReactNode
  loading?: boolean
}

const summaryShapes: Record<string, string> = {
  people: 'M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  manager: 'M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM3 21v-2a7 7 0 0 1 14 0v2M17 4h5v5h-5zM18.5 6.5h2M19.5 5.5v2',
  driver: 'M12 3a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM5 21v-2a7 7 0 0 1 14 0v2M17 14l2 1.5L21 14',
  active: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM8 12l2.5 2.5L16 9',
  service: 'M3 10h18M5 10l1-5h12l1 5M4 10v9h16v-9M7 19v2M17 19v2M7 14h.01M17 14h.01',
  money: 'M3 5h18v14H3zM3 10h18M7 15h4',
  time: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v5l3 2',
  calendar: 'M4 5h16v16H4zM8 3v4M16 3v4M4 10h16',
  settings: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM19 13l2 1-2 4-2-1-2 1v2H9v-2l-2-1-2 1-2-4 2-1v-2l-2-1 2-4 2 1 2-1V4h6v2l2 1 2-1 2 4-2 1Z',
}

function SummaryIcon({ label }: { label: string }) {
  const key = /unit manager/i.test(label) ? 'manager' : /driver/i.test(label) ? 'driver' : /active|on duty/i.test(label) ? 'active' : /user|staff|agent|supervisor|customer|role/i.test(label) ? 'people' : /service|vehicle|fleet/i.test(label) ? 'service' : /payment|amount|revenue|paid/i.test(label) ? 'money' : /attendance|leave|date/i.test(label) ? 'calendar' : /pending|review|notification/i.test(label) ? 'time' : 'settings'
  return <span className="data-stat-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={summaryShapes[key]}/></svg></span>
}

export function DataTablePage({ title, summaries, columns, rows, addHref, showAdd = true, onRowClick, rowAction, headerAction, loading = false }: Props) {
  const [records, setRecords] = useState(rows)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('All statuses')
  const [adding, setAdding] = useState(false)
  const [newRow, setNewRow] = useState<string[]>(columns.map(() => ''))
  useEffect(() => {
    setRecords(rows)
  }, [rows])
  const visibleRows = useMemo(() => records.filter((row) => {
    const matchesSearch = row.join(' ').toLowerCase().includes(search.trim().toLowerCase())
    const matchesStatus = status === 'All statuses' || row.some((cell) => cell.toLowerCase() === status.toLowerCase())
    return matchesSearch && matchesStatus
  }), [records, search, status])

  function addRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (newRow.every((cell) => !cell.trim())) return
    setRecords((current) => [[...newRow], ...current])
    setNewRow(columns.map(() => ''))
    setAdding(false)
  }

  return <section className="data-page">
    <section className="analytics-stats data-page-stats">{summaries.map((item) => <article className={`analytics-stat ${item.tone ?? 'blue'}`} key={item.label}><SummaryIcon label={item.label}/><div className="analytics-stat-copy"><span>{item.label}</span><strong>{item.value}</strong><small>{item.change ?? 'Current overview'}</small></div></article>)}</section>
    <section className="analytics-panel data-table-panel"><header className="analytics-heading"><h2>{title} Data</h2><div className="data-table-actions"><input className="data-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search records..." aria-label="Search table"/><select className="data-filter-select" value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by status"><option>All statuses</option><option>Active</option><option>Pending</option><option>Completed</option><option>Paid</option><option>Present</option><option>Absent</option><option>Approved</option><option>Delayed</option></select>{headerAction}{showAdd && (addHref ? <Link className="data-add-button" to={addHref}>+ Add {title.replace(/s$/, '')}</Link> : <button className="data-add-button" type="button" onClick={() => setAdding((open) => !open)}>{adding ? 'Cancel' : `+ Add ${title.replace(/s$/, '')}`}</button>)}</div></header>
      {adding && <form className="data-add-form" onSubmit={addRecord}>{columns.map((column, index) => <label key={column}>{column}<input value={newRow[index]} onChange={(event) => setNewRow((current) => current.map((value, valueIndex) => valueIndex === index ? event.target.value : value))} placeholder={column} /></label>)}<button type="submit">Save record</button></form>}
      <div className="table-scroll"><table className="overview-table data-overview-table"><thead><tr>{columns.map((column) => <th key={column}>{column}</th>)}<th>Actions</th></tr></thead><tbody>{visibleRows.length ? visibleRows.map((row, index) => <tr key={`${row[0]}-${index}`} className={onRowClick ? 'data-clickable-row' : undefined} tabIndex={onRowClick ? 0 : undefined} onClick={() => onRowClick?.(row, index)} onKeyDown={(event) => { if (onRowClick && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); onRowClick(row, index); } }}>{columns.map((column, cellIndex) => { const cell = row[cellIndex] ?? '—'; const isActive = /^(Active|Completed|Paid|On Time|Present|Approved)$/i.test(cell); const isPending = /^(Pending|Delayed|Review|Absent)$/i.test(cell); return <td key={`${column}-${index}`}>{isActive ? <span className="status-pill active">{cell}</span> : isPending ? <span className="status-pill pending">{cell}</span> : cell}</td> })}<td onClick={(event) => event.stopPropagation()}>{rowAction ? rowAction(row, index) : <button className="table-row-action" type="button" onClick={() => { onRowClick ? onRowClick(row, index) : setSearch(row[0]); }}>{onRowClick ? 'View details' : 'View'}</button>}</td></tr>) : <tr><td className={`data-empty${loading ? ' data-loading-cell' : ''}`} colSpan={columns.length + 1}>{loading ? <span className="small-center-spinner" role="status" aria-label="Loading records" /> : 'No matching records found.'}</td></tr>}</tbody></table></div>
      <div className="data-table-footer">Showing {visibleRows.length} of {records.length} records</div>
    </section>
  </section>
}
