/** Formatages d'affichage, centralisés pour rester cohérents partout. */

const PRICE = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
});

const DATE = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "medium",
  timeStyle: "short",
});

export function formatPrice(amount: number): string {
  return PRICE.format(amount);
}

export function formatDate(iso: string): string {
  return DATE.format(new Date(iso));
}
