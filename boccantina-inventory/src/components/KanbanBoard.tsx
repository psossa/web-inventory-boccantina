import React, { useState } from 'react';
import { OrderRequest, CategoryType } from '../types';
import { ArrowLeft, ArrowRight, Clock, MapPin, DollarSign, Cloud, Calendar, AlertTriangle, Trash2, Shield } from 'lucide-react';

interface KanbanBoardProps {
  orders: OrderRequest[];
  onUpdateOrderStatus: (orderId: string, newStatus: OrderRequest['status']) => void;
  onDeleteOrder: (orderId: string) => void;
}

export default function KanbanBoard({ orders, onUpdateOrderStatus, onDeleteOrder }: KanbanBoardProps) {
  const [draggedOrderId, setDraggedOrderId] = useState<string | null>(null);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const columns: { id: OrderRequest['status']; title: string; color: string; bg: string }[] = [
    { id: 'draft', title: '1. Composition Drafts', color: 'border-brand-sand text-brand-espresso/60', bg: 'bg-brand-linen/45' },
    { id: 'pending', title: '2. Pending Mgr Signature', color: 'border-brand-wine/20 text-brand-wine', bg: 'bg-brand-wine/[0.03]' },
    { id: 'approved', title: '3. Approved (In Transit)', color: 'border-indigo-100 text-indigo-700', bg: 'bg-indigo-50/20' },
    { id: 'received', title: '4. Received (Stock Checked)', color: 'border-brand-sage/20 text-brand-sage', bg: 'bg-brand-cream/40' }
  ];

  // Drag handlers
  const handleDragStart = (e: React.DragEvent, orderId: string) => {
    setDraggedOrderId(orderId);
    e.dataTransfer.setData('text/plain', orderId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, targetStatus: OrderRequest['status']) => {
    e.preventDefault();
    const orderId = e.dataTransfer.getData('text/plain') || draggedOrderId;
    if (orderId) {
      onUpdateOrderStatus(orderId, targetStatus);
      showCloudSyncToast(orderId, targetStatus);
    }
    setDraggedOrderId(null);
  };

  // Mobile arrow movement click handlers
  const moveStatus = (order: OrderRequest, direction: 'fwd' | 'back') => {
    const statuses: OrderRequest['status'][] = ['draft', 'pending', 'approved', 'received'];
    const currentIndex = statuses.indexOf(order.status);
    let targetIndex = currentIndex;

    if (direction === 'fwd' && currentIndex < statuses.length - 1) {
      targetIndex++;
    } else if (direction === 'back' && currentIndex > 0) {
      targetIndex--;
    }

    if (targetIndex !== currentIndex) {
      const targetStatus = statuses[targetIndex];
      onUpdateOrderStatus(order.id, targetStatus);
      showCloudSyncToast(order.id, targetStatus);
    }
  };

  const showCloudSyncToast = (id: string, status: string) => {
    setSyncMessage(`Order ${id} shifted to [${status.toUpperCase()}] & synched automatically to Google Cloud (Firestore).`);
    setTimeout(() => {
      setSyncMessage(null);
    }, 3500);
  };

  // Urgency color helper
  const getUrgencyBadge = (urgency: OrderRequest['urgency']) => {
    switch (urgency) {
      case 'high': return 'bg-brand-wine/10 border-brand-wine/30 text-brand-wine';
      case 'low': return 'bg-brand-linen text-brand-espresso/50 border border-brand-sand';
      case 'medium':
      default:
        return 'bg-brand-sand/35 border-brand-sand text-brand-espresso';
    }
  };

  // Category tags lookups
  const getCategoryTheme = (cat: CategoryType) => {
    switch (cat) {
      case 'WINE': return 'border-brand-wine/20 text-brand-wine bg-brand-wine/5';
      case 'BEER': return 'border-brand-sand text-brand-espresso bg-brand-linen';
      case 'JANITORIAL': return 'border-brand-sage/20 text-brand-sage bg-brand-sage/5';
      default: return 'border-brand-sand text-brand-espresso/70 bg-brand-cream';
    }
  };

  return (
    <div className="space-y-6">
      {/* Cloud Synchronizer feedback line */}
      {syncMessage && (
        <div className="p-3 bg-brand-sage/10 border border-brand-sage/30 text-brand-sage text-xs font-mono rounded-lg flex items-center justify-between shadow-xs animate-bounce font-medium">
          <span className="flex items-center gap-1.5">
            <Cloud className="w-4 h-4 animate-pulse text-brand-sage" />
            {syncMessage}
          </span>
          <span className="text-[10px] text-brand-sage font-bold uppercase tracking-wider">LIVE SYNC</span>
        </div>
      )}

      {/* Header Info */}
      <div className="p-4 rounded-xl bg-white border border-brand-sand shadow-sm">
        <h3 className="text-base font-serif font-bold text-brand-espresso flex items-center gap-1.5">
          <Shield className="w-4.5 h-4.5 text-brand-wine" />
          Visual Order Operations (Supply Chain Kanban)
        </h3>
        <p className="text-xs text-brand-espresso/60 mt-1">
          Drag cards horizontally to advance shipment status during Week 3 restock operations. Mobile users can tap the arrow markers.
        </p>
      </div>

      {/* Board Layout Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 overflow-x-auto pb-4">
        {columns.map(col => {
          const colOrders = orders.filter(o => o.status === col.id);
          const colSum = colOrders.reduce((acc, current) => acc + current.totalCost, 0);

          return (
            <div
              key={col.id}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, col.id)}
              className={`p-4 rounded-xl border ${col.bg} border-brand-sand/65 flex flex-col min-h-[500px] shadow-xs transition-colors duration-300`}
            >
              {/* Column Title Header */}
              <div className="pb-3 mb-4 border-b border-brand-sand flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-serif font-bold text-brand-espresso tracking-wide uppercase">
                    {col.title}
                  </h4>
                  <span className="text-[10px] text-brand-espresso/45 font-mono">
                    {colOrders.length} {colOrders.length === 1 ? 'order' : 'orders'}
                  </span>
                </div>
                {colSum > 0 && (
                  <span className="text-xs font-mono font-bold text-brand-wine bg-brand-wine/10 border border-brand-wine/15 px-2.5 py-0.5 rounded-full">
                    ${colSum.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                  </span>
                )}
              </div>

              {/* Cards Container */}
              <div className="flex-1 space-y-3 h-full overflow-y-auto">
                {colOrders.length === 0 ? (
                  <div className="h-28 border border-dashed border-brand-sand/60 rounded-xl flex items-center justify-center p-4 text-center text-brand-espresso/40 text-[10px] font-mono select-none bg-brand-linen/10">
                    DROP CARD HERE TO PROCESS
                  </div>
                ) : (
                  colOrders.map(order => (
                    <div
                      key={order.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, order.id)}
                      className="p-4 bg-white border border-brand-sand hover:border-brand-wine/40 rounded-xl space-y-3 cursor-grab active:cursor-grabbing transition-all hover:shadow-xs hover:-translate-y-0.5 select-none"
                    >
                      {/* Card meta row */}
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[8px] font-mono text-brand-espresso/50 uppercase tracking-widest bg-brand-linen px-2 py-0.5 rounded border border-brand-sand">
                          {order.id}
                        </span>
                        <span className={`text-[8px] font-mono font-bold tracking-wider uppercase px-2 py-0.5 rounded border ${getUrgencyBadge(order.urgency)}`}>
                          {order.urgency}
                        </span>
                      </div>

                      {/* Card main text content */}
                      <div>
                        <h5 className="text-[11.5px] font-sans font-bold text-brand-espresso leading-tight">
                          {order.itemName}
                        </h5>
                        <p className="text-[9px] font-mono text-brand-espresso/60 mt-1.5 flex items-center gap-1">
                          <span className={`px-1.5 py-0.5 rounded text-[8px] font-mono border uppercase ${getCategoryTheme(order.category)}`}>
                            {order.category}
                          </span>
                          <span>{order.quantity} × {order.pack}</span>
                        </p>
                      </div>

                      {/* Notes indicator if exist */}
                      {order.notes && (
                        <p className="text-[10px] text-brand-espresso/60 font-sans italic bg-brand-linen/50 p-2 rounded border border-brand-sand leading-relaxed truncate-2-lines">
                          "{order.notes}"
                        </p>
                      )}

                      {/* Date & Cost footer row */}
                      <div className="pt-2 border-t border-brand-sand flex items-center justify-between text-[10px] font-mono">
                        <span className="text-brand-wine font-bold text-xs">
                          ${order.totalCost}
                        </span>
                        <div className="flex items-center gap-1.5 text-brand-espresso/40">
                          <Clock className="w-3 h-3" />
                          <span>{new Date(order.createdAt).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}</span>
                        </div>
                      </div>

                      {/* Swipe controllers for smaller cellular viewport screens */}
                      <div className="flex items-center justify-between pt-2 border-t border-brand-sand mt-2 gap-1.5 text-xs">
                        <button
                          onClick={() => onDeleteOrder(order.id)}
                          className="p-1 px-2 border border-transparent text-brand-espresso/40 hover:text-brand-wine hover:bg-brand-wine/5 rounded transition-all cursor-pointer"
                          title="Trash Draft / Order"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        
                        <div className="flex items-center gap-2">
                          {order.status !== 'draft' && (
                            <button
                              onClick={() => moveStatus(order, 'back')}
                              className="p-1 px-2 bg-brand-linen border border-brand-sand hover:border-brand-wine/40 text-brand-espresso hover:text-brand-wine rounded cursor-pointer transition-all active:scale-90"
                              title="Move Back"
                            >
                              <ArrowLeft className="w-3 h-3" />
                            </button>
                          )}
                          {order.status !== 'received' && (
                            <button
                              onClick={() => moveStatus(order, 'fwd')}
                              className="p-1 px-2 bg-brand-linen border border-brand-sand hover:border-brand-wine/40 text-brand-wine rounded cursor-pointer transition-all active:scale-90 flex items-center gap-1"
                              title="Move Forward"
                            >
                              <span className="text-[8px] font-mono text-brand-espresso/50 font-bold uppercase">Shift</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
