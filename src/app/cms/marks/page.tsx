'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatDateBS } from '@/lib/date-utils'
import { saveExamResultsWithGrace } from '@/app/actions/grading'

interface Exam {
  id: string
  name: string
  group_id: string
  exam_date: string
  groups?: { name: string } | null
}

interface Student {
  id: string
  full_name: string
}

export default function MarksPage() {
  const [exams, setExams] = useState<Exam[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  
  const [activeExam, setActiveExam] = useState<Exam | null>(null)
  const [students, setStudents] = useState<Student[]>([])
  const [results, setResults] = useState<Record<string, { theory: string, practical: string, total: string, remarks: string }>>({})

  // Marksheet view state
  const [printMarksheet, setPrintMarksheet] = useState<any | null>(null)

  const fetchData = useCallback(async () => {
    const supabase = createClient()
    const { data } = await supabase.from('exams').select('*, groups(name)').order('exam_date', { ascending: false })
    setExams(data || [])
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  async function openResults(exam: Exam) {
    setActiveExam(exam)
    const supabase = createClient()
    
    const { data: members } = await supabase
      .from('group_members')
      .select('user_id, profiles!inner(id, full_name)')
      .eq('group_id', exam.group_id)
      
    const studentList = members?.map((m: any) => m.profiles) || []
    setStudents(studentList)

    const { data: existing } = await supabase.from('exam_results').select('*').eq('exam_id', exam.id)

    const rMap: any = {}
    existing?.forEach(r => {
      rMap[r.student_id] = {
        theory: String(r.theory_marks),
        practical: String(r.practical_marks),
        total: String(r.total_marks),
        remarks: r.remarks || '',
        grace_marks: r.grace_marks || 0
      }
    })
    
    studentList.forEach((s: Student) => {
      if (!rMap[s.id]) {
        rMap[s.id] = { theory: '', practical: '', total: '100', remarks: '', grace_marks: 0 }
      }
    })
    
    setResults(rMap)
  }

  function handleResultChange(studentId: string, field: string, value: string) {
    setResults(prev => ({
      ...prev,
      [studentId]: { ...prev[studentId], [field]: value }
    }))
  }

  async function handleSaveResults() {
    if (!activeExam) return
    setActionLoading('save_results')
    const records = students.map(s => ({
      exam_id: activeExam.id,
      student_id: s.id,
      theory_marks: parseFloat(results[s.id].theory) || 0,
      practical_marks: parseFloat(results[s.id].practical) || 0,
      total_marks: parseFloat(results[s.id].total) || 100,
      remarks: results[s.id].remarks
    }))
    
    const res = await saveExamResultsWithGrace(records)
    if (res.error) alert(res.error)
    else {
      alert('Marks saved successfully with NEB Grading & Grace calculations applied!')
      await openResults(activeExam) // Refresh to fetch calculated grace marks
    }
    setActionLoading(null)
  }

  // NEB Grading Client calculation for UI display
  function calculateNEB(theory: number, practical: number, total: number, grace: number) {
    const finalScore = theory + practical + grace;
    const percentage = (finalScore / total) * 100;
    
    let grade = 'NG', gpa = 0.0;
    if (percentage >= 90) { grade = 'A+'; gpa = 4.0; }
    else if (percentage >= 80) { grade = 'A'; gpa = 3.6; }
    else if (percentage >= 70) { grade = 'B+'; gpa = 3.2; }
    else if (percentage >= 60) { grade = 'B'; gpa = 2.8; }
    else if (percentage >= 50) { grade = 'C+'; gpa = 2.4; }
    else if (percentage >= 40) { grade = 'C'; gpa = 2.0; }
    else if (percentage >= 35) { grade = 'D'; gpa = 1.6; }

    return { grade, gpa, finalScore }
  }

  function openMarksheet(student: Student) {
    const res = results[student.id];
    setPrintMarksheet({
      student,
      exam: activeExam,
      theory: parseFloat(res.theory) || 0,
      practical: parseFloat(res.practical) || 0,
      total: parseFloat(res.total) || 100,
      grace: (res as Record<string, unknown>).grace_marks as number || 0
    })
  }

  if (loading) return <div className="loading-screen"><div className="spinner"></div></div>

  // Marksheet Print View (Bilingual NEB Format)
  if (printMarksheet) {
    const { student, exam, theory, practical, total, grace } = printMarksheet;
    const neb = calculateNEB(theory, practical, total, grace);
    
    return (
      <div style={{ background: '#fff', color: '#000', padding: '2rem', minHeight: '100vh' }}>
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
          <button onClick={() => setPrintMarksheet(null)} className="btn btn-secondary">Back to Marks</button>
          <button onClick={() => window.print()} className="btn btn-primary">Print Marksheet</button>
        </div>
        
        <div style={{ border: '4px solid #000', padding: '2rem', maxWidth: '800px', margin: '0 auto', fontFamily: 'serif' }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <h1 style={{ margin: 0, fontSize: '28px' }}>Zyvora Secondary School</h1>
            <h2 style={{ margin: 0, fontSize: '22px' }}>जाइभोरा माध्यमिक विद्यालय</h2>
            <p style={{ marginTop: '5px' }}>Kathmandu, Nepal (काठमाडौँ, नेपाल)</p>
            <h3 style={{ textDecoration: 'underline', marginTop: '20px' }}>GRADE-SHEET (ग्रेड-सिट)</h3>
          </div>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2rem', fontSize: '1.1rem' }}>
            <div>
              <p><strong>Name of Student:</strong> {student.full_name}</p>
              <p><strong>Class/Group:</strong> {exam.groups?.name}</p>
            </div>
            <div>
              <p><strong>Exam Name:</strong> {exam.name}</p>
              <p><strong>Date (B.S.):</strong> {formatDateBS(exam.exam_date)}</p>
            </div>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'center', marginBottom: '2rem', border: '1px solid #000' }}>
            <thead>
              <tr style={{ background: '#f5f5f5' }}>
                <th style={{ border: '1px solid #000', padding: '10px' }}>Subject (विषय)</th>
                <th style={{ border: '1px solid #000', padding: '10px' }}>Theory (सैद्धान्तिक)</th>
                <th style={{ border: '1px solid #000', padding: '10px' }}>Practical (प्रयोगात्मक)</th>
                <th style={{ border: '1px solid #000', padding: '10px' }}>Final Grade (अन्तिम ग्रेड)</th>
                <th style={{ border: '1px solid #000', padding: '10px' }}>Grade Point (ग्रेड प्वाइन्ट)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ border: '1px solid #000', padding: '10px', textAlign: 'left' }}>General Subjects (साधारण विषयहरु)</td>
                <td style={{ border: '1px solid #000', padding: '10px' }}>{theory} {grace > 0 && <span style={{fontSize: '10px'}}> (+{grace}*)</span>}</td>
                <td style={{ border: '1px solid #000', padding: '10px' }}>{practical}</td>
                <td style={{ border: '1px solid #000', padding: '10px' }}><strong>{neb.grade}</strong></td>
                <td style={{ border: '1px solid #000', padding: '10px' }}>{neb.gpa.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4rem' }}>
            <p><strong>GPA:</strong> {neb.gpa.toFixed(2)}</p>
            {grace > 0 && <p style={{ fontSize: '12px' }}>* Denotes Grace Marks Applied</p>}
            <div style={{ textAlign: 'center' }}>
              <p>_______________________</p>
              <p>Principal / Class Teacher</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Exams List & Results Editor
  return (
    <div className="animate-fadeInUp">
      <div className="cms-page-header">
        <div>
          <h2 className="cms-page-title">NEB Marks & Grading</h2>
          <p className="cms-page-subtitle">Enter exam marks and generate NEB-compliant marksheets</p>
        </div>
        {activeExam && <button className="btn btn-secondary" onClick={() => setActiveExam(null)}>Back to Exams</button>}
      </div>

      {!activeExam ? (
        <div className="card card-elevated">
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Exam Name</th>
                  <th>Group</th>
                  <th>Date (B.S.)</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {exams.map(e => (
                  <tr key={e.id}>
                    <td><strong>{e.name}</strong></td>
                    <td>{e.groups?.name}</td>
                    <td>{formatDateBS(e.exam_date)}</td>
                    <td>
                      <button className="btn btn-primary btn-sm" onClick={() => openResults(e)}>Enter Marks / Marksheets</button>
                    </td>
                  </tr>
                ))}
                {exams.length === 0 && (
                  <tr><td colSpan={4} style={{ textAlign: 'center', padding: '2rem' }}>No exams found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card card-elevated animate-fadeInUp">
          <div className="card-header">
            <h3 className="card-title">Results: {activeExam.name} ({activeExam.groups?.name})</h3>
          </div>
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Theory Marks</th>
                  <th>Practical Marks</th>
                  <th>Total Full Marks</th>
                  <th>Final Grade</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map(s => {
                  const r = results[s.id]
                  const theory = parseFloat(r?.theory) || 0;
                  const practical = parseFloat(r?.practical) || 0;
                  const total = parseFloat(r?.total) || 100;
                  const grace = (r as Record<string, unknown>)?.grace_marks as number || 0;
                  const neb = calculateNEB(theory, practical, total, grace);

                  return (
                    <tr key={s.id}>
                      <td>{s.full_name}</td>
                      <td>
                        <input type="number" className="form-input" value={r?.theory || ''} onChange={e => handleResultChange(s.id, 'theory', e.target.value)} style={{ width: '80px' }} />
                        {grace > 0 && <span style={{ marginLeft: '4px', fontSize: '11px', color: 'green' }}>+{grace} grace</span>}
                      </td>
                      <td>
                        <input type="number" className="form-input" value={r?.practical || ''} onChange={e => handleResultChange(s.id, 'practical', e.target.value)} style={{ width: '80px' }} />
                      </td>
                      <td>
                        <input type="number" className="form-input" value={r?.total || ''} onChange={e => handleResultChange(s.id, 'total', e.target.value)} style={{ width: '80px' }} />
                      </td>
                      <td>
                        <span className={`badge ${neb.grade === 'NG' ? 'badge-danger' : 'badge-success'}`}>
                          {neb.grade} ({neb.gpa})
                        </span>
                      </td>
                      <td>
                        <button className="btn btn-secondary btn-sm" onClick={() => openMarksheet(s)}>View Marksheet</button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div style={{ padding: 'var(--space-4)', display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid var(--neutral-200)' }}>
            <button className="btn btn-primary" onClick={handleSaveResults} disabled={actionLoading === 'save_results'}>
              {actionLoading === 'save_results' ? 'Saving...' : 'Save & Calculate Grades'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
