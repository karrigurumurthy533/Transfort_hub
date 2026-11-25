import React from 'react'

export type Summary = { label: string; value: string; tone?: string; change?: string }

type DataPageProps = {
  title: string
  description: string
  summaries: Summary[]
  columns: string[]
  rows: string[][]
}

export function DataPage({ title, description, summaries, columns, rows }: DataPageProps) {
  return <section className="data-page">
    <header className="data-page-heading"><div><span>WORKSPACE</span><h1>{title}</h1><p>{description}</p></div><button className="data-page-action" type="button">＋ Add {title.replace(/s$/, '')}</button></header>
    <section className="analytics-stats data-page-stats">{summaries.map((item) => <article className={`analytics-stat ${item.tone ?? 'blue'}`} key={item.label}><span className="data-stat-dot"/><div className="analytics-stat-copy"><span>{item.label}</span><strong>{item.value}</strong><small>{item.change ?? 'Current overview'}</small></div></article>)}</section>
    <section className="analytics-panel data-table-panel"><header className="analytics-heading"><h2>{title} Overview</h2><button className="data-filter" type="button">Filter ⌄</button></header><div className="table-scroll"><table className="overview-table data-overview-table"><thead><tr>{columns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={`${row[0]}-${index}`}>{row.map((cell, cellIndex) => <td key={`${cell}-${cellIndex}`}>{cellIndex === row.length - 1 && /^(Active|Completed|Paid|On Time|Present|Approved)$/i.test(cell) ? <span className="status-pill active">{cell}</span> : cellIndex === row.length - 1 && /^(Pending|Delayed|Review|Absent)$/i.test(cell) ? <span className="status-pill pending">{cell}</span> : cell}</td>)}</tr>)}</tbody></table></div></section>
  </section>
}
