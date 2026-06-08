import React from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './AdminLogin.module.css';
import { getAuthentikLoginUrl } from '../../utils/auth';

const AdminLogin: React.FC = () => {
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Local mock login for legacy compatibility
    // In production, users should login via SSO
    navigate('/admin/requests');
  };

  const handleSSOLogin = () => {
    window.location.href = getAuthentikLoginUrl("admin");
  };

  return (
    <div className={styles.pageWrapper}>
      <main className={styles.loginCard}>
        {/* Header Section */}
        <header className={styles.header}>
          <div className={styles.iconContainer}>
            <span className="material-symbols-outlined" style={{ fontSize: '36px', fontVariationSettings: '"FILL" 1' }}>
              admin_panel_settings
            </span>
          </div>
          <div className={styles.titleGroup}>
            <h1 className={styles.title}>เข้าสู่ระบบสำหรับผู้ดูแลระบบ</h1>
            <p className={styles.subtitle}>Maintenance Pro - Facility Management</p>
          </div>
        </header>

        {/* SSO Login Button */}
        <button 
          type="button" 
          className={styles.ssoButton} 
          onClick={handleSSOLogin}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '24px' }}>
            security
          </span>
          เข้าสู่ระบบด้วย Authentik SSO
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', margin: '0 0' }}>
          <hr style={{ flex: 1, border: 'none', borderTop: '1px solid var(--color-outline-variant)' }} />
          <span style={{ fontSize: '11px', color: 'var(--color-outline)' }}>หรือ เข้าสู่ระบบแบบเดิม</span>
          <hr style={{ flex: 1, border: 'none', borderTop: '1px solid var(--color-outline-variant)' }} />
        </div>

        {/* Form Section */}
        <form className={styles.form} onSubmit={handleSubmit}>
          {/* Username Input Group */}
          <div className={styles.fieldGroup}>
            <label className={styles.label} htmlFor="username">ชื่อผู้ใช้งาน</label>
            <div className={styles.inputWithIcon}>
              <span className={`material-symbols-outlined ${styles.prefixIcon}`}>person</span>
              <input 
                className={styles.input} 
                id="username" 
                name="username" 
                placeholder="กรอกชื่อผู้ใช้งาน" 
                required 
                type="text" 
              />
            </div>
          </div>

          {/* Password Input Group */}
          <div className={styles.fieldGroup}>
            <div className={styles.labelRow}>
              <label className={styles.label} htmlFor="password">รหัสผ่าน</label>
              <a className={styles.forgotLink} href="#">ลืมรหัสผ่าน?</a>
            </div>
            <div className={styles.inputWithIcon}>
              <span className={`material-symbols-outlined ${styles.prefixIcon}`}>lock</span>
              <input 
                className={styles.input} 
                id="password" 
                name="password" 
                placeholder="••••••••" 
                required 
                type="password" 
                style={{ paddingRight: '44px' }}
              />
              <button className={styles.visibilityButton} type="button">
                <span className="material-symbols-outlined">visibility</span>
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button className={styles.submitButton} type="submit">
            เข้าสู่ระบบ
          </button>
        </form>

        {/* Footer */}
        <footer className={styles.footer}>
          <p className={styles.footerText}>
            พบปัญหาในการเข้าใช้งาน? <a className={styles.supportLink} href="#">ติดต่อฝ่ายสนับสนุน</a>
          </p>
        </footer>
      </main>
    </div>
  );
};

export default AdminLogin;
