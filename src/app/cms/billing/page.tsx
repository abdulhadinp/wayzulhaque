'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatDateBS } from '@/lib/date-utils'
import { createInvoice, createCreditNote } from '@/app/actions/billing'
import QRCode from 'react-qr-code'

export default function BillingPage() {
  const [invoices, setInvoices] = useState<any[]>([])
  const [creditNotes, setCreditNotes] = useState<any[]>([])
  const [students, setStudents] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)

  // Invoice Form
  const [studentId, setStudentId] = useState('')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')

  // Credit Note Form
  const [showCNModal, setShowCNModal] = useState<string | null>(null) // invoice_id
  const [cnReason, setCnReason] = useState('')
  const [cnAmount, setCnAmount] = useState('')

  // Printing View
  const [printInvoice, setPrintInvoice] = useState<any | null>(null)

  const fetchData = useCallback(async () => {
    const supabase = createClient()
    const [invRes, cnRes, stRes] = await Promise.all([
      supabase.from('invoices').select('*, profiles(full_name)').order('created_at', { ascending: false }),
      supabase.from('credit_notes').select('*, invoices(invoice_number), profiles(full_name)').order('created_at', { ascending: false }),
      supabase.from('profiles').select('id, full_name').eq('role', 'student').order('full_name')
    ])
    setInvoices(invRes.data || [])
    setCreditNotes(cnRes.data || [])
    const sts = stRes.data || []
    setStudents(sts)
    if (sts.length > 0 && !studentId) setStudentId(sts[0].id)
    setLoading(false)
  }, [studentId])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  async function handleCreateInvoice(e: React.FormEvent) {
    e.preventDefault()
    setActionLoading(true)
    const res = await createInvoice(studentId, parseFloat(amount), description)
    if (res.error) alert(res.error)
    else {
      setAmount('')
      setDescription('')
      await fetchData()
    }
    setActionLoading(false)
  }

  async function handleCreateCN(e: React.FormEvent) {
    e.preventDefault()
    if (!showCNModal) return
    setActionLoading(true)
    const res = await createCreditNote(showCNModal, cnReason, parseFloat(cnAmount))
    if (res.error) alert(res.error)
    else {
      setCnReason('')
      setCnAmount('')
      setShowCNModal(null)
      await fetchData()
    }
    setActionLoading(false)
  }

  if (loading) return <div className="loading-screen"><div className="spinner"></div></div>

  if (printInvoice) {
    // IRD Compliant Print View
    const qrData = `Seller: Zyvora School\nInvoice: ${printInvoice.invoice_number}\nDate: ${formatDateBS(printInvoice.issued_date)}\nBuyer: ${printInvoice.profiles?.full_name}\nAmount: NPR ${printInvoice.amount}`
    return (
      <div style={{ background: '#fff', color: '#000', padding: '2rem', minHeight: '100vh' }}>
        <button onClick={() => setPrintInvoice(null)} style={{ marginBottom: '1rem', background: '#ccc', padding: '8px', border: 'none', cursor: 'pointer' }}>Back to Billing</button>
        <button onClick={() => window.print()} style={{ marginBottom: '1rem', marginLeft: '1rem', background: '#0070f3', color: '#fff', padding: '8px', border: 'none', cursor: 'pointer' }}>Print Bill</button>
        
        <div style={{ border: '2px solid #000', padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem', borderBottom: '2px solid #000', paddingBottom: '1rem' }}>
            <h2>Zyvora Secondary School</h2>
            <p>Kathmandu, Nepal | PAN: 123456789</p>
            <h3>TAX INVOICE (कर बिजक)</h3>
            <p style={{ fontSize: '0.8rem', color: '#666' }}>IRD CBMS Compliant</p>
          </div>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2rem' }}>
            <div>
              <p><strong>Invoice No:</strong> {printInvoice.invoice_number}</p>
              <p><strong>Date (B.S.):</strong> {formatDateBS(printInvoice.issued_date)}</p>
              <p><strong>Status:</strong> {printInvoice.status.toUpperCase()}</p>
            </div>
            <div>
              <p><strong>Billed To:</strong></p>
              <p>{printInvoice.profiles?.full_name}</p>
            </div>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '2rem' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #000' }}>
                <th style={{ textAlign: 'left', padding: '8px' }}>Description</th>
                <th style={{ textAlign: 'right', padding: '8px' }}>Amount (NPR)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ padding: '8px', borderBottom: '1px solid #ccc' }}>{printInvoice.description}</td>
                <td style={{ padding: '8px', borderBottom: '1px solid #ccc', textAlign: 'right' }}>{printInvoice.amount.toFixed(2)}</td>
              </tr>
              <tr>
                <td style={{ padding: '8px', textAlign: 'right', fontWeight: 'bold' }}>Grand Total:</td>
                <td style={{ padding: '8px', textAlign: 'right', fontWeight: 'bold' }}>{printInvoice.amount.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <div style={{ width: '120px' }}>
              <QRCode value={qrData} size={120} />
              <div style={{ fontSize: '10px', textAlign: 'center', marginTop: '4px' }}>IRD Verification</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <p>_______________________</p>
              <p>Authorized Signature</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="animate-fadeInUp">
      <div className="cms-page-header">
        <div>
          <h2 className="cms-page-title">IRD Billing & Invoices</h2>
          <p className="cms-page-subtitle">Manage immutable tax invoices and credit notes</p>
        </div>
      </div>

      <div style={{ display: 'grid', gap: 'var(--space-8)' }}>
        <div className="card card-elevated">
          <div className="card-header">
            <h3 className="card-title">Generate Tax Invoice</h3>
          </div>
          <form onSubmit={handleCreateInvoice} style={{ display: 'grid', gap: 'var(--space-4)', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', alignItems: 'end' }}>
            <div className="form-group">
              <label className="form-label">Student</label>
              <select className="form-input" value={studentId} onChange={e => setStudentId(e.target.value)}>
                {students.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Amount (NPR)</label>
              <input type="number" required className="form-input" value={amount} onChange={e => setAmount(e.target.value)} />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Description / Particulars</label>
              <input type="text" required className="form-input" value={description} onChange={e => setDescription(e.target.value)} placeholder="e.g. Monthly Tuition Fee - Jestha" />
            </div>
            <div className="form-group">
              <button type="submit" className="btn btn-primary" disabled={actionLoading}>
                {actionLoading ? 'Generating...' : 'Issue Invoice (Immutable)'}
              </button>
            </div>
          </form>
        </div>

        <div className="card card-elevated">
          <div className="card-header">
            <h3 className="card-title">Issued Invoices</h3>
          </div>
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Invoice No.</th>
                  <th>Date (B.S.)</th>
                  <th>Student</th>
                  <th>Description</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map(inv => (
                  <tr key={inv.id}>
                    <td><strong>{inv.invoice_number}</strong></td>
                    <td>{formatDateBS(inv.issued_date)}</td>
                    <td>{inv.profiles?.full_name}</td>
                    <td>{inv.description}</td>
                    <td>NPR {inv.amount}</td>
                    <td>
                      <span className={`badge ${inv.status === 'issued' ? 'badge-pdf' : inv.status === 'cancelled' ? 'badge-other' : 'badge-link'}`}>
                        {inv.status.toUpperCase()}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => setPrintInvoice(inv)}>Print</button>
                        {inv.status === 'issued' && (
                          <button className="btn btn-danger btn-sm" onClick={() => {
                            setShowCNModal(inv.id);
                            setCnAmount(inv.amount);
                          }}>Reverse (Credit Note)</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {creditNotes.length > 0 && (
          <div className="card card-elevated">
            <div className="card-header">
              <h3 className="card-title">Credit Notes</h3>
            </div>
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date (B.S.)</th>
                    <th>Ref Invoice</th>
                    <th>Reason</th>
                    <th>Amount Reversed</th>
                    <th>Issued By</th>
                  </tr>
                </thead>
                <tbody>
                  {creditNotes.map(cn => (
                    <tr key={cn.id}>
                      <td>{formatDateBS(cn.issued_date)}</td>
                      <td>{cn.invoices?.invoice_number}</td>
                      <td>{cn.reason}</td>
                      <td>NPR {cn.amount}</td>
                      <td>{cn.profiles?.full_name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {showCNModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="card card-elevated" style={{ width: '100%', maxWidth: '400px' }}>
            <div className="card-header">
              <h3 className="card-title">Issue Credit Note</h3>
            </div>
            <form onSubmit={handleCreateCN} style={{ display: 'grid', gap: 'var(--space-4)', padding: 'var(--space-4)' }}>
              <div className="form-group">
                <label className="form-label">Reason for Reversal</label>
                <input type="text" required className="form-input" value={cnReason} onChange={e => setCnReason(e.target.value)} placeholder="e.g. Billed to wrong student" />
              </div>
              <div className="form-group">
                <label className="form-label">Amount (NPR)</label>
                <input type="number" required className="form-input" value={cnAmount} onChange={e => setCnAmount(e.target.value)} max={cnAmount} />
              </div>
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowCNModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-danger" disabled={actionLoading}>
                  {actionLoading ? 'Processing...' : 'Confirm Reversal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
