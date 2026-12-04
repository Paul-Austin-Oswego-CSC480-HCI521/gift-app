// The backend stores a gift status as an object, { stage }. The UI shows "Wanted" or "Received".
// These two functions are the only place that translates between them.
const RECEIVED_STAGES = ["purchased", "gifted", "received"];

export function toGiftStatus(label) {
  return { stage: label === "Received" ? "purchased" : "updated" };
}

export function toStatusLabel(status) {
  const stage = typeof status === "string"
    ? status
    : status?.stage ?? status?.name ?? status?.label ?? status?.status;
  return RECEIVED_STAGES.includes(String(stage ?? "").toLowerCase()) ? "Received" : "Wanted";
}
