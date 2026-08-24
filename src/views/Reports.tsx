import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { LineChart, BarChart } from '../components/AnalyticsCharts';
import { Modal } from '../components/Modal';
import { 
  Download, 
  TrendingUp, 
  Briefcase, 
  Scale, 
  ShoppingCart
} from 'lucide-react';
import './Reports.css';

export const Reports: React.FC = () => {
  const { invoices, inventory, patients } = useApp();
  const [dateFilter, setDateFilter] = useState<'All' | 'Month' | 'Week'>('All');
  const [selectedCardDetail, setSelectedCardDetail] = useState<'revenue' | 'cogs' | 'profit' | 'ticket' | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [showNewPatientsModal, setShowNewPatientsModal] = useState<boolean>(false);
  const dateInputRef = React.useRef<HTMLInputElement>(null);

  // 1. Memoized Date Filter
  const filteredInvoices = React.useMemo(() => {
    return invoices.filter(inv => {
      if (selectedDate) {
        return inv.date.startsWith(selectedDate);
      }
      if (dateFilter === 'All') return true;
      const invDate = new Date(inv.date.split(' ')[0]);
      const now = new Date();
      if (dateFilter === 'Month') {
        const oneMonthAgo = new Date();
        oneMonthAgo.setMonth(now.getMonth() - 1);
        return invDate >= oneMonthAgo;
      }
      if (dateFilter === 'Week') {
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(now.getDate() - 7);
        return invDate >= oneWeekAgo;
      }
      return true;
    });
  }, [invoices, dateFilter, selectedDate]);

  // 2. Memoized Financial Totals
  const { grossRevenue, cogs, netProfit, avgOrderValue } = React.useMemo(() => {
    const gross = filteredInvoices.reduce((sum, inv) => sum + inv.total, 0);
    
    let totalCogs = 0;
    filteredInvoices.forEach(inv => {
      inv.items.forEach(soldItem => {
        const origItem = inventory.find(invItem => invItem.id === soldItem.itemId);
        const buyPrice = origItem ? origItem.purchasePrice : 0;
        totalCogs += buyPrice * soldItem.quantity;
      });
    });

    const profit = Math.max(0, gross - totalCogs);
    const avg = filteredInvoices.length > 0 ? (gross / filteredInvoices.length) : 0;

    return {
      grossRevenue: gross,
      cogs: totalCogs,
      netProfit: profit,
      avgOrderValue: avg
    };
  }, [filteredInvoices, inventory]);

  // 3. Memoized Line Chart daily range
  const daysRange = React.useMemo(() => {
    return Array.from({ length: 10 }).map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (9 - i));
      const dateStr = d.toISOString().split('T')[0];
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const val = invoices
        .filter(inv => inv.date.startsWith(dateStr))
        .reduce((sum, inv) => sum + inv.total, 0);

      return { label, value: val };
    });
  }, [invoices]);

  // 4. Memoized Bar Chart selling items
  const topSellingData = React.useMemo(() => {
    const itemsSoldMap: { [key: string]: number } = {};
    filteredInvoices.forEach(inv => {
      inv.items.forEach(item => {
        itemsSoldMap[item.itemName] = (itemsSoldMap[item.itemName] || 0) + item.quantity;
      });
    });
    return Object.entries(itemsSoldMap)
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [filteredInvoices]);

  // Pagination State for Invoices table
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  // Reset page when filters change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [dateFilter, selectedDate]);

  const totalPages = Math.ceil(filteredInvoices.length / itemsPerPage);
  const paginatedInvoices = React.useMemo(() => {
    return filteredInvoices.slice(
      (currentPage - 1) * itemsPerPage,
      currentPage * itemsPerPage
    );
  }, [filteredInvoices, currentPage]);

  const getCogsBreakdown = React.useMemo(() => {
    const itemsSoldMap: { [key: string]: { name: string; category: string; qty: number; buyPrice: number; totalCogs: number } } = {};
    filteredInvoices.forEach(inv => {
      inv.items.forEach(soldItem => {
        const origItem = inventory.find(invItem => invItem.id === soldItem.itemId);
        const buyPrice = origItem ? origItem.purchasePrice : 0;
        const total = buyPrice * soldItem.quantity;
        
        if (itemsSoldMap[soldItem.itemId]) {
          itemsSoldMap[soldItem.itemId].qty += soldItem.quantity;
          itemsSoldMap[soldItem.itemId].totalCogs += total;
        } else {
          itemsSoldMap[soldItem.itemId] = {
            name: soldItem.itemName,
            category: origItem ? origItem.category : 'N/A',
            qty: soldItem.quantity,
            buyPrice: buyPrice,
            totalCogs: total
          };
        }
      });
    });
    return Object.values(itemsSoldMap).sort((a, b) => b.totalCogs - a.totalCogs);
  }, [filteredInvoices, inventory]);

  const ticketStats = React.useMemo(() => {
    if (filteredInvoices.length === 0) return { min: 0, max: 0, cash: 0, upi: 0, cashAmount: 0, upiAmount: 0 };
    
    const totals = filteredInvoices.map(inv => inv.total);
    const minVal = Math.min(...totals);
    const maxVal = Math.max(...totals);
    
    let cashCount = 0;
    let upiCount = 0;
    let cashSum = 0;
    let upiSum = 0;
    filteredInvoices.forEach(inv => {
      if (inv.paymentMode.toLowerCase() === 'cash') {
        cashCount++;
        cashSum += inv.total;
      } else if (inv.paymentMode.toLowerCase() === 'upi') {
        upiCount++;
        upiSum += inv.total;
      }
    });
    
    return {
      min: minVal,
      max: maxVal,
      cash: cashCount,
      upi: upiCount,
      cashAmount: cashSum,
      upiAmount: upiSum
    };
  }, [filteredInvoices]);

  const newPatientsCount = React.useMemo(() => {
    if (!selectedDate) return 0;
    return patients.filter(p => p.createdAt && p.createdAt.startsWith(selectedDate)).length;
  }, [patients, selectedDate]);

  const newPatientsList = React.useMemo(() => {
    if (!selectedDate) return [];
    return patients.filter(p => p.createdAt && p.createdAt.startsWith(selectedDate));
  }, [patients, selectedDate]);

  // 4. Client-side CSV Exporters (very premium!)
  const exportToCSV = (type: 'sales' | 'inventory') => {
    let csvContent = "data:text/csv;charset=utf-8,";
    
    if (type === 'sales') {
      csvContent += "Invoice No,Patient Name,Date,Payment Mode,Subtotal,Discount,Tax,Total\n";
      invoices.forEach(inv => {
        csvContent += `${inv.invoiceNo},"${inv.patientName}",${inv.date},${inv.paymentMode},${inv.subtotal},${inv.discount},${inv.tax},${inv.total}\n`;
      });
    } else {
      csvContent += "Medicine Name,Generic Formula,Category,Location,Alert Threshold,Current Stock,Retail Price,Purchase Price\n";
      inventory.forEach(item => {
        csvContent += `"${item.name}","${item.genericName}",${item.category},${item.location},${item.threshold},${item.quantity},${item.price},${item.purchasePrice}\n`;
      });
    }

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${type}_report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="reports-view animate-fade-in">
      <div className="view-title-bar flex-between-header">
        <div>
          <h1>Financial Analytics & Reports</h1>
          <p className="subtitle">Audit revenue margins, compute Cost of Goods Sold (COGS), and export data sheets</p>
        </div>
        
        {/* Date Filter Tabs */}
        <div className="filter-tabs" style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button className={dateFilter === 'All' && !selectedDate ? 'active' : ''} onClick={() => { setDateFilter('All'); setSelectedDate(''); }}>Lifetime</button>
          <button className={dateFilter === 'Month' && !selectedDate ? 'active' : ''} onClick={() => { setDateFilter('Month'); setSelectedDate(''); }}>Last 30 Days</button>
          <button className={dateFilter === 'Week' && !selectedDate ? 'active' : ''} onClick={() => { setDateFilter('Week'); setSelectedDate(''); }}>Last 7 Days</button>
          
          <button 
            className={selectedDate ? 'active' : ''} 
            onClick={() => dateInputRef.current?.showPicker()}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            📅 {selectedDate ? selectedDate : 'Select Date'}
          </button>
          <input 
            ref={dateInputRef}
            type="date"
            style={{ opacity: 0, width: 0, height: 0, position: 'absolute', pointerEvents: 'none' }}
            value={selectedDate}
            onChange={(e) => {
              setSelectedDate(e.target.value);
              setDateFilter('All');
            }}
          />
        </div>
      </div>

      {/* Financial Metrics Row */}
      <div className="reports-stats-grid">
        <div className="stat-card glass-panel" onClick={() => setSelectedCardDetail('revenue')} title="Click to view Gross Revenue audit">
          <div className="stat-icon-wrapper pulse-blue">
            <TrendingUp size={22} className="text-indigo" />
          </div>
          <div className="stat-details">
            <span className="stat-label">Gross Revenue</span>
            <h3 className="stat-val">₹{grossRevenue.toFixed(2)}</h3>
            <span className="stat-sub">Before inventory cost deduction</span>
          </div>
        </div>

        <div className="stat-card glass-panel" onClick={() => setSelectedCardDetail('cogs')} title="Click to view COGS details">
          <div className="stat-icon-wrapper">
            <Briefcase size={22} className="text-muted" />
          </div>
          <div className="stat-details">
            <span className="stat-label">Cost of Goods (COGS)</span>
            <h3 className="stat-val">₹{cogs.toFixed(2)}</h3>
            <span className="stat-sub">Acquisition value of sold items</span>
          </div>
        </div>

        <div className="stat-card glass-panel" onClick={() => setSelectedCardDetail('profit')} title="Click to view profit calculations">
          <div className="stat-icon-wrapper pulse-emerald">
            <Scale size={22} className="text-emerald" />
          </div>
          <div className="stat-details">
            <span className="stat-label">Net Profit Margin</span>
            <h3 className="stat-val text-emerald">₹{netProfit.toFixed(2)}</h3>
            <span className="stat-sub">Estimating ₹{(grossRevenue > 0 ? (netProfit / grossRevenue) * 100 : 0).toFixed(1)}% margin</span>
          </div>
        </div>

        <div className="stat-card glass-panel" onClick={() => setSelectedCardDetail('ticket')} title="Click to view average ticket details">
          <div className="stat-icon-wrapper">
            <ShoppingCart size={22} className="text-teal" />
          </div>
          <div className="stat-details">
            <span className="stat-label">Avg Ticket Size</span>
            <h3 className="stat-val">₹{avgOrderValue.toFixed(2)}</h3>
            <span className="stat-sub">Across {filteredInvoices.length} checkouts</span>
          </div>
        </div>
      </div>

      {/* Analytics Visualization Panel */}
      <div className="reports-charts-row">
        <div className="chart-panel glass-panel">
          <div className="panel-header">
            <h3>Sales Trend Overview (Last 10 Days)</h3>
          </div>
          <div className="panel-body">
            <LineChart data={daysRange} height={220} strokeColor="#06b6d4" />
          </div>
        </div>

        <div className="chart-panel glass-panel">
          <div className="panel-header">
            <h3>Top 5 Selling Items (Units Sold)</h3>
          </div>
          <div className="panel-body">
            {topSellingData.length === 0 ? (
              <div className="empty-chart-msg">No item sales recorded for chart.</div>
            ) : (
              <BarChart data={topSellingData} height={220} barColor="#f59e0b" />
            )}
          </div>
        </div>
      </div>

      {/* Data Operations Row (CSV Downloads & Invoices List) */}
      <div className="data-operations-grid">
        {/* CSV Exporters Card */}
        <div className="exporters-card glass-panel">
          <div className="panel-header">
            <h3>Export Data Sheets</h3>
          </div>
          <div className="panel-body flex-column">
            <p className="exporter-desc">Download instant spreadsheet-compatible CSV records of your store database.</p>
            <div className="export-buttons-stack">
              <button className="btn btn-secondary flex-gap" onClick={() => exportToCSV('sales')}>
                <Download size={15} /> Export Sales Log (CSV)
              </button>
              <button className="btn btn-secondary flex-gap" onClick={() => exportToCSV('inventory')}>
                <Download size={15} /> Export Stock Status (CSV)
              </button>
            </div>
          </div>
        </div>

        {/* Full Invoices List */}
        <div className="invoices-log-card glass-panel">
          <div className="panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <h3>Consolidated Invoices Log</h3>
            <div style={{ display: 'flex', gap: '8px', fontSize: '11px', alignItems: 'center' }}>
              <span className="badge badge-indigo">💵 Cash: {ticketStats.cash} bills (₹{ticketStats.cashAmount.toFixed(2)})</span>
              <span className="badge badge-emerald">📱 UPI: {ticketStats.upi} bills (₹{ticketStats.upiAmount.toFixed(2)})</span>
              {selectedDate && (
                <span 
                  className="badge badge-indigo" 
                  style={{ cursor: 'pointer', border: '1px dashed var(--accent-indigo)' }}
                  onClick={() => setShowNewPatientsModal(true)}
                  title="Click to view new patients registered today"
                >
                  🆕 New Patients: {newPatientsCount} joined
                </span>
              )}
            </div>
          </div>
          <div className="panel-body">
            <div className="invoices-table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Invoice No</th>
                    <th>Patient</th>
                    <th>Checkout Date</th>
                    <th>Total Pay</th>
                    <th>Mode</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="table-empty-row">No invoice logs recorded.</td>
                    </tr>
                  ) : (
                    paginatedInvoices.map(inv => (
                      <tr key={inv.id}>
                        <td><strong className="invoice-highlight">{inv.invoiceNo}</strong></td>
                        <td>{inv.patientName}</td>
                        <td><span className="log-date">{inv.date}</span></td>
                        <td><strong>₹{inv.total.toFixed(2)}</strong></td>
                        <td><span className="badge badge-indigo">{inv.paymentMode}</span></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="pagination-bar" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '15px', marginTop: '15px' }}>
                <button 
                  className="btn btn-secondary" 
                  disabled={currentPage === 1} 
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  style={{ padding: '4px 10px', fontSize: '12px' }}
                >
                  Previous
                </button>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Page <strong>{currentPage}</strong> of {totalPages}
                </span>
                <button 
                  className="btn btn-secondary" 
                  disabled={currentPage === totalPages} 
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  style={{ padding: '4px 10px', fontSize: '12px' }}
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 1. Gross Revenue Modal */}
      <Modal 
        isOpen={selectedCardDetail === 'revenue'} 
        onClose={() => setSelectedCardDetail(null)} 
        title="Gross Revenue Audit"
      >
        <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '15px' }}>
          Showing all billing invoices within the selected date range ({dateFilter === 'All' ? 'Lifetime' : dateFilter === 'Month' ? 'Last 30 Days' : 'Last 7 Days'}).
        </p>
        <div style={{ maxHeight: '350px', overflowY: 'auto' }}>
          <table className="custom-table" style={{ width: '100%' }}>
            <thead>
              <tr>
                <th>Invoice No</th>
                <th>Patient</th>
                <th>Date</th>
                <th>Total Value</th>
              </tr>
            </thead>
            <tbody>
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={4} className="table-empty-row">No invoice records in this range.</td>
                </tr>
              ) : (
                filteredInvoices.map(inv => (
                  <tr key={inv.id}>
                    <td><strong className="invoice-highlight">{inv.invoiceNo}</strong></td>
                    <td>{inv.patientName}</td>
                    <td><span className="log-date">{inv.date}</span></td>
                    <td><strong>₹{inv.total.toFixed(2)}</strong></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-color)', paddingTop: '15px', alignItems: 'center' }}>
          <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Total Invoices: <strong>{filteredInvoices.length} bills</strong></span>
          <span style={{ fontSize: '14px' }}>Gross Sales: <strong style={{ color: 'var(--accent-indigo)', fontSize: '16px' }}>₹{grossRevenue.toFixed(2)}</strong></span>
        </div>
      </Modal>

      {/* 2. COGS Modal */}
      <Modal 
        isOpen={selectedCardDetail === 'cogs'} 
        onClose={() => setSelectedCardDetail(null)} 
        title="Cost of Goods Sold (COGS) Audit"
      >
        <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '15px' }}>
          Procurement cost of sold items, calculated as: <code>Purchase Price × Quantity Sold</code>.
        </p>
        <div style={{ maxHeight: '350px', overflowY: 'auto' }}>
          <table className="custom-table" style={{ width: '100%' }}>
            <thead>
              <tr>
                <th>Medicine Name</th>
                <th>Category</th>
                <th>Buy Price</th>
                <th>Qty Sold</th>
                <th>Total COGS</th>
              </tr>
            </thead>
            <tbody>
              {getCogsBreakdown.length === 0 ? (
                <tr>
                  <td colSpan={5} className="table-empty-row">No inventory items sold in this period.</td>
                </tr>
              ) : (
                getCogsBreakdown.map((item, idx) => (
                  <tr key={idx}>
                    <td><strong>{item.name}</strong></td>
                    <td><span className="badge badge-indigo">{item.category}</span></td>
                    <td>₹{item.buyPrice.toFixed(2)}</td>
                    <td>{item.qty} units</td>
                    <td><strong>₹{item.totalCogs.toFixed(2)}</strong></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-color)', paddingTop: '15px', alignItems: 'center' }}>
          <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Unique Items Sold: <strong>{getCogsBreakdown.length} products</strong></span>
          <span style={{ fontSize: '14px' }}>Total Inventory Cost: <strong style={{ color: 'var(--text-primary)', fontSize: '16px' }}>₹{cogs.toFixed(2)}</strong></span>
        </div>
      </Modal>

      {/* 3. Profit Margin Modal */}
      <Modal 
        isOpen={selectedCardDetail === 'profit'} 
        onClose={() => setSelectedCardDetail(null)} 
        title="Net Profit Margin Breakdown"
      >
        <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '20px' }}>
          Estimated gross margins after deducting inventory purchase costs from total revenue.
        </p>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '8px', border: '1px solid var(--border-color)', marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
            <span>Gross Revenue (Total Sales)</span>
            <strong style={{ color: 'var(--text-primary)' }}>+ ₹{grossRevenue.toFixed(2)}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
            <span>Cost of Goods Sold (COGS)</span>
            <strong style={{ color: 'var(--text-muted)' }}>- ₹{cogs.toFixed(2)}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '16px', paddingTop: '8px' }}>
            <span style={{ fontWeight: 'bold' }}>Net Profit Margin</span>
            <strong style={{ color: 'var(--accent-emerald)', fontSize: '18px' }}>₹{netProfit.toFixed(2)}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginTop: '5px' }}>
            <span>Margin Percentage</span>
            <span className="badge badge-emerald">{(grossRevenue > 0 ? (netProfit / grossRevenue) * 100 : 0).toFixed(2)}%</span>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '12px 16px', borderLeft: '4px solid var(--accent-indigo)', fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
          <strong>💡 Pharmacy Margin Tip:</strong> A healthy pharmacy net profit margin ranges between 15% and 25%. Standardize generic drug distribution to patients to optimize procurement margins and decrease Cost of Goods Sold.
        </div>
      </Modal>

      {/* 4. Avg Ticket Size Modal */}
      <Modal 
        isOpen={selectedCardDetail === 'ticket'} 
        onClose={() => setSelectedCardDetail(null)} 
        title="Average Ticket Size Analytics"
      >
        <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '15px' }}>
          Audit of checkout totals and ticket size distributions for the selected time range.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '20px' }}>
          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '8px', border: '1px solid var(--border-color)', textAlign: 'center' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>AVERAGE TICKET</span>
            <strong style={{ fontSize: '18px', color: 'var(--accent-indigo)' }}>₹{avgOrderValue.toFixed(2)}</strong>
          </div>
          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '8px', border: '1px solid var(--border-color)', textAlign: 'center' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>TOTAL CHECKOUTS</span>
            <strong style={{ fontSize: '18px', color: 'var(--text-primary)' }}>{filteredInvoices.length}</strong>
          </div>
          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '8px', border: '1px solid var(--border-color)', textAlign: 'center' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>MINIMUM TICKET</span>
            <strong style={{ fontSize: '18px', color: 'var(--text-secondary)' }}>₹{ticketStats.min.toFixed(2)}</strong>
          </div>
          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '8px', border: '1px solid var(--border-color)', textAlign: 'center' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>MAXIMUM TICKET</span>
            <strong style={{ fontSize: '18px', color: 'var(--accent-emerald)' }}>₹{ticketStats.max.toFixed(2)}</strong>
          </div>
        </div>

        <h4 style={{ fontSize: '13px', marginBottom: '8px', color: 'var(--text-primary)' }}>Payment Mode Frequency:</h4>
        <div style={{ display: 'flex', gap: '20px' }}>
          <div style={{ flex: 1, padding: '10px 15px', background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-color)', borderRadius: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '13px' }}>💵 Cash Payments</span>
            <span className="badge badge-indigo">{ticketStats.cash} bills</span>
          </div>
          <div style={{ flex: 1, padding: '10px 15px', background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-color)', borderRadius: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '13px' }}>📱 UPI Payments</span>
            <span className="badge badge-emerald">{ticketStats.upi} bills</span>
          </div>
        </div>
      </Modal>

      {/* 5. New Patients Modal */}
      <Modal 
        isOpen={showNewPatientsModal} 
        onClose={() => setShowNewPatientsModal(false)}
        title={`New Patients Registered - ${selectedDate}`}
      >
        <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '15px' }}>
          List of all new patients registered in your database on this day.
        </p>
        <div style={{ maxHeight: '350px', overflowY: 'auto' }}>
          <table className="custom-table" style={{ width: '100%' }}>
            <thead>
              <tr>
                <th>Patient Name</th>
                <th>Age / Gender</th>
                <th>Phone No</th>
                <th>Initial Visits</th>
              </tr>
            </thead>
            <tbody>
              {newPatientsList.length === 0 ? (
                <tr>
                  <td colSpan={4} className="table-empty-row" style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>
                    No new patients registered on this day.
                  </td>
                </tr>
              ) : (
                newPatientsList.map(p => (
                  <tr key={p.id}>
                    <td><strong>{p.name}</strong></td>
                    <td>{p.age} yrs / {p.gender}</td>
                    <td>{p.phone}</td>
                    <td><span className="badge badge-emerald">{p.visitsCount} visits</span></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Modal>
    </div>
  );
};
