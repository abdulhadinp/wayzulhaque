'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatDateBS } from '@/lib/date-utils'
import { checkFeeDues } from '@/app/actions/billing'
import QRCode from 'react-qr-code'

export default function CertificatesPage() {
  const [students, setStudents] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  // Form State
  const [studentId, setStudentId] = useState('')
  const [certType, setCertType] = useState<'character' | 'transfer' | 'idcard'>('character')
  const [actionLoading, setActionLoading] = useState(false)

  // Certificate Render State
  const [activeCert, setActiveCert] = useState<{ type: string, student: any } | null>(null)

  const fetchData = useCallback(async () => {
    const supabase = createClient()
    const { data } = await supabase.from('profiles').select('*').eq('role', 'student').order('full_name')
    setStudents(data || [])
    if (data && data.length > 0) setStudentId(data[0].id)
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault()
    if (!studentId) return
    setActionLoading(true)

    const student = students.find(s => s.id === studentId)

    if (certType === 'transfer') {
      const res = await checkFeeDues(studentId)
      if (res.error) {
        alert(res.error)
        setActionLoading(false)
        return
      }
      if (res.hasDues) {
        alert(`Cannot generate Transfer Certificate. Student has unpaid dues!\nUnpaid Invoices: ${res.unpaidInvoices.length}`)
        setActionLoading(false)
        return
      }
    }

    setActiveCert({ type: certType, student })
    setActionLoading(false)
  }

  if (loading) return <div className="loading-screen"><div className="spinner"></div></div>

  if (activeCert) {
    const s = activeCert.student
    const today = formatDateBS(new Date().toISOString())
    
    return (
      <div style={{ background: '#fff', color: '#000', padding: '2rem', minHeight: '100vh' }}>
        <button onClick={() => setActiveCert(null)} style={{ marginBottom: '1rem', background: '#ccc', padding: '8px', border: 'none', cursor: 'pointer' }}>Back</button>
        <button onClick={() => window.print()} style={{ marginBottom: '1rem', marginLeft: '1rem', background: '#0070f3', color: '#fff', padding: '8px', border: 'none', cursor: 'pointer' }}>Print Certificate</button>
        
        {activeCert.type === 'character' && (
          <div style={{ border: '4px double #000', padding: '3rem', maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
            <h1 style={{ marginBottom: '0.5rem' }}>Zyvora Secondary School</h1>
            <h3 style={{ marginTop: 0, fontWeight: 'normal' }}>Kathmandu, Nepal</h3>
            <h2 style={{ textDecoration: 'underline', margin: '2rem 0' }}>CHARACTER CERTIFICATE</h2>
            <p style={{ textAlign: 'left', fontSize: '1.2rem', lineHeight: '2' }}>
              This is to certify that <strong>{s.full_name}</strong> has been a bonafide student of this institution. 
              To the best of our knowledge, they bear a good moral character and their conduct during their stay 
              in the school has been satisfactory.
            </p>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4rem' }}>
              <p>Date: {today}</p>
              <div style={{ textAlign: 'center' }}>
                <p>_______________________</p>
                <p>Principal</p>
              </div>
            </div>
          </div>
        )}

        {activeCert.type === 'transfer' && (
          <div style={{ border: '4px double #000', padding: '3rem', maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
            <h1 style={{ marginBottom: '0.5rem' }}>Zyvora Secondary School</h1>
            <h3 style={{ marginTop: 0, fontWeight: 'normal' }}>Kathmandu, Nepal</h3>
            <h2 style={{ textDecoration: 'underline', margin: '2rem 0' }}>TRANSFER CERTIFICATE</h2>
            <p style={{ textAlign: 'left', fontSize: '1.2rem', lineHeight: '2' }}>
              This is to certify that <strong>{s.full_name}</strong> has cleared all dues and obligations to the school. 
              They are hereby granted this Transfer Certificate to pursue further education elsewhere.
            </p>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4rem' }}>
              <p>Date: {today}</p>
              <div style={{ textAlign: 'center' }}>
                <p>_______________________</p>
                <p>Principal</p>
              </div>
            </div>
          </div>
        )}

        {activeCert.type === 'idcard' && (
          <div style={{ border: '2px solid #000', width: '300px', padding: '1rem', margin: '0 auto', textAlign: 'center', borderRadius: '8px' }}>
            <h3 style={{ margin: '0 0 1rem 0' }}>Zyvora School</h3>
            <div style={{ width: '100px', height: '100px', background: '#eee', margin: '0 auto', borderRadius: '50%', marginBottom: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              📷 Photo
            </div>
            <h2 style={{ margin: '0 0 0.5rem 0' }}>{s.full_name}</h2>
            <p style={{ margin: '0 0 1rem 0', color: '#666' }}>Student ID: {s.id.split('-')[0].toUpperCase()}</p>
            <div style={{ background: '#fff', padding: '8px', display: 'inline-block' }}>
              <QRCode value={`Student:${s.id}`} size={80} />
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="animate-fadeInUp">
      <div className="cms-page-header">
        <div>
          <h2 className="cms-page-title">Certificates & ID Cards</h2>
          <p className="cms-page-subtitle">Generate official school documents</p>
        </div>
      </div>

      <div className="card card-elevated" style={{ maxWidth: '600px' }}>
        <div className="card-header">
          <h3 className="card-title">Generate Document</h3>
        </div>
        <form onSubmit={handleGenerate} style={{ display: 'grid', gap: 'var(--space-4)' }}>
          <div className="form-group">
            <label className="form-label">Student</label>
            <select className="form-input" value={studentId} onChange={e => setStudentId(e.target.value)}>
              {students.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Document Type</label>
            <select className="form-input" value={certType} onChange={e => setCertType(e.target.value as any)}>
              <option value="character">Character Certificate</option>
              <option value="transfer">Transfer Certificate</option>
              <option value="idcard">Student ID Card</option>
            </select>
          </div>
          <div className="form-group">
            <button type="submit" className="btn btn-primary" disabled={actionLoading}>
              {actionLoading ? 'Validating...' : 'Generate Document'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
