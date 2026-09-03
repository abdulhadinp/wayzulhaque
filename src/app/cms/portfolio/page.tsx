'use client'

import { useState, useEffect, useCallback } from 'react'
import { getPortfolioContent, updatePortfolioSection } from '@/app/actions/portfolio'

interface Section {
  key: string
  label: string
  type: 'text' | 'textarea' | 'url'
  placeholder: string
  category: string
}

const SECTIONS: Section[] = [
  { key: 'hero_title', label: 'Hero Title', type: 'text', placeholder: 'Welcome to Chemistry World', category: 'Hero Section' },
  { key: 'hero_subtitle', label: 'Hero Subtitle', type: 'text', placeholder: 'Excellence in +2 Chemistry Education', category: 'Hero Section' },
  { key: 'hero_description', label: 'Hero Description', type: 'textarea', placeholder: 'A brief description for the hero section...', category: 'Hero Section' },
  { key: 'about_text', label: 'About Text', type: 'textarea', placeholder: 'Tell students about yourself...', category: 'About Section' },
  { key: 'qualifications', label: 'Qualifications', type: 'text', placeholder: 'M.Sc. Chemistry | B.Ed.', category: 'About Section' },
  { key: 'experience', label: 'Experience', type: 'text', placeholder: 'Teaching +2 Chemistry', category: 'About Section' },
  { key: 'achievements', label: 'Achievements', type: 'text', placeholder: 'Key achievements...', category: 'About Section' },
  { key: 'subjects', label: 'Subjects Taught', type: 'text', placeholder: 'Class 11 Chemistry | Class 12 Chemistry', category: 'About Section' },
  { key: 'contact_email', label: 'Email', type: 'text', placeholder: 'your@email.com', category: 'Contact Info' },
  { key: 'contact_phone', label: 'Phone', type: 'text', placeholder: '+977-XXXXXXXXXX', category: 'Contact Info' },
  { key: 'contact_address', label: 'Address', type: 'text', placeholder: 'Nepal', category: 'Contact Info' },
  { key: 'social_facebook', label: 'Facebook URL', type: 'url', placeholder: 'https://facebook.com/...', category: 'Social Links' },
  { key: 'social_youtube', label: 'YouTube URL', type: 'url', placeholder: 'https://youtube.com/...', category: 'Social Links' },
  { key: 'social_tiktok', label: 'TikTok URL', type: 'url', placeholder: 'https://tiktok.com/...', category: 'Social Links' },
  { key: 'footer_text', label: 'Footer Text', type: 'text', placeholder: '© 2025 Chemistry World', category: 'Footer' },
]

export default function PortfolioSettingsPage() {
  const [content, setContent] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<string | null>(null)
  const [savedMessage, setSavedMessage] = useState<string | null>(null)

  const fetchContent = useCallback(async () => {
    const data = await getPortfolioContent()
    setContent(data)
    setLoading(false)
  }, [])

  useEffect(() => {
    const load = async () => {
      await fetchContent()
    }
    load()
  }, [fetchContent])

  async function handleSave(section: string) {
    setSaving(section)
    const result = await updatePortfolioSection(section, content[section] || '')
    if (result?.error) {
      alert(result.error)
    } else {
      setSavedMessage(section)
      setTimeout(() => setSavedMessage(null), 2000)
    }
    setSaving(null)
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner spinner-lg"></div>
        <p className="loading-text">Loading portfolio settings...</p>
      </div>
    )
  }

  // Group sections by category
  const categories = Array.from(new Set(SECTIONS.map((s) => s.category)))

  return (
    <div className="animate-fadeInUp">
      <div className="cms-page-header">
        <div>
          <h2 className="cms-page-title">Portfolio Settings</h2>
          <p className="cms-page-subtitle">Edit the content of your public portfolio page</p>
        </div>
        <a href="/" target="_blank" className="btn btn-outline btn-sm">
          View Website ↗
        </a>
      </div>

      <div style={{ display: 'grid', gap: 'var(--space-8)' }}>
        {categories.map((category) => (
          <div key={category} className="card card-elevated">
            <div className="card-header">
              <h3 className="card-title">{category}</h3>
            </div>
            <div style={{ display: 'grid', gap: 'var(--space-5)' }}>
              {SECTIONS.filter((s) => s.category === category).map((section) => (
                <div key={section.key} className="form-group">
                  <label className="form-label">{section.label}</label>
                  <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: section.type === 'textarea' ? 'flex-start' : 'center' }}>
                    <div style={{ flex: 1 }}>
                      {section.type === 'textarea' ? (
                        <textarea
                          className="form-input form-textarea"
                          value={content[section.key] || ''}
                          onChange={(e) => setContent({ ...content, [section.key]: e.target.value })}
                          placeholder={section.placeholder}
                          style={{ minHeight: '100px' }}
                        />
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                          <input
                            type={section.type}
                            className="form-input"
                            value={content[section.key] || ''}
                            onChange={(e) => setContent({ ...content, [section.key]: e.target.value })}
                            placeholder={section.placeholder}
                          />
                          {section.type === 'url' && section.key.includes('image') && content[section.key] && (
                            <img 
                              src={content[section.key]} 
                              alt="Preview" 
                              style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: 'var(--radius-md)', marginTop: 'var(--space-2)' }} 
                              onError={(e) => (e.target as HTMLElement).style.display = 'none'}
                            />
                          )}
                        </div>
                      )}
                    </div>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => handleSave(section.key)}
                      disabled={saving === section.key}
                      style={{ flexShrink: 0 }}
                    >
                      {saving === section.key ? '...' : savedMessage === section.key ? '✓ Saved' : 'Save'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
