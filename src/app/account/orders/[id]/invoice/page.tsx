"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Loader2, Printer, AlertCircle, ShieldCheck } from "lucide-react";
import { useShopSettings } from "@/context/ShopSettingsContext";
import {
  formatDate,
  formatINR,
  formatLandmark,
  formatOrderItemTitle,
  formatPaymentMethod,
  formatPaymentStatusLabel,
} from "@/lib/utils";
import { getCustomerFulfillmentLabel } from "@/lib/order-state-machine";

export default function OrderInvoicePage() {
  const params = useParams();
  const id = params?.id as string;
  const { shop } = useShopSettings();

  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const res = await fetch(`/api/orders/${id}`);
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || "Unable to load receipt.");
        }
        if (active) setOrder(data.order);
      } catch (err: any) {
        if (active) setError(err?.message || "Failed to load invoice details.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-slate-50 dark:bg-slate-950 px-4">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">Receipt Unavailable</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {error || "This invoice could not be found or is restricted."}
          </p>
          <Link
            href={`/account/orders/${id}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Order
          </Link>
        </div>
      </div>
    );
  }

  const brandName = shop.shopName || "Bishnu Studio";
  const shopLandmark = formatLandmark(shop.landmark);
  const addr = order.shippingAddress;
  const addrLandmark = addr ? formatLandmark(addr.landmark) : null;
  const isDelivery =
    order.deliveryType === "home_delivery" || order.deliveryType === "courier_delivery";
  const verifiedSub = (order.paymentSubmissions || []).find(
    (s: any) => s.status === "verified"
  );

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 py-8 px-4 print:bg-white print:p-0">
      {/* Screen-only Toolbar */}
      <div className="max-w-3xl mx-auto mb-5 flex items-center justify-between gap-3 print:hidden">
        <Link
          href={`/account/orders/${order.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Order Tracking
        </Link>

        <button
          type="button"
          onClick={() => window.print()}
          className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs font-bold flex items-center gap-2 shadow-sm btn-press"
        >
          <Printer className="w-4 h-4" /> Print / Save Receipt PDF
        </button>
      </div>

      {/* Printable Invoice Sheet */}
      <article className="max-w-3xl mx-auto bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-8 print:shadow-none print:border-0 print:rounded-none print:p-4">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 pb-6">
          <div className="space-y-1">
            <h1 className="text-2xl font-black tracking-tight text-slate-900">
              {brandName}
            </h1>
            <p className="text-xs text-slate-600 max-w-sm leading-relaxed">
              {[
                shop.building,
                shop.street,
                shopLandmark,
                shop.cityTown,
                shop.state && shop.pinCode ? `${shop.state} - ${shop.pinCode}` : shop.state,
              ]
                .filter(Boolean)
                .join(", ")}
            </p>
            <p className="text-xs text-slate-600 font-mono">
              {shop.contactPhone ? `Tel: ${shop.contactPhone}` : ""}
              {shop.contactPhone && shop.contactEmail ? " · " : ""}
              {shop.contactEmail || ""}
            </p>
          </div>

          <div className="sm:text-right space-y-1">
            <span className="inline-block px-2.5 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold uppercase tracking-wider">
              Order Receipt
            </span>
            <p className="text-base font-extrabold font-mono text-slate-900">
              {order.orderReference}
            </p>
            <p className="text-xs text-slate-500">
              Date: {formatDate(order.createdAt)}
            </p>
            <p className="text-xs font-semibold text-slate-700">
              {getCustomerFulfillmentLabel(order.orderStatus, order.deliveryType)}
            </p>
          </div>
        </header>

        {/* Customer & Payment Metadata */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
          <div className="space-y-1">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {isDelivery ? "Billed & Shipped To" : "Customer & Pickup Counter"}
            </h2>
            <p className="font-bold text-slate-900 text-sm">
              {addr?.recipientName || order.customer?.fullName || "Customer"}
            </p>
            {isDelivery && addr ? (
              <p className="text-slate-600 leading-relaxed">
                {[
                  addr.houseBuilding,
                  addr.streetLocality,
                  addrLandmark,
                  `${addr.cityTown}, ${addr.state} - ${addr.pinCode}`,
                ]
                  .filter(Boolean)
                  .join(", ")}
                <br />
                Phone: +91 {addr.recipientPhone || order.customer?.phone || "N/A"}
              </p>
            ) : (
              <p className="text-slate-600 leading-relaxed">
                Counter Collection at {brandName}
                <br />
                {order.customer?.phone ? `Phone: +91 ${order.customer.phone}` : ""}
                {order.customer?.email ? ` · ${order.customer.email}` : ""}
              </p>
            )}
          </div>

          <div className="space-y-1 sm:text-right">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Payment Summary
            </h2>
            <p className="font-semibold text-slate-800">
              Method: {formatPaymentMethod(order.paymentMethod)}
            </p>
            <p className="font-semibold text-slate-800">
              Status: {formatPaymentStatusLabel(order.paymentStatus)}
            </p>
            {verifiedSub?.transactionId && (
              <p className="font-mono text-[11px] text-slate-600">
                Verified UTR: {verifiedSub.transactionId}
              </p>
            )}
            {verifiedSub?.receivingUpiIdSnapshot && (
              <p className="font-mono text-[11px] text-slate-500">
                Paid To: {verifiedSub.receivingUpiIdSnapshot}
              </p>
            )}
          </div>
        </section>

        {/* Line Items Table */}
        <section className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-y border-slate-200 bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider">
                <th className="py-2.5 px-3 font-bold">Item / Print Service</th>
                <th className="py-2.5 px-3 font-bold text-center">Qty</th>
                <th className="py-2.5 px-3 font-bold text-right">Unit Rate</th>
                <th className="py-2.5 px-3 font-bold text-right">Line Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(order.items || []).map((item: any, idx: number) => (
                <tr key={item.id || idx}>
                  <td className="py-3 px-3">
                    <p className="font-bold text-slate-900">
                      {formatOrderItemTitle(item)}
                    </p>
                    {item.productSku && (
                      <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                        SKU: {item.productSku}
                      </p>
                    )}
                    {item.specialInstructions && (
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Note: {item.specialInstructions}
                      </p>
                    )}
                  </td>
                  <td className="py-3 px-3 text-center font-mono tabular-nums text-slate-700">
                    {item.quantity}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                    {formatINR(item.unitPriceSnapshot)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-slate-900">
                    {formatINR(item.totalPriceSnapshot)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Totals */}
        <section className="flex justify-end border-t border-slate-200 pt-4">
          <div className="w-full sm:w-64 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Items Subtotal</span>
              <span className="font-mono tabular-nums">{formatINR(order.subtotal)}</span>
            </div>
            {Number(order.discount || 0) > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span className="font-mono tabular-nums">-{formatINR(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Delivery Fee</span>
              <span className="font-mono tabular-nums">
                {Number(order.additionalCharges || 0) > 0
                  ? formatINR(order.additionalCharges)
                  : "FREE"}
              </span>
            </div>
            <div className="flex justify-between text-sm font-black text-slate-900 border-t border-slate-200 pt-2">
              <span>Grand Total</span>
              <span className="font-mono tabular-nums">{formatINR(order.totalAmount)}</span>
            </div>
            <p className="text-[10px] text-slate-400 text-right">
              Prices are inclusive of applicable taxes.
            </p>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-slate-200 pt-5 flex items-center justify-between gap-3 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            Generated electronically by {brandName}
          </span>
          <span className="font-mono">{order.orderReference}</span>
        </footer>
      </article>
    </div>
  );
}
