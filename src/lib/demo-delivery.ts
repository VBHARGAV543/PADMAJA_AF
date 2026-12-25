export const DEMO_DELIVERY_DELAY_MS = 60_000;

const deliveryStages = [
  { status: "processing", label: "Order received", elapsedMs: 0 },
  { status: "packed", label: "Packed", elapsedMs: 15_000 },
  { status: "in_transit", label: "In transit", elapsedMs: 30_000 },
  { status: "out_for_delivery", label: "Out for delivery", elapsedMs: 45_000 },
  { status: "delivered", label: "Delivered", elapsedMs: DEMO_DELIVERY_DELAY_MS },
] as const;

export function getDemoDelivery(orderStatus: string, createdAt: string, now: number) {
  if (orderStatus === "cancelled" || orderStatus === "delivered") {
    return { status: orderStatus, stages: deliveryStages.map((stage) => ({ ...stage, complete: orderStatus === "delivered" })) };
  }

  const createdAtMs = Date.parse(createdAt);
  if (!Number.isFinite(createdAtMs)) {
    return { status: orderStatus, stages: deliveryStages.map((stage) => ({ ...stage, complete: false })) };
  }

  const elapsedMs = Math.max(0, now - createdAtMs);
  const currentStage = [...deliveryStages].reverse().find((stage) => elapsedMs >= stage.elapsedMs);
  return {
    status: currentStage?.status ?? orderStatus,
    stages: deliveryStages.map((stage) => ({ ...stage, complete: elapsedMs >= stage.elapsedMs })),
  };
}
