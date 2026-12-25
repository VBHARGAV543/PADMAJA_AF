export type CustomerOrder = {
  id: string;
  order_number: string;
  status: string;
  created_at: string;
  total: number;
  payment_status: string;
  payment_method: string;
  order_items?: { id: string }[];
};
