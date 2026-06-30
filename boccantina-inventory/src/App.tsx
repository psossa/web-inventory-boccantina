import React, { useState, useEffect } from 'react';
import { InventoryItem, OrderRequest, TaskItem, CategoryType } from './types';
import { INITIAL_INVENTORY_ITEMS, INITIAL_ORDER_REQUESTS } from './data/initialInventory';

// Icon imports
import { 
  Briefcase, 
  Layers, 
  ClipboardList, 
  PlusCircle, 
  FileBarChart2, 
  ShieldAlert, 
  LogOut, 
  User, 
  Menu, 
  X, 
  Sparkles, 
  ShieldCheck,
  ChevronRight,
  Calculator
} from 'lucide-react';

// Components imports
import Logo from './components/Logo';
import AdminLogin from './components/AdminLogin';
import Dashboard from './components/Dashboard';
import InventorySheet from './components/InventorySheet';
import OrderForm from './components/OrderForm';
import KanbanBoard from './components/KanbanBoard';
import ExpenditureReports from './components/ExpenditureReports';

type ViewType = 'dashboard' | 'inventory' | 'orders' | 'kanban' | 'reports' | 'login';

export default function App() {
  // --- Persistent Storage State Synch ---
  const [inventory, setInventory] = useState<InventoryItem[]>(() => {
    const saved = localStorage.getItem('boccantina_inventory_week3');
    return saved ? JSON.parse(saved) : INITIAL_INVENTORY_ITEMS;
  });

  const [orders, setOrders] = useState<OrderRequest[]>(() => {
    const saved = localStorage.getItem('boccantina_orders_week3');
    return saved ? JSON.parse(saved) : INITIAL_ORDER_REQUESTS;
  });

  const [currentUser, setCurrentUser] = useState<{ username: string; role: 'admin' } | null>(() => {
    const saved = localStorage.getItem('boccantina_session');
    return saved ? JSON.parse(saved) : null;
  });

  const [activeView, setActiveView] = useState<ViewType>('dashboard');
  const [prefilledOrderItem, setPrefilledOrderItem] = useState<Partial<InventoryItem> | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Write variables back to LocalStorage on updates
  useEffect(() => {
    localStorage.setItem('boccantina_inventory_week3', JSON.stringify(inventory));
  }, [inventory]);

  useEffect(() => {
    localStorage.setItem('boccantina_orders_week3', JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('boccantina_session', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('boccantina_session');
    }
  }, [currentUser]);

  // --- Real-time Handlers ---

  // 1. Live stock count up-down (Dashboard)
  const handleUpdateStock = (itemId: string, newStock: number) => {
    setInventory(prev => prev.map(item => {
      if (item.id === itemId) {
        const diff = newStock - item.currentStock;
        // Adjust the "END" column as well to preserve formula consistency
        const updatedEnd = Math.max(0, item.end + diff);
        const updatedUsed = Math.max(0, item.begin - updatedEnd);
        return {
          ...item,
          currentStock: newStock,
          end: updatedEnd,
          used: updatedUsed,
          totalCost: Number((updatedUsed * item.costPerUnit).toFixed(2))
        };
      }
      return item;
    }));
  };

  // 2. Full item sheet record update (Spreads/formulas)
  const handleUpdateFullItem = (updatedItem: InventoryItem) => {
    setInventory(prev => prev.map(item => item.id === updatedItem.id ? updatedItem : item));
  };

  // 3. Reset sheet to design-seed values
  const handleResetSheet = () => {
    if (window.confirm('Are you sure you want to reset all inventory and logs to draft spreadsheet numbers?')) {
      setInventory(INITIAL_INVENTORY_ITEMS);
      setOrders(INITIAL_ORDER_REQUESTS);
      localStorage.removeItem('boccantina_inventory_week3');
      localStorage.removeItem('boccantina_orders_week3');
    }
  };

  // 4. Fill custom request triggers from alerts
  const handleAddOrderRequestPrefill = (item: Partial<InventoryItem>) => {
    setPrefilledOrderItem(item);
    setActiveView('orders'); // switch over to the supply form tab!
  };

  // 5. Submit custom/alert-triggered orders
  const handleSubmitFormOrder = (newOrder: Omit<OrderRequest, 'id' | 'createdAt'>) => {
    const formattedOrder: OrderRequest = {
      ...newOrder,
      id: `ORD-${Math.floor(Math.random() * 9000 + 1000)}`,
      createdAt: new Date().toISOString()
    };
    setOrders(prev => [formattedOrder, ...prev]);
  };

  // 6. Advancement drag-shifts on Kanban operations board
  const handleUpdateOrderStatus = (orderId: string, newStatus: OrderRequest['status']) => {
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
  };

  // 7. Delete draft or cancelled orders
  const handleDeleteOrder = (orderId: string) => {
    setOrders(prev => prev.filter(o => o.id !== orderId));
  };

  // 8. Auth logins
  const handleLoginSuccess = (user: { username: string; role: 'admin' }) => {
    setCurrentUser(user);
    setActiveView('dashboard');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setActiveView('dashboard');
  };

  // Calculate critical sums on current active stock metrics
  const activeAlertsCount = inventory.filter(i => i.currentStock < i.minThreshold).length;

  return (
    <div className="min-h-screen flex flex-col bg-brand-linen text-brand-espresso font-sans antialiased selection:bg-brand-wine/10 selection:text-brand-wine">
      
      {/* Dynamic luxury gold line header strip */}
      <div className="h-1 bg-gradient-to-r from-brand-wine via-brand-sage to-brand-wine w-full"></div>

      {/* Primary landing header navigation menu */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-brand-sand shadow-sm">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-20">
          
          {/* Logo element integration */}
          <div className="flex items-center gap-3">
            <Logo size="md" showText={true} className="cursor-pointer" onClick={() => setActiveView('dashboard')} />
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1.5 text-xs font-mono tracking-wider font-semibold uppercase">
            <button
              onClick={() => setActiveView('dashboard')}
              className={`px-3 py-2.5 rounded-lg border border-transparent transition-all flex items-center gap-1.5 cursor-pointer hover:text-brand-wine ${
                activeView === 'dashboard' 
                  ? 'bg-brand-wine text-white shadow-sm' 
                  : 'text-brand-espresso/70 hover:bg-brand-espresso/5'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Real-time Stock
            </button>

            <button
              onClick={() => setActiveView('inventory')}
              className={`px-3 py-2.5 rounded-lg border border-transparent transition-all flex items-center gap-1.5 cursor-pointer hover:text-brand-wine ${
                activeView === 'inventory' 
                  ? 'bg-brand-wine text-white shadow-sm' 
                  : 'text-brand-espresso/70 hover:bg-brand-espresso/5'
              }`}
            >
              <Calculator className="w-3.5 h-3.5" />
              Weekly Sheet
            </button>

            <button
              onClick={() => setActiveView('orders')}
              className={`px-3 py-2.5 rounded-lg border border-transparent transition-all flex items-center gap-1.5 cursor-pointer hover:text-brand-wine ${
                activeView === 'orders' 
                  ? 'bg-brand-wine text-white shadow-sm' 
                  : 'text-brand-espresso/70 hover:bg-brand-espresso/5'
              }`}
            >
              <PlusCircle className="w-3.5 h-3.5" />
              SUPPLY FORM
            </button>

            <button
              onClick={() => setActiveView('kanban')}
              className={`px-3 py-2.5 rounded-lg border border-transparent transition-all flex items-center gap-1.5 cursor-pointer hover:text-brand-wine ${
                activeView === 'kanban' 
                  ? 'bg-brand-wine text-white shadow-sm' 
                  : 'text-brand-espresso/70 hover:bg-brand-espresso/5'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" />
              Kargan Kanban
            </button>

            {/* Expenditure report link protected behind Login state */}
            {currentUser ? (
              <button
                onClick={() => setActiveView('reports')}
                className={`px-3 py-2.5 rounded-lg border border-transparent transition-all flex items-center gap-1.5 cursor-pointer hover:text-brand-wine ${
                  activeView === 'reports' 
                    ? 'bg-brand-wine text-white shadow-sm' 
                    : 'text-brand-espresso/70 hover:bg-brand-espresso/5'
                }`}
              >
                <FileBarChart2 className="w-3.5 h-3.5" />
                Expenditure Reports
              </button>
            ) : (
              <button
                onClick={() => setActiveView('login')}
                className={`px-3 py-2.5 rounded-lg border border-transparent transition-all flex items-center gap-1.5 cursor-pointer hover:text-brand-wine hover:bg-brand-espresso/5 text-brand-espresso/40`}
                title="Unlock reports with manager pin"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                Expenditure Reports (MGR)
              </button>
            )}
          </nav>

          {/* Desktop Right Side Session Widgets */}
          <div className="hidden lg:flex items-center gap-4">
            {activeAlertsCount > 0 && (
              <div 
                onClick={() => setActiveView('dashboard')}
                className="flex items-center gap-1 bg-brand-wine/10 border border-brand-wine/20 text-brand-wine text-[10px] font-mono font-bold px-3 py-1.5 rounded-lg cursor-pointer hover:bg-brand-wine/20 transition-all text-shadow shadow"
              >
                <ShieldAlert className="w-3.5 h-3.5 animate-pulse" />
                {activeAlertsCount} LOW STOCK
              </div>
            )}

            {currentUser ? (
              <div className="flex items-center gap-3 bg-brand-cream p-1.5 pl-3 pr-2.5 rounded-xl border border-brand-sand shadow-sm">
                <div className="flex flex-col text-right">
                  <span className="text-[10px] text-brand-espresso/50 font-mono">AUTHENTIC STAT</span>
                  <span className="text-xs font-semibold text-brand-espresso font-sans flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-brand-wine" /> MGR: {currentUser.username}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 bg-brand-sand/55 hover:bg-brand-wine/10 text-brand-espresso/80 hover:text-brand-wine rounded-lg transition-colors cursor-pointer"
                  title="Revoke Manager Session"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setActiveView('login')}
                className="px-4 py-2 bg-brand-espresso hover:bg-brand-wine border border-brand-sand text-white text-xs font-mono font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <User className="w-3.5 h-3.5" />
                MGR Login
              </button>
            )}
          </div>

          {/* Mobile responsive navigation toggler */}
          <div className="flex items-center gap-3 lg:hidden">
            {activeAlertsCount > 0 && (
              <div className="p-1 px-2.5 bg-brand-wine/10 text-brand-wine text-[10px] font-mono font-bold rounded flex items-center gap-1">
                <ShieldAlert className="w-3 h-3 animate-pulse" /> {activeAlertsCount} LOW
              </div>
            )}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-brand-espresso hover:text-brand-wine bg-brand-cream border border-brand-sand rounded-lg transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

        </div>
      </header>

      {/* Mobile responsive sidebar drawer list */}
      {mobileMenuOpen && (
        <div className="lg:hidden z-30 fixed inset-x-0 top-21 p-4 bg-white/98 backdrop-blur border-b border-brand-sand shadow-xl space-y-2 text-xs font-mono tracking-wider font-semibold uppercase animate-in fade-in slide-in-from-top-6 duration-200">
          <button
            onClick={() => { setActiveView('dashboard'); setMobileMenuOpen(false); }}
            className={`w-full text-left p-3 rounded-lg flex items-center gap-2.5 ${activeView === 'dashboard' ? 'bg-brand-wine text-white' : 'text-brand-espresso/80'}`}
          >
            <Layers className="w-4 h-4" /> Real-time Inventory
          </button>
          <button
            onClick={() => { setActiveView('inventory'); setMobileMenuOpen(false); }}
            className={`w-full text-left p-3 rounded-lg flex items-center gap-2.5 ${activeView === 'inventory' ? 'bg-brand-wine text-white' : 'text-brand-espresso/80'}`}
          >
            <Calculator className="w-4 h-4" /> Weekly Spreadsheet
          </button>
          <button
            onClick={() => { setActiveView('orders'); setMobileMenuOpen(false); }}
            className={`w-full text-left p-3 rounded-lg flex items-center gap-2.5 ${activeView === 'orders' ? 'bg-brand-wine text-white' : 'text-brand-espresso/80'}`}
          >
            <PlusCircle className="w-4 h-4" /> Supply Form
          </button>
          <button
            onClick={() => { setActiveView('kanban'); setMobileMenuOpen(false); }}
            className={`w-full text-left p-3 rounded-lg flex items-center gap-2.5 ${activeView === 'kanban' ? 'bg-brand-wine text-white' : 'text-brand-espresso/80'}`}
          >
            <Briefcase className="w-4 h-4" /> Operations Board
          </button>

          {currentUser ? (
            <button
              onClick={() => { setActiveView('reports'); setMobileMenuOpen(false); }}
              className={`w-full text-left p-3 rounded-lg flex items-center gap-2.5 ${activeView === 'reports' ? 'bg-brand-wine text-white' : 'text-brand-espresso/80'}`}
            >
              <FileBarChart2 className="w-4 h-4" /> Expenditure Reports
            </button>
          ) : (
            <button
              onClick={() => { setActiveView('login'); setMobileMenuOpen(false); }}
              className={`w-full text-left p-3 rounded-lg flex items-center gap-2.5 text-brand-espresso/50 bg-brand-cream`}
            >
              <ShieldAlert className="w-4 h-4" /> Expenditure Reports (PIN Required)
            </button>
          )}

          <div className="pt-4 border-t border-brand-sand mt-2">
            {currentUser ? (
              <div className="flex items-center justify-between p-2 pl-3 bg-brand-cream border border-brand-sand rounded-lg">
                <span className="text-brand-espresso font-sans flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-brand-wine" /> MGR: {currentUser.username}
                </span>
                <button
                  onClick={() => { handleLogout(); setMobileMenuOpen(false); }}
                  className="px-2.5 py-1 text-[10px] bg-brand-wine/10 text-brand-wine rounded-md"
                >
                  LOGOUT
                </button>
              </div>
            ) : (
              <button
                onClick={() => { setActiveView('login'); setMobileMenuOpen(false); }}
                className="w-full py-2.5 bg-brand-wine text-white font-bold rounded-lg text-center flex items-center justify-center gap-1.5"
              >
                <User className="w-3.5 h-3.5" /> Authenticate Manager
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main body viewport */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Dynamic Route views resolver switch */}
        <div className="transition-all duration-300">
          {activeView === 'dashboard' && (
            <Dashboard 
              items={inventory} 
              onUpdateStock={handleUpdateStock} 
              onAddOrderRequest={handleAddOrderRequestPrefill} 
            />
          )}

          {activeView === 'inventory' && (
            <InventorySheet 
              items={inventory} 
              onUpdateFullItem={handleUpdateFullItem} 
              onResetSheet={handleResetSheet} 
            />
          )}

          {activeView === 'orders' && (
            <OrderForm 
              inventoryItems={inventory} 
              prefilledItem={prefilledOrderItem} 
              onSubmitOrder={handleSubmitFormOrder}
              onClearPrefill={() => setPrefilledOrderItem(null)}
            />
          )}

          {activeView === 'kanban' && (
            <KanbanBoard 
              orders={orders} 
              onUpdateOrderStatus={handleUpdateOrderStatus} 
              onDeleteOrder={handleDeleteOrder} 
            />
          )}

          {activeView === 'reports' && currentUser && (
            <ExpenditureReports 
              inventory={inventory}
              orders={orders}
              currentWeekTotal={inventory.reduce((acc, current) => acc + current.totalCost, 0)} 
              categoryTotals={
                inventory.reduce((acc, current) => {
                  acc[current.category] = (acc[current.category] || 0) + current.totalCost;
                  return acc;
                }, {} as { [key: string]: number })
              } 
            />
          )}

          {activeView === 'reports' && !currentUser && (
            <AdminLogin onLoginSuccess={handleLoginSuccess} />
          )}

          {activeView === 'login' && (
            <AdminLogin onLoginSuccess={handleLoginSuccess} />
          )}
        </div>

      </main>

      {/* Footer following Boccantina cellars aesthetic */}
      <footer className="bg-brand-espresso border-t border-brand-sand mt-12 py-10 text-white/80">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex flex-col items-start space-y-2">
            <Logo size="sm" showText={true} className="opacity-90 filter brightness-110 -ml-4" />
            <p className="text-[10px] text-white/55 font-sans mt-2">
              © 2026 Boccantina Costa Rica. All rights reserved. Elegant wine cellar stock intelligence tools. Built for high performance on public domains.
            </p>
          </div>
          
          <div className="flex flex-col space-y-1.5 text-[11px] font-sans text-white/70">
            <span className="text-brand-wine font-serif font-semibold tracking-wider text-xs uppercase mb-1">BOCCANTINA SAN JOSÉ:</span>
            <span className="text-white">Plaza Tempo, Escazú, Costa Rica</span>
            <span className="text-white/60">Contact Number: +506 2208-8888</span>
            <span className="text-white/60">Wine Cellars & Restock operations support</span>
          </div>

          <div className="flex flex-col space-y-1.5 text-[11px] font-mono justify-end text-white/50">
            <span className="text-white/70 font-sans tracking-wide text-xs font-semibold uppercase mb-1">LOCAL OPERATING CONSOLE:</span>
            <span>PERIOD: Quarter 2 WEEK 3</span>
            <span>SYSTEM PRESET: High Density Production theme</span>
            <span className="text-brand-wine font-bold">● RESTOCK PIPELINE HIGHWAY ONLINE</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
