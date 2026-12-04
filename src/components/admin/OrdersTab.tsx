import React, { useMemo, useState } from 'react';
import { formatIDR } from '../../data/initialData';
import { DatabaseState, OrderStatus } from '../../types';

interface OrdersTabProps {
  db: DatabaseState;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
}

export const OrdersTab: React.FC<OrdersTabProps> = ({ db, onUpdateOrderStatus }) => {
  const [orderStatusFilter, setOrderStatusFilter] = useState<'Semua' | OrderStatus>('Semua');

  const filteredOrders = useMemo(
    () =>
      orderStatusFilter === 'Semua'
        ? db.orders
        : db.orders.filter((o) => o.status === orderStatusFilter),
    [db.orders, orderStatusFilter]
  );

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E2E2E2] p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {(['Semua', 'Menunggu Pembayaran', 'Diproses', 'Dikirim', 'Selesai'] as const).map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setOrderStatusFilter(st)}
                className={`px-3.5 py-2 text-xs font-medium border whitespace-nowrap ${
                  orderStatusFilter === st
                    ? 'bg-[#111111] text-white border-[#111111]'
                    : 'bg-white text-[#666666] border-[#E2E2E2] hover:border-[#111111]'
                }`}
              >
                {st}
              </button>
            )
          )}
        </div>
        <span className="text-xs font-mono tabular-nums text-[#666666]">
          Total: {filteredOrders.length} Pesanan
        </span>
      </div>

      <div className="bg-white border border-[#E2E2E2] overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#E2E2E2] bg-[#F7F7F7] text-[11px] font-medium text-[#666666]">
              <th className="py-3.5 px-5">ID Invoice &amp; Waktu</th>
              <th className="py-3.5 px-5">Pelanggan &amp; Alamat</th>
              <th className="py-3.5 px-5">Item &amp; Kurir</th>
              <th className="py-3.5 px-5">Sumber &amp; Data</th>
              <th className="py-3.5 px-5 text-right">Total</th>
              <th className="py-3.5 px-5">Status Pengiriman</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E2E2]">
            {filteredOrders.map((ord) => (
              <tr key={ord.id} className="hover:bg-[#FAFAFA]">
                <td className="py-4 px-5 align-top whitespace-nowrap">
                  <div className="font-mono font-semibold text-[#111111]">{ord.id}</div>
                  <div className="text-[11px] font-mono text-[#666666] mt-0.5">{ord.date}</div>
                  <div className="text-[11px] text-[#666666] mt-1">{ord.paymentMethod}</div>
                </td>
                <td className="py-4 px-5 align-top max-w-xs">
                  <div className="font-semibold text-[#111111]">{ord.customerName}</div>
                  <div className="text-[11px] font-mono text-[#666666]">{ord.customerPhone}</div>
                  <div className="text-[11px] text-[#666666] mt-1 leading-relaxed">
                    {ord.address}
                  </div>
                </td>
                <td className="py-4 px-5 align-top">
                  <div className="space-y-1.5">
                    {ord.items.map((it, idx) => (
                      <div key={idx} className="text-xs">
                        <span className="font-medium text-[#111111]">{it.name}</span>
                        <span className="px-1.5 py-0.5 bg-[#F7F7F7] border border-[#E2E2E2] font-mono text-[10px] ml-1.5">
                          EU {it.size}
                        </span>
                        <span className="text-[#666666] font-mono"> &times; {it.qty}</span>
                      </div>
                    ))}
                  </div>
                  <div className="text-[11px] text-[#666666] mt-2">
                    {ord.shippingMethod} ({ord.shippingEta})
                  </div>
                </td>
                <td className="py-4 px-5 align-top whitespace-nowrap">
                  <div className="text-xs text-[#111111]">{ord.discoverySource}</div>
                  <span
                    className={`inline-block mt-1 px-2 py-0.5 text-[10px] border ${
                      ord.dataOrigin === 'actual'
                        ? 'bg-[#111111] text-white border-[#111111]'
                        : 'bg-[#F7F7F7] text-[#666666] border-[#E2E2E2]'
                    }`}
                  >
                    {ord.dataOrigin === 'actual' ? 'Aktual Checkout' : 'Simulasi'}
                  </span>
                </td>
                <td className="py-4 px-5 align-top font-semibold font-mono tabular-nums text-right text-[#111111] whitespace-nowrap">
                  {formatIDR(ord.total)}
                </td>
                <td className="py-4 px-5 align-top">
                  <select
                    aria-label={`Ubah status pesanan ${ord.id}`}
                    value={ord.status}
                    onChange={(e) => onUpdateOrderStatus(ord.id, e.target.value as OrderStatus)}
                    className={`border px-3 py-2 text-xs font-medium focus:outline-none cursor-pointer ${
                      ord.status === 'Selesai'
                        ? 'bg-[#111111] text-white border-[#111111]'
                        : 'bg-white text-[#111111] border-[#111111]'
                    }`}
                  >
                    {(['Menunggu Pembayaran', 'Diproses', 'Dikirim', 'Selesai'] as OrderStatus[]).map(
                      (st) => (
                        <option key={st} value={st} className="bg-white text-[#111111]">
                          {st}
                        </option>
                      )
                    )}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
