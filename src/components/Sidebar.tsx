import React from 'react';
import { useApp } from '../context/AppContext';
import { 
  LayoutDashboard, 
  Receipt, 
  Package, 
  Users, 
  BarChart3, 
  Activity,
  LogOut,
  BookOpen,
  Sun,
  Moon,
  Database,
  Sliders
} from 'lucide-react';
import './Sidebar.css';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
  onProfileClick: () => void;
  onBackupClick: () => void;
  onSettingsClick: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, onLogout, onProfileClick, onBackupClick, onSettingsClick }) => {
  const { settings, theme, toggleTheme } = useApp();

  const getInitials = (name: string) => {
    if (!name) return 'AD';
    return name
      .split(' ')
      .map((n) => n[0])
      .filter(Boolean)
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };



  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'billing', label: 'Billing & Invoice', icon: Receipt },
    { id: 'stock', label: 'Stock & Inventory', icon: Package },
    { id: 'patients', label: 'Patient Registry', icon: Users },
    { id: 'reports', label: 'Reports & Profit', icon: BarChart3 },
    { id: 'guidelines', label: 'User Guide', icon: BookOpen },
  ];

  return (
    <aside className="sidebar-container glass-panel">
      <div className="sidebar-brand">
        <div className="brand-logo-container">
          <Activity size={24} className="brand-logo" />
        </div>
        <div className="brand-info">
          <h2>MediBill</h2>
          <span className="brand-badge badge badge-indigo">PRO</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        {menuItems.map((item) => {
          const IconComponent = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
            >
              <IconComponent size={20} className="nav-icon" />
              <span>{item.label}</span>
              {isActive && <div className="active-indicator" />}
            </button>
          );
        })}
        <button
          onClick={toggleTheme}
          className="sidebar-nav-item"
          title={theme === 'dark' ? "Switch to Light Mode" : "Switch to Dark Mode"}
          style={{ marginTop: '4px' }}
        >
          {theme === 'dark' ? <Sun size={20} className="nav-icon" style={{ color: 'var(--accent-amber)' }} /> : <Moon size={20} className="nav-icon" style={{ color: 'var(--accent-indigo)' }} />}
          <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
        </button>
        <button
          onClick={onBackupClick}
          className="sidebar-nav-item"
          title="Open Database Backup Console"
          style={{ marginTop: '4px' }}
        >
          <Database size={20} className="nav-icon" style={{ color: 'var(--accent-teal)' }} />
          <span>Database Backup</span>
        </button>
        <button
          onClick={onSettingsClick}
          className="sidebar-nav-item"
          title="Open Store Settings Console"
          style={{ marginTop: '4px' }}
        >
          <Sliders size={20} className="nav-icon" style={{ color: 'var(--accent-purple)' }} />
          <span>Store Settings</span>
        </button>
      </nav>

      <div className="sidebar-footer">
        <button 
          className="theme-toggle-btn btn btn-rose" 
          onClick={onLogout} 
          style={{ width: '100%', marginBottom: '16px', justifyContent: 'flex-start', gap: '10px' }}
        >
          <LogOut size={15} />
          <span>Log Out</span>
        </button>
        <div className="user-profile" onClick={onProfileClick} style={{ cursor: 'pointer' }}>
          <div className="avatar" style={{ overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {settings.adminPhoto ? (
              <img src={settings.adminPhoto} alt="Admin" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              getInitials(settings.adminName)
            )}
          </div>
          <div className="user-details">
            <h4>{settings.adminName}</h4>
            <p>Pharmacist Portal</p>
          </div>
        </div>
      </div>
    </aside>
  );
};
