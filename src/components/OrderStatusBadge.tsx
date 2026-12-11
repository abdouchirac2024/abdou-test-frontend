import type { OrderStatus } from "@/lib/types";

/** Libellé et couleur de chaque statut, au même endroit pour rester cohérents. */
const STYLES: Record<OrderStatus, { label: string; className: string }> = {
  EN_ATTENTE: {
    label: "En attente",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  PAYEE: {
    label: "Payée",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  ANNULEE: {
    label: "Annulée",
    className: "bg-slate-100 text-slate-500 border-slate-200",
  },
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { label, className } = STYLES[status];

  return (
    <span
      className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${className}`}
    >
      {label}
    </span>
  );
}
