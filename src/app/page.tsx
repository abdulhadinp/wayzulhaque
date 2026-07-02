import Navbar from '@/components/Navbar'
import { getPortfolioContent } from '@/app/actions/portfolio'
import Link from 'next/link'

export default async function HomePage() {
  const content = await getPortfolioContent()

  return (
    <>
      <Navbar />

      {/* Hero Section */}
      <section className="hero">
        <div className="hero-bg" />
        <div className="hero-particles">
          <div className="hero-particle" />
          <div className="hero-particle" />
          <div className="hero-particle" />
          <div className="hero-particle" />
          <div className="hero-particle" />
          <div className="hero-particle" />
        </div>
        <div className="hero-content">
          <div className="hero-text">
            <div className="hero-badge">🧪 +2 Chemistry Education</div>
            <h1 className="hero-title animate-fadeInUp" style={{ animationDelay: '0.1s' }}>
              {content.hero_title || 'Welcome to'}{' '}
              <span className="hero-title-accent">Chemistry World</span>
            </h1>
            <p className="hero-description animate-fadeInUp" style={{ animationDelay: '0.2s' }}>
              {content.hero_description || 'Dedicated to making Chemistry simple, engaging, and accessible for Class 11 and Class 12 students in Nepal.'}
            </p>
            <div className="hero-actions animate-fadeInUp" style={{ animationDelay: '0.3s' }}>
              <Link href="/auth/signup" className="btn btn-primary btn-lg">
                Get Started →
              </Link>
              <a href="#about" className="btn btn-outline btn-lg">
                Learn More
              </a>
            </div>
            <div className="hero-stats">
              <div>
                <div className="hero-stat-number">10+</div>
                <div className="hero-stat-label">Years Experience</div>
              </div>
              <div>
                <div className="hero-stat-number">500+</div>
                <div className="hero-stat-label">Students Taught</div>
              </div>
              <div>
                <div className="hero-stat-number">100%</div>
                <div className="hero-stat-label">Dedication</div>
              </div>
            </div>
          </div>
          <div className="hero-visual">
            <div className="hero-flask">
              <div className="hero-flask-body">
                <div className="hero-flask-icon">⚗️</div>
                <div className="hero-flask-subjects">
                  <span>Class 11 Chemistry</span>
                  <span>Class 12 Chemistry</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section className="section section-alt" id="about">
        <div className="container">
          <div className="about-grid">
            <div className="about-image-wrapper animate-float" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
              {content.about_image ? (
                <img 
                  src={content.about_image} 
                  alt="Teacher Profile" 
                  className="about-profile-image" 
                  onError={(e) => {
                    // Fallback to emoji if image fails to load
                    (e.target as HTMLElement).style.display = 'none';
                    const parent = (e.target as HTMLElement).parentElement;
                    if (parent) {
                      const fallback = document.createElement('div');
                      fallback.style.fontSize = '8rem';
                      fallback.innerText = '🔬';
                      parent.appendChild(fallback);
                    }
                  }}
                />
              ) : (
                <div style={{ fontSize: '8rem' }}>🔬</div>
              )}
            </div>
            <div className="about-content">
              <div className="section-label">About Me</div>
              <h2 className="section-title">Passionate Chemistry Educator</h2>
              <p className="about-text">
                {content.about_text || 'I am a passionate Chemistry teacher with years of experience teaching +2 level Chemistry in Nepal. My mission is to make complex chemical concepts easy to understand through interactive teaching methods, comprehensive notes, and consistent student support.'}
              </p>
              <div className="feature-list">
                <div className="feature-item">
                  <div className="feature-icon">🎓</div>
                  <div className="feature-text">
                    <h4>Qualifications</h4>
                    <p>{content.qualifications || 'M.Sc. Chemistry | B.Ed. | 10+ Years Teaching Experience'}</p>
                  </div>
                </div>
                <div className="feature-item">
                  <div className="feature-icon">📚</div>
                  <div className="feature-text">
                    <h4>Experience</h4>
                    <p>{content.experience || 'Teaching +2 Chemistry (Class 11 & 12) | Subject Expert'}</p>
                  </div>
                </div>
                <div className="feature-item">
                  <div className="feature-icon">🏆</div>
                  <div className="feature-text">
                    <h4>Achievements</h4>
                    <p>{content.achievements || 'Produced numerous high-achieving students in NEB examinations'}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Subjects Section */}
      <section className="section" id="subjects">
        <div className="container">
          <div className="section-header">
            <div className="section-label">What I Teach</div>
            <h2 className="section-title">Subjects & Topics</h2>
            <p className="section-description">
              Comprehensive coverage of +2 Chemistry curriculum following the NEB syllabus
            </p>
          </div>
          <div className="subjects-grid">
            <div className="subject-card">
              <div className="subject-emoji">⚛️</div>
              <h3 className="subject-name">Physical Chemistry</h3>
              <p className="subject-desc">
                Atomic structure, thermodynamics, chemical equilibrium, electrochemistry, and kinetics
              </p>
            </div>
            <div className="subject-card">
              <div className="subject-emoji">🧬</div>
              <h3 className="subject-name">Organic Chemistry</h3>
              <p className="subject-desc">
                Hydrocarbons, alcohols, aldehydes, carboxylic acids, and organic reactions
              </p>
            </div>
            <div className="subject-card">
              <div className="subject-emoji">🔩</div>
              <h3 className="subject-name">Inorganic Chemistry</h3>
              <p className="subject-desc">
                Periodic table, chemical bonding, coordination compounds, and metallurgy
              </p>
            </div>
            <div className="subject-card">
              <div className="subject-emoji">📐</div>
              <h3 className="subject-name">Class 11 Chemistry</h3>
              <p className="subject-desc">
                Complete NEB Class 11 syllabus with detailed notes, solved problems, and practice sets
              </p>
            </div>
            <div className="subject-card">
              <div className="subject-emoji">🎯</div>
              <h3 className="subject-name">Class 12 Chemistry</h3>
              <p className="subject-desc">
                Complete NEB Class 12 syllabus with exam-focused preparation materials
              </p>
            </div>
            <div className="subject-card">
              <div className="subject-emoji">📝</div>
              <h3 className="subject-name">Exam Preparation</h3>
              <p className="subject-desc">
                Model questions, previous year papers, important questions, and revision notes
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Student Access CTA */}
      <section className="section section-alt">
        <div className="container">
          <div className="section-header">
            <div className="section-label">For Students</div>
            <h2 className="section-title">Access Your Study Materials</h2>
            <p className="section-description">
              Sign up to get 24/7 access to comprehensive Chemistry notes, PowerPoint presentations, PDFs, and more
            </p>
          </div>
          <div className="subjects-grid" style={{ maxWidth: '800px', margin: '0 auto' }}>
            <div className="subject-card">
              <div className="subject-emoji">📄</div>
              <h3 className="subject-name">PDF Notes</h3>
              <p className="subject-desc">
                Detailed chapter-wise notes in PDF format
              </p>
            </div>
            <div className="subject-card">
              <div className="subject-emoji">📊</div>
              <h3 className="subject-name">Presentations</h3>
              <p className="subject-desc">
                PowerPoint slides for visual learning
              </p>
            </div>
            <div className="subject-card">
              <div className="subject-emoji">🔗</div>
              <h3 className="subject-name">Resources</h3>
              <p className="subject-desc">
                Curated links and additional study resources
              </p>
            </div>
          </div>
          <div style={{ textAlign: 'center', marginTop: 'var(--space-10)' }}>
            <Link href="/auth/signup" className="btn btn-primary btn-lg">
              Sign Up Now →
            </Link>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section className="section" id="contact">
        <div className="container">
          <div className="section-header">
            <div className="section-label">Get In Touch</div>
            <h2 className="section-title">Contact Information</h2>
            <p className="section-description">
              Have questions? Feel free to reach out through any of the channels below
            </p>
          </div>
          <div className="contact-grid">
            <div className="contact-card">
              <div className="contact-icon">📧</div>
              <div className="contact-label">Email</div>
              <div className="contact-value">{content.contact_email || 'contact@chemistryworld.com'}</div>
            </div>
            <div className="contact-card">
              <div className="contact-icon">📞</div>
              <div className="contact-label">Phone</div>
              <div className="contact-value">{content.contact_phone || '+977-XXXXXXXXXX'}</div>
            </div>
            <div className="contact-card">
              <div className="contact-icon">📍</div>
              <div className="contact-label">Location</div>
              <div className="contact-value">{content.contact_address || 'Nepal'}</div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container">
          <div className="footer-logo">⚗️ Chemistry World</div>
          <div className="footer-social">
            {content.social_facebook && (
              <a href={content.social_facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook">📘</a>
            )}
            {content.social_youtube && (
              <a href={content.social_youtube} target="_blank" rel="noopener noreferrer" aria-label="YouTube">📺</a>
            )}
            {content.social_tiktok && (
              <a href={content.social_tiktok} target="_blank" rel="noopener noreferrer" aria-label="TikTok">🎵</a>
            )}
            {!content.social_facebook && !content.social_youtube && !content.social_tiktok && (
              <>
                <a href="#" aria-label="Facebook">📘</a>
                <a href="#" aria-label="YouTube">📺</a>
              </>
            )}
          </div>
          <div className="footer-text">
            {content.footer_text || '© 2025 Chemistry World. All rights reserved.'}
          </div>
        </div>
      </footer>
    </>
  )
}
