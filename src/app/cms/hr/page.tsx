'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatDateBS } from '@/lib/date-utils'
import { addStaff, generatePayroll } from '@/app/actions/hr'

function calculateTDSPreview(monthlySalary: number): number {
  const annualSalary = monthlySalary * 12
  let annualTds = 0
  if (annualSalary <= 500000) {
    annualTds = annualSalary * 0.01
  } else {
    annualTds = (500000 * 0.01) + ((annualSalary - 500000) * 0.10)
  }
  return annualTds / 12
}

export default function HRPage() {
  const [staff, setStaff] = useState<any[]>([])
  const [payrolls, setPayrolls] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)

  // Staff Form
  const [fullName, setFullName] = useState('')
  const [position, setPosition] = useState('')
  const [baseSalary, setBaseSalary] = useState('')

  // Payroll Form
  const [selectedStaff, setSelectedStaff] = useState<any | null>(null)
  const [month, setMonth] = useState('')
  const [grossSalary, setGrossSalary] = useState('')

  const fetchData = useCallback(async () => {
    const supabase = createClient()
    const [staffRes, prRes] = await Promise.all([
      supabase.from('staff').select('*').order('full_name'),
      supabase.from('payroll').select('*, staff(full_name)').order('created_at', { ascending: false })
    ])
    setStaff(staffRes.data || [])
    setPayrolls(prRes.data || [])
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  async function handleAddStaff(e: React.FormEvent) {
    e.preventDefault()
    setActionLoading(true)
    const res = await addStaff(fullName, position, parseFloat(baseSalary))
    if (res.error) alert(res.error)
    else {
      setFullName('')
      setPosition('')
      setBaseSalary('')
      await fetchData()
    }
    setActionLoading(false)
  }

  async function handleGeneratePayroll(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedStaff) return
    setActionLoading(true)
    const res = await generatePayroll(selectedStaff.id, month, parseFloat(grossSalary))
    if (res.error) alert(res.error)
    else {
      setMonth('')
      setGrossSalary('')
      setSelectedStaff(null)
      await fetchData()
    }
    setActionLoading(false)
  }

  if (loading) return <div className="loading-screen"><div className="spinner"></div></div>

  return (
    <div className="animate-fadeInUp">
      <div className="cms-page-header">
        <div>
          <h2 className="cms-page-title">HR & Payroll</h2>
          <p className="cms-page-subtitle">Manage staff and process salaries with automated TDS</p>
        </div>
      </div>

      <div style={{ display: 'grid', gap: 'var(--space-8)' }}>
        <div style={{ display: 'flex', gap: 'var(--space-8)', flexWrap: 'wrap' }}>
          {/* Add Staff */}
          <div className="card card-elevated" style={{ flex: 1, minWidth: '300px' }}>
            <div className="card-header">
              <h3 className="card-title">Add Staff Member</h3>
            </div>
            <form onSubmit={handleAddStaff} style={{ display: 'grid', gap: 'var(--space-4)' }}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input type="text" required className="form-input" value={fullName} onChange={e => setFullName(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Position</label>
                <input type="text" required className="form-input" value={position} onChange={e => setPosition(e.target.value)} placeholder="e.g. Science Teacher" />
              </div>
              <div className="form-group">
                <label className="form-label">Base Salary (NPR/month)</label>
                <input type="number" required className="form-input" value={baseSalary} onChange={e => setBaseSalary(e.target.value)} />
              </div>
              <button type="submit" className="btn btn-primary" disabled={actionLoading}>
                {actionLoading ? 'Saving...' : 'Add Staff'}
              </button>
            </form>
          </div>

          {/* Generate Payroll */}
          <div className="card card-elevated" style={{ flex: 1, minWidth: '300px' }}>
            <div className="card-header">
              <h3 className="card-title">Generate Payroll</h3>
            </div>
            <form onSubmit={handleGeneratePayroll} style={{ display: 'grid', gap: 'var(--space-4)' }}>
              <div className="form-group">
                <label className="form-label">Staff Member</label>
                <select required className="form-input" value={selectedStaff?.id || ''} onChange={e => {
                  const s = staff.find(st => st.id === e.target.value)
                  setSelectedStaff(s || null)
                  if (s) setGrossSalary(s.base_salary.toString())
                }}>
                  <option value="" disabled>Select Staff</option>
                  {staff.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Month (B.S.)</label>
                <input type="text" required className="form-input" value={month} onChange={e => setMonth(e.target.value)} placeholder="e.g. Jestha 2083" />
              </div>
              <div className="form-group">
                <label className="form-label">Gross Salary (NPR)</label>
                <input type="number" required className="form-input" value={grossSalary} onChange={e => setGrossSalary(e.target.value)} />
              </div>
              
              {grossSalary && (
                <div style={{ background: 'var(--neutral-100)', padding: 'var(--space-3)', borderRadius: '4px', fontSize: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span>Estimated TDS (1% SST):</span>
                    <span style={{ color: 'red' }}>- NPR {calculateTDSPreview(parseFloat(grossSalary) || 0).toFixed(2)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                    <span>Net Payable:</span>
                    <span style={{ color: 'green' }}>NPR {((parseFloat(grossSalary) || 0) - calculateTDSPreview(parseFloat(grossSalary) || 0)).toFixed(2)}</span>
                  </div>
                </div>
              )}

              <button type="submit" className="btn btn-primary" disabled={actionLoading || !selectedStaff}>
                {actionLoading ? 'Processing...' : 'Process Salary'}
              </button>
            </form>
          </div>
        </div>

        <div className="card card-elevated">
          <div className="card-header">
            <h3 className="card-title">Recent Payroll Records</h3>
          </div>
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Date (B.S.)</th>
                  <th>Staff</th>
                  <th>Month</th>
                  <th>Gross Salary</th>
                  <th>TDS Deducted</th>
                  <th>Net Paid</th>
                </tr>
              </thead>
              <tbody>
                {payrolls.map(pr => (
                  <tr key={pr.id}>
                    <td>{formatDateBS(pr.paid_date)}</td>
                    <td><strong>{pr.staff?.full_name}</strong></td>
                    <td>{pr.month}</td>
                    <td>NPR {pr.gross_salary.toFixed(2)}</td>
                    <td style={{ color: 'red' }}>NPR {pr.tds_deduction.toFixed(2)}</td>
                    <td style={{ color: 'green', fontWeight: 'bold' }}>NPR {pr.net_salary.toFixed(2)}</td>
                  </tr>
                ))}
                {payrolls.length === 0 && (
                  <tr><td colSpan={6} style={{ textAlign: 'center' }}>No payroll records found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
