import { useState, useEffect } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './views/Dashboard';
import { Billing } from './views/Billing';
import { Stock } from './views/Stock';
import { Patients } from './views/Patients';
import { Reports } from './views/Reports';
import { Guidelines } from './views/Guidelines';
import { Login } from './views/Login';
import { Modal } from './components/Modal';
import { Download, Eye, EyeOff } from 'lucide-react';
import './App.css';

function AppContent() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [viewInvoiceId, setViewInvoiceId] = useState<string | null>(null);
  const [showProfile, setShowProfile] = useState(false);
  const [stockTabFilter, setStockTabFilter] = useState<'All' | 'Low' | 'Expiring'>('All');
  const { isAuthenticated, setIsAuthenticated, loading, settings, updateSettings } = useApp();

  const handleSetActiveTab = (tab: string) => {
    setActiveTab(tab);
    setStockTabFilter('All');
  };

  // Store Settings Modal states
  const [showSettings, setShowSettings] = useState(false);
  const [pharmacyName, setPharmacyName] = useState(settings.pharmacyName || '');
  const [gstin, setGstin] = useState(settings.gstin || '');
  const [dlNo, setDlNo] = useState(settings.dlNo || '');
  const [taxRate, setTaxRate] = useState(settings.taxRate || 12.0);
  const [adminName, setAdminName] = useState(settings.adminName || 'Admin Operator');
  const [adminLicense, setAdminLicense] = useState(settings.adminLicense || '#PR-2026-9812');
  const [adminPhoto, setAdminPhoto] = useState(settings.adminPhoto || '');
  const [adminUsername, setAdminUsername] = useState(settings.adminUsername || 'admin');
  const [adminPassword, setAdminPassword] = useState(settings.adminPassword || 'admin');
  const [pharmacyAddress, setPharmacyAddress] = useState(settings.pharmacyAddress || '');
  const [securityQuestion, setSecurityQuestion] = useState(settings.securityQuestion || 'What is your pet name?');
  const [securityAnswer, setSecurityAnswer] = useState(settings.securityAnswer || 'bunny');
  const [showAnswer, setShowAnswer] = useState(false);

  // Database Backup Modal states
  const [showBackup, setShowBackup] = useState(false);
  const [backupStartDate, setBackupStartDate] = useState('');
  const [backupEndDate, setBackupEndDate] = useState('');

  // Sync settings when context loaded
  useEffect(() => {
    if (settings) {
      setPharmacyName(settings.pharmacyName || '');
      setGstin(settings.gstin || '');
      setDlNo(settings.dlNo || '');
      setTaxRate(settings.taxRate || 12.0);
      setAdminName(settings.adminName || 'Admin Operator');
      setAdminLicense(settings.adminLicense || '#PR-2026-9812');
      setAdminPhoto(settings.adminPhoto || '');
      setAdminUsername(settings.adminUsername || 'admin');
      setAdminPassword(settings.adminPassword || 'admin');
      setPharmacyAddress(settings.pharmacyAddress || '');
      setSecurityQuestion(settings.securityQuestion || 'What is your pet name?');
      setSecurityAnswer(settings.securityAnswer || 'bunny');
    }
  }, [settings]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings({
      pharmacyName,
      gstin,
      dlNo,
      taxRate,
      adminName,
      adminLicense,
      adminPhoto,
      adminUsername,
      adminPassword,
      pharmacyAddress,
      securityQuestion,
      securityAnswer
    });
    setShowSettings(false);
  };

  const handleBackup = async (full: boolean = true) => {
    try {
      const token = localStorage.getItem('medibill_token');
      let url = 'http://localhost:3001/api/settings/backup';
      
      if (!full) {
        if (!backupStartDate || !backupEndDate) {
          alert('Please select both Start Date and End Date.');
          return;
        }
        url += `?startDate=${backupStartDate}&endDate=${backupEndDate}`;
      }
      
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.status === 401) {
        alert('Session expired. Please log in again.');
        return;
      }
      const blob = await res.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      if (full) {
        a.download = `medibill_backup_full_${new Date().toISOString().split('T')[0]}.sqlite`;
      } else {
        a.download = `medibill_backup_${backupStartDate}_to_${backupEndDate}.sqlite`;
      }
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(downloadUrl);
      setShowBackup(false);
    } catch (e) {
      alert('Failed to generate database backup.');
    }
  };

  const getInitials = (name: string) => {
    if (!name) return 'AD';
    return name
      .split(' ')
      .map((n) => n[0])
      .filter(Boolean)
      .join('')
      .toUpperCase();
  };

  const getFormattedLoginTime = () => {
    const timeStr = localStorage.getItem('medibill_login_time');
    if (!timeStr) return 'Active Shift';
    const d = new Date(timeStr);
    const formattedTime = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd}-${mm}-${yyyy}, ${formattedTime}`;
  };

  const renderActiveView = () => {
    if (viewInvoiceId) {
      return <Billing preSelectedInvoiceId={viewInvoiceId} clearPreSelectedInvoice={() => setViewInvoiceId(null)} />;
    }

    switch (activeTab) {
      case 'dashboard':
        return <Dashboard onNavigate={(tab, filterOrId) => {
          setActiveTab(tab);
          if (tab === 'stock') {
            setStockTabFilter((filterOrId as 'Low' | 'Expiring') || 'All');
          } else if (tab === 'billing' && filterOrId) {
            setViewInvoiceId(filterOrId);
          }
        }} />;
      case 'billing':
        return <Billing />;
      case 'stock':
        return <Stock initialFilter={stockTabFilter} onClearFilter={() => setStockTabFilter('All')} />;
      case 'patients':
        return <Patients />;
      case 'reports':
        return <Reports />;
      case 'guidelines':
        return <Guidelines />;
      default:
        return (
          <div className="empty-state">
            <h3>Module Not Found</h3>
            <p>Please choose a valid module from the navigation bar.</p>
          </div>
        );
    }
  };

  if (loading) {
    return <div style={{ background: 'var(--bg-primary)', height: '100vh', width: '100vw' }}></div>;
  }

  if (!isAuthenticated) {
    return <Login onLoginSuccess={() => setIsAuthenticated(true)} />;
  }

  return (
    <div className="app-container">
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={handleSetActiveTab} 
        onLogout={async () => {
          const token = localStorage.getItem('medibill_token');
          try {
            await fetch('http://localhost:3001/api/auth/logout', {
              method: 'POST',
              headers: { 'Authorization': `Bearer ${token}` }
            });
          } catch (e) {}
          localStorage.removeItem('medibill_auth');
          localStorage.removeItem('medibill_token');
          setIsAuthenticated(false);
        }}
        onProfileClick={() => setShowProfile(true)}
        onBackupClick={() => setShowBackup(true)}
        onSettingsClick={() => setShowSettings(true)}
      />
      <main className="main-content">
        {renderActiveView()}
      </main>

      {/* Root level Profile Modal */}
      <Modal isOpen={showProfile} onClose={() => setShowProfile(false)} title="Pharmacist Profile Console">
        <div className="profile-console-modal" style={{ display: 'flex', flexDirection: 'column', gap: '16px', color: 'var(--text-primary)' }}>
          <div className="profile-header-details" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div className="avatar" style={{ width: '60px', height: '60px', borderRadius: '50%', fontSize: '20px', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', color: 'var(--accent-indigo)', overflow: 'hidden' }}>
              {settings.adminPhoto ? (
                <img src={settings.adminPhoto} alt="Admin" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                getInitials(settings.adminName)
              )}
            </div>
            <div>
              <h3 style={{ fontSize: '18px', fontWeight: '600' }}>{settings.adminName}</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>Pharmacist License: {settings.adminLicense}</p>
            </div>
          </div>
          <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)' }} />
          <div className="profile-details-grid" style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Pharmacy Name:</span>
              <strong>{settings.pharmacyName}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Drug License No:</span>
              <strong>{settings.dlNo}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>GSTIN Identifier:</span>
              <strong>{settings.gstin}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>System Shift Status:</span>
              <span className="badge badge-emerald">Active Counter</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Session Login Time:</span>
              <strong>{getFormattedLoginTime()}</strong>
            </div>
          </div>
          <button className="btn btn-primary" onClick={() => setShowProfile(false)} style={{ marginTop: '10px', width: '100%' }}>
            Close Profile
          </button>
        </div>
      </Modal>

      {/* Root level Store Settings Modal */}
      <Modal 
        isOpen={showSettings} 
        onClose={() => setShowSettings(false)}
        title="Configure Store Settings"
      >
        <form onSubmit={handleSaveSettings} className="patient-form">
          <div className="form-group">
            <label className="input-label">Pharmacy Name</label>
            <input 
              type="text" 
              className="input-field" 
              required
              value={pharmacyName}
              onChange={(e) => setPharmacyName(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="input-label">Pharmacy Address</label>
            <input 
              type="text" 
              className="input-field" 
              required
              placeholder="e.g. 12, Main Bazar, New Delhi"
              value={pharmacyAddress}
              onChange={(e) => setPharmacyAddress(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="input-label">GSTIN Identification</label>
            <input 
              type="text" 
              className="input-field" 
              required
              value={gstin}
              onChange={(e) => setGstin(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="input-label">Drug License Numbers (D.L. No.)</label>
            <input 
              type="text" 
              className="input-field" 
              required
              value={dlNo}
              onChange={(e) => setDlNo(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="input-label">Default GST Tax Rate (%)</label>
            <input 
              type="number" 
              className="input-field" 
              required
              step="0.1"
              value={taxRate}
              onChange={(e) => setTaxRate(parseFloat(e.target.value) || 0)}
            />
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '15px 0' }} />
          <h4 style={{ fontSize: '13px', fontWeight: '600', marginBottom: '10px', color: 'var(--text-secondary)' }}>Pharmacist / Admin Profile</h4>

          <div className="form-group">
            <label className="input-label">Pharmacist Name</label>
            <input 
              type="text" 
              className="input-field" 
              required
              placeholder="e.g. Dr. Aman Verma"
              value={adminName}
              onChange={(e) => setAdminName(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="input-label">Pharmacist License ID</label>
            <input 
              type="text" 
              className="input-field" 
              required
              placeholder="e.g. #PR-2026-9812"
              value={adminLicense}
              onChange={(e) => setAdminLicense(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="input-label">Upload Profile Photo</label>
            <input 
              type="file" 
              className="input-field" 
              accept="image/*"
              style={{ padding: '8px' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  const reader = new FileReader();
                  reader.onloadend = () => {
                    setAdminPhoto(reader.result as string);
                  };
                  reader.readAsDataURL(file);
                }
              }}
            />
            {adminPhoto && (
              <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <img src={adminPhoto} alt="Preview" style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--border-color)' }} />
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setAdminPhoto('')}
                  style={{ fontSize: '11px', padding: '4px 8px', color: 'var(--accent-rose)' }}
                >
                  Remove Photo
                </button>
              </div>
            )}
            <small style={{ color: 'var(--text-muted)', fontSize: '11px', marginTop: '4px', display: 'block' }}>Upload an image file from your device storage.</small>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '15px 0' }} />
          <h4 style={{ fontSize: '13px', fontWeight: '600', marginBottom: '10px', color: 'var(--text-secondary)' }}>Console Credentials</h4>

          <div className="form-group">
            <label className="input-label">Change Username</label>
            <input 
              type="text" 
              className="input-field" 
              required
              placeholder="e.g. admin"
              value={adminUsername}
              onChange={(e) => setAdminUsername(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="input-label">Change Password</label>
            <input 
              type="password" 
              className="input-field" 
              required
              placeholder="Enter new password"
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
            />
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '15px 0' }} />
          <h4 style={{ fontSize: '13px', fontWeight: '600', marginBottom: '10px', color: 'var(--text-secondary)' }}>Security Recovery Password</h4>

          <div className="form-group">
            <label className="input-label">Security Question</label>
            <select 
              className="input-field"
              value={securityQuestion}
              onChange={(e) => setSecurityQuestion(e.target.value)}
              style={{ height: '38px' }}
            >
              <option value="What is your pet name?">What is your pet name?</option>
              <option value="What was your first school name?">What was your first school name?</option>
              <option value="In which city were you born?">In which city were you born?</option>
              <option value="What is your mother maiden name?">What is your mother maiden name?</option>
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: '10px' }}>
            <label className="input-label">Security Answer</label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input 
                type={showAnswer ? "text" : "password"} 
                className="input-field" 
                style={{ paddingRight: '40px', width: '100%' }}
                placeholder="Type your answer"
                value={securityAnswer}
                onChange={(e) => setSecurityAnswer(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowAnswer(!showAnswer)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: 0,
                  display: 'flex',
                  alignItems: 'center'
                }}
              >
                {showAnswer ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '20px' }}>
            Save & Apply Settings
          </button>
        </form>
      </Modal>

      {/* Root level Database Backup Modal */}
      <Modal
        isOpen={showBackup}
        onClose={() => setShowBackup(false)}
        title="Database Backup Console"
      >
        <div style={{ color: 'var(--text-primary)', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0 }}>
            Choose whether to backup the entire pharmacy database or generate a partial backup for a specific date range.
          </p>

          <div style={{ background: 'rgba(255,255,255,0.01)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <h4 style={{ fontSize: '14px', margin: 0 }}>Option 1: Complete Store Backup</h4>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0 }}>
              Downloads all tables, inventory records, settings, and entire history of invoices.
            </p>
            <button 
              className="btn btn-primary" 
              onClick={() => handleBackup(true)}
              style={{ marginTop: '8px', alignSelf: 'flex-start' }}
            >
              <Download size={14} style={{ marginRight: '6px' }} /> Download Full Backup (.sqlite)
            </button>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.01)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h4 style={{ fontSize: '14px', margin: 0 }}>Option 2: Filtered Date-Range Backup</h4>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0 }}>
              Downloads settings and stock inventory, but filters sales invoices within the selected date range.
            </p>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label className="input-label" style={{ fontSize: '11px' }}>Start Date</label>
                <input 
                  type="date" 
                  className="input-field" 
                  value={backupStartDate} 
                  onChange={(e) => setBackupStartDate(e.target.value)} 
                />
              </div>
              <div className="form-group">
                <label className="input-label" style={{ fontSize: '11px' }}>End Date</label>
                <input 
                  type="date" 
                  className="input-field" 
                  value={backupEndDate} 
                  onChange={(e) => setBackupEndDate(e.target.value)} 
                />
              </div>
            </div>

            <button 
              className="btn btn-indigo" 
              onClick={() => handleBackup(false)}
              disabled={!backupStartDate || !backupEndDate}
              style={{ alignSelf: 'flex-start', marginTop: '12px' }}
            >
              <Download size={14} style={{ marginRight: '6px' }} /> Download Date-Range Backup (.sqlite)
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
