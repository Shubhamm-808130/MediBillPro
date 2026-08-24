import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { Activity, Lock, User, AlertCircle, Building2, UserCheck, MapPin, HelpCircle, ShieldAlert } from 'lucide-react';
import './Login.css';

interface LoginProps {
  onLoginSuccess: () => void;
}

type AuthView = 'login' | 'setup' | 'forgot_username' | 'forgot_reset';

export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const { settings } = useApp();
  const [isSetup, setIsSetup] = useState<boolean | null>(null);
  const [currentView, setCurrentView] = useState<AuthView>('login');
  
  // Login Form State
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  
  // Setup Form State
  const [pharmacyName, setPharmacyName] = useState('');
  const [pharmacyAddress, setPharmacyAddress] = useState('');
  const [gstin, setGstin] = useState('');
  const [dlNo, setDlNo] = useState('');
  const [adminName, setAdminName] = useState('');
  const [setupQuestion, setSetupQuestion] = useState('What is your pet name?');
  const [setupAnswer, setSetupAnswer] = useState('');

  // Forgot Password Flow State
  const [forgotUsername, setForgotUsername] = useState('');
  const [forgotQuestion, setForgotQuestion] = useState('');
  const [forgotAnswer, setForgotAnswer] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const usernameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const checkSetupStatus = async () => {
      try {
        const res = await fetch('http://localhost:3001/api/auth/setup-status');
        const data = await res.json();
        setIsSetup(data.isSetupComplete);
        if (data.isSetupComplete === false) {
          setCurrentView('setup');
        } else {
          setCurrentView('login');
        }
      } catch (e) {
        setIsSetup(true); // Fallback to login if connection fails
        setCurrentView('login');
      }
    };
    checkSetupStatus();
  }, []);

  useEffect(() => {
    if (currentView === 'login') {
      usernameRef.current?.focus();
    }
  }, [currentView]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    try {
      const res = await fetch('http://localhost:3001/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });

      const data = await res.json();

      if (res.ok && data.success) {
        localStorage.setItem('medibill_auth', 'true');
        localStorage.setItem('medibill_token', data.token);
        localStorage.setItem('medibill_login_time', new Date().toISOString());
        onLoginSuccess();
      } else {
        setError(data.error || 'Invalid username or password. Please try again.');
      }
    } catch (err) {
      setError('Could not connect to authentication server. Make sure the backend is running.');
    }
  };

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!pharmacyName || !adminName || !username || !password || !setupAnswer) {
      setError('Please fill in all required fields marked with *');
      return;
    }

    try {
      const res = await fetch('http://localhost:3001/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pharmacyName,
          pharmacyAddress,
          gstin,
          dlNo,
          adminName,
          adminUsername: username,
          adminPassword: password,
          securityQuestion: setupQuestion,
          securityAnswer: setupAnswer
        })
      });

      const data = await res.json();

      if (res.ok && data.success) {
        localStorage.setItem('medibill_auth', 'true');
        localStorage.setItem('medibill_token', data.token);
        localStorage.setItem('medibill_login_time', new Date().toISOString());
        onLoginSuccess();
      } else {
        setError(data.error || 'Failed to complete registration setup.');
      }
    } catch (err) {
      setError('Could not connect to configuration server.');
    }
  };

  const handleRequestQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!forgotUsername) {
      setError('Please enter your administrator username.');
      return;
    }

    try {
      const res = await fetch('http://localhost:3001/api/auth/forgot-password/get-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: forgotUsername })
      });

      const data = await res.json();

      if (res.ok && data.question) {
        setForgotQuestion(data.question);
        setCurrentView('forgot_reset');
      } else {
        setError(data.error || 'Username not found inside store logs.');
      }
    } catch (err) {
      setError('Connection to security server failed.');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!forgotAnswer || !newPassword) {
      setError('Please answer the security question and define a new password.');
      return;
    }

    try {
      const res = await fetch('http://localhost:3001/api/auth/forgot-password/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: forgotUsername,
          answer: forgotAnswer,
          newPassword: newPassword
        })
      });

      const data = await res.json();

      if (res.ok) {
        setSuccessMsg('Password reset successfully! Please sign in using your new credentials.');
        setCurrentView('login');
        setPassword('');
        setUsername(forgotUsername);
        setForgotAnswer('');
        setNewPassword('');
      } else {
        setError(data.error || 'Security verification failed. Incorrect answer.');
      }
    } catch (err) {
      setError('Server communication failed.');
    }
  };

  if (isSetup === null) {
    return (
      <div className="login-container" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <div style={{ color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '15px' }}>
          <Activity size={32} className="animate-pulse text-indigo" />
          <span>Verifying Database Setup Status...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="login-container">
      <div className="login-backdrop-glows">
        <div className="glow-blob glow-blue"></div>
        <div className="glow-blob glow-purple"></div>
      </div>

      <div className="login-card glass-panel animate-scale-in" style={{ maxWidth: currentView === 'setup' ? '580px' : '420px' }}>
        <div className="login-header">
          <div className="login-logo-container">
            <Activity size={28} className="login-logo" />
          </div>
          <h2>
            {currentView === 'setup' 
              ? 'Welcome to MediBill Pharmacy Pro' 
              : (settings.pharmacyName || 'MediBill Pharmacy')}
          </h2>
          <p className="login-subtitle">
            {currentView === 'setup' && 'First-Time Administrator Registration Console'}
            {currentView === 'login' && 'Dashboard Administration Console'}
            {currentView === 'forgot_username' && 'Credentials Security Recovery'}
            {currentView === 'forgot_reset' && 'Security Verification Challenge'}
          </p>
        </div>

        {error && (
          <div className="login-error-alert animate-fade-in" style={{ marginBottom: '16px' }}>
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="login-error-alert animate-fade-in" style={{ marginBottom: '16px', background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16, 185, 129, 0.2)', color: 'var(--accent-emerald)' }}>
            <ShieldAlert size={16} />
            <span>{successMsg}</span>
          </div>
        )}

        {currentView === 'setup' && (
          /* First-Time Signup Setup Form */
          <form onSubmit={handleSetupSubmit} className="login-form" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ background: 'rgba(99, 102, 241, 0.05)', padding: '10px 14px', borderRadius: '4px', border: '1px solid rgba(99, 102, 241, 0.15)', fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
              👋 Create your primary store configuration and administrator account to initiate database tables.
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label className="input-label">Pharmacy Name *</label>
                <div className="login-input-wrapper">
                  <Building2 size={15} className="login-input-icon" />
                  <input 
                    type="text" 
                    className="input-field pad-login-search" 
                    placeholder="e.g. Aarogyam Pharmacy" 
                    required
                    value={pharmacyName}
                    onChange={(e) => setPharmacyName(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="input-label">Pharmacy Address</label>
                <div className="login-input-wrapper">
                  <MapPin size={15} className="login-input-icon" />
                  <input 
                    type="text" 
                    className="input-field pad-login-search" 
                    placeholder="e.g. Sector 12, Delhi"
                    value={pharmacyAddress}
                    onChange={(e) => setPharmacyAddress(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label className="input-label">GSTIN Identification</label>
                <input 
                  type="text" 
                  className="input-field" 
                  placeholder="15-digit GSTIN (optional)"
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="input-label">Drug License No (DL No)</label>
                <input 
                  type="text" 
                  className="input-field" 
                  placeholder="e.g. DL-12345/20B (optional)"
                  value={dlNo}
                  onChange={(e) => setDlNo(e.target.value)}
                />
              </div>
            </div>

            <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '4px 0' }} />

            <div className="form-group">
              <label className="input-label">Pharmacist Full Name *</label>
              <div className="login-input-wrapper">
                <UserCheck size={15} className="login-input-icon" />
                <input 
                  type="text" 
                  className="input-field pad-login-search" 
                  placeholder="e.g. Shubham Yadav"
                  required
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label className="input-label">Admin Username *</label>
                <div className="login-input-wrapper">
                  <User size={15} className="login-input-icon" />
                  <input 
                    type="text" 
                    className="input-field pad-login-search" 
                    placeholder="Login username"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="input-label">Admin Password *</label>
                <div className="login-input-wrapper">
                  <Lock size={15} className="login-input-icon" />
                  <input 
                    type="password" 
                    className="input-field pad-login-search" 
                    placeholder="Login password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '4px 0' }} />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label className="input-label">Security Question *</label>
                <select 
                  className="input-field"
                  value={setupQuestion}
                  onChange={(e) => setSetupQuestion(e.target.value)}
                  style={{ height: '38px' }}
                >
                  <option value="What is your pet name?">What is your pet name?</option>
                  <option value="What was your first school name?">What was your first school name?</option>
                  <option value="In which city were you born?">In which city were you born?</option>
                  <option value="What is your mother maiden name?">What is your mother maiden name?</option>
                </select>
              </div>

              <div className="form-group">
                <label className="input-label">Security Answer *</label>
                <div className="login-input-wrapper">
                  <HelpCircle size={15} className="login-input-icon" />
                  <input 
                    type="text" 
                    className="input-field pad-login-search" 
                    placeholder="Your private answer"
                    required
                    value={setupAnswer}
                    onChange={(e) => setSetupAnswer(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <button type="submit" className="btn btn-primary login-submit-btn" style={{ marginTop: '10px' }}>
              Register & Launch Software
            </button>
          </form>
        )}

        {currentView === 'login' && (
          /* Normal Sign-In Form */
          <form onSubmit={handleLoginSubmit} className="login-form">
            <div className="form-group">
              <label className="input-label">Username</label>
              <div className="login-input-wrapper">
                <User size={16} className="login-input-icon" />
                <input 
                  ref={usernameRef}
                  type="text" 
                  className="input-field pad-login-search" 
                  placeholder="Enter username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group" style={{ marginTop: '16px', position: 'relative' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="input-label" style={{ margin: 0 }}>Password</label>
                <span 
                  onClick={() => {
                    setError('');
                    setSuccessMsg('');
                    setCurrentView('forgot_username');
                  }}
                  style={{ fontSize: '11px', color: 'var(--accent-indigo)', cursor: 'pointer', fontWeight: 600 }}
                >
                  Forgot Password?
                </span>
              </div>
              <div className="login-input-wrapper" style={{ marginTop: '6px' }}>
                <Lock size={16} className="login-input-icon" />
                <input 
                  type="password" 
                  className="input-field pad-login-search" 
                  placeholder="Enter password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary login-submit-btn">
              Sign In to Console
            </button>
          </form>
        )}

        {currentView === 'forgot_username' && (
          /* Forgot Password: Step 1 Enter Username */
          <form onSubmit={handleRequestQuestion} className="login-form" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: 0 }}>
              Enter your administration username to retrieve your security challenge question.
            </p>
            <div className="form-group">
              <label className="input-label">Admin Username</label>
              <div className="login-input-wrapper">
                <User size={16} className="login-input-icon" />
                <input 
                  type="text" 
                  className="input-field pad-login-search" 
                  placeholder="e.g. Shubham"
                  required
                  value={forgotUsername}
                  onChange={(e) => setForgotUsername(e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
              <button 
                type="button" 
                className="btn btn-secondary" 
                style={{ flex: 1 }}
                onClick={() => {
                  setError('');
                  setCurrentView('login');
                }}
              >
                Back
              </button>
              <button type="submit" className="btn btn-primary" style={{ flex: 1.5 }}>
                Verify Username
              </button>
            </div>
          </form>
        )}

        {currentView === 'forgot_reset' && (
          /* Forgot Password: Step 2 Answer Question & Reset */
          <form onSubmit={handleResetPassword} className="login-form" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ background: 'rgba(99, 102, 241, 0.05)', padding: '10px 14px', borderRadius: '4px', border: '1px solid rgba(99, 102, 241, 0.15)', fontSize: '12px', color: 'var(--text-secondary)' }}>
              🔒 <strong>Security Challenge:</strong> Please answer the question to set a new password.
            </div>

            <div className="form-group">
              <label className="input-label" style={{ color: 'var(--accent-indigo)', fontWeight: 'bold' }}>{forgotQuestion}</label>
              <div className="login-input-wrapper" style={{ marginTop: '6px' }}>
                <HelpCircle size={16} className="login-input-icon" />
                <input 
                  type="text" 
                  className="input-field pad-login-search" 
                  placeholder="Type your security answer"
                  required
                  value={forgotAnswer}
                  onChange={(e) => setForgotAnswer(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="input-label">New Password</label>
              <div className="login-input-wrapper">
                <Lock size={16} className="login-input-icon" />
                <input 
                  type="password" 
                  className="input-field pad-login-search" 
                  placeholder="Define new password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
              <button 
                type="button" 
                className="btn btn-secondary" 
                style={{ flex: 1 }}
                onClick={() => {
                  setError('');
                  setCurrentView('login');
                }}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" style={{ flex: 1.5 }}>
                Reset & Apply
              </button>
            </div>
          </form>
        )}

        <div className="login-footer">
          <span>Protected by MediBill Pharmacy Security Engine</span>
        </div>
      </div>
    </div>
  );
};
