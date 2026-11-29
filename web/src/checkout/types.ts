export type Step = 'entrega' | 'pagamento' | 'confirmacao';

export type PaymentId = 'pix' | 'credit_card' | 'debit_card';

/** Prévia visual dos dados do cartão. Nunca é enviada ao servidor nem gravada. */
export interface CartaoPreview {
  number: string;
  name: string;
  expiry: string;
  cvv: string;
  installments: number;
}

export type CartaoCampo = 'number' | 'name' | 'expiry' | 'cvv';

export const CARTAO_VAZIO: CartaoPreview = {
  number: '', name: '', expiry: '', cvv: '', installments: 1,
};

export const PARCELAMENTOS: readonly number[] = [1, 2, 3, 6, 12];

export interface CheckoutForm {
  customerName: string;
  customerEmail: string;
  shippingZip: string;
  shippingStreet: string;
  shippingNumber: string;
  shippingComplement: string;
  shippingNeighborhood: string;
  shippingCity: string;
  shippingState: string;
}

export interface CheckoutCoupon {
  code: string;
  discountType?: 'percent' | 'fixed';
  percent: number;
  fixedValue?: number | null;
  minValue: number;
  maxDiscount: number | null;
  validFrom: string | null;
  validUntil: string | null;
  eligibleProducts: Array<{ id: number; name: string }> | null;
  eligibleCategories: string | null;
  usageLimit: number | null;
  usedCount: number;
  exclusiveCustomers: string | null;
  stackable: boolean;
  conditionsText: string | null;
}

export interface CreatedOrder {
  id: number;
  subtotal: number;
  discount: number;
  coupon: string | null;
  total: number;
  status: string;
}

export interface ViaCepResult {
  street: string;
  neighborhood: string;
  city: string;
  state: string;
}

export const PAGAMENTOS: Array<{ id: PaymentId; label: string; description: string; icon: string }> = [
  { id: 'pix', label: 'PIX', description: 'Instruções e QR Code ilustrativos. Nenhuma cobrança é criada nesta etapa.', icon: '◈' },
  { id: 'credit_card', label: 'Cartão de crédito', description: 'Prévia dos campos do cartão. Nenhum dado é enviado ou armazenado.', icon: '▤' },
  { id: 'debit_card', label: 'Cartão de débito', description: 'Forma de pagamento informada no pedido. Nenhuma cobrança é feita nesta etapa.', icon: '▣' },
];

export function pagamentoLabel(id: string): string {
  return PAGAMENTOS.find((item) => item.id === id)?.label ?? id.toUpperCase();
}
