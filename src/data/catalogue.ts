// Prices the server trusts. The browser sends a batchId + optionId; the API
// looks the amount up here, never from the request. Amounts are in rupees,
// GST-inclusive (what the customer actually pays). Imported by api/ and src/.
export const GST_PCT = 18;

export interface PayOption {
  id: string;
  label: string;
  amount: number;
}

// Written-prep modes. Offline is classroom; NDA Foundation runs online only.
const ONLINE: PayOption = { id: "online", label: "Online", amount: 35400 };
const OFFLINE: PayOption = { id: "offline", label: "Offline", amount: 70800 };

export const CATALOGUE: Record<string, { title: string; options: PayOption[] }> = {
  "ssb-offline": {
    title: "SSB Mentorship Program (Offline)",
    options: [
      { id: "registration", label: "Registration amount (non-refundable)", amount: 3600 },
      { id: "full", label: "Full program fee (incl. GST)", amount: 23600 },
    ],
  },
  "officer-online": {
    title: "Online Officer Mentorship Program",
    options: [{ id: "full", label: "Program fee", amount: 17700 }],
  },
  "nda-integrated": { title: "NDA Integrated Program (Written + SSB)", options: [ONLINE, OFFLINE] },
  "nda-foundation": { title: "NDA Foundation Program (Written + SSB)", options: [ONLINE] },
  "cds-integrated": { title: "CDS Integrated Program (Written + SSB)", options: [ONLINE, OFFLINE] },
};

// Sold-out start dates (slot labels). The site tags them FULL and the API refuses payment.
// Each one disappears with its slot the day after it starts; no cleanup needed.
export const FULL_SLOTS: Record<string, string[]> = {
  "ssb-offline": ["18 Jan 2027"],
};

export function findPrice(batchId: string, optionId: string) {
  const batch = CATALOGUE[batchId];
  const option = batch?.options.find((o) => o.id === optionId);
  return batch && option ? { title: batch.title, option } : null;
}
