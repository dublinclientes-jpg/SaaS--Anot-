// Service type options
export const SERVICE_OPTIONS = {
  delivery: { 
    id: "delivery",
    name: "Delivery", 
    icon: "🛵", 
    description: "Entrega rápida",
    color: "bg-red-100 text-red-800",
  },
  pickup: { 
    id: "pickup",
    name: "Retirar no Local", 
    icon: "🏪", 
    description: "Retire no balcão",
    color: "bg-green-100 text-green-800",
  },
  dine_in: { 
    id: "dine_in",
    name: "Consumir no Local", 
    icon: "🍽️", 
    description: "Desfrute aqui",
    color: "bg-yellow-100 text-yellow-800",
  }
};

// Payment methods
export const PAYMENT_METHODS = {
  pix: { id: 'pix', label: 'PIX', description: 'Pagamento instantâneo', icon: '💠' },
  cartao_credito: { id: 'cartao_credito', label: 'Cartão de Crédito', description: 'Débito ou crédito na entrega', icon: '💳' },
  cartao_debito: { id: 'cartao_debito', label: 'Cartão de Débito', description: 'Débito na entrega', icon: '💳' },
  dinheiro: { id: 'dinheiro', label: 'Dinheiro', description: 'Pagamento em espécie', icon: '💵' },
};