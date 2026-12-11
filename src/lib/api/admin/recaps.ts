import { apiFetch } from "@/lib/api/client";

export type RecapBook = "bank" | "petty_cash";

export type BookRecap = {
  id: string;
  book: RecapBook;
  /** YYYY-MM-DD, inclusive. */
  startDate: string;
  endDate: string;
  createdAt: string;
  createdBy?: { id: string; name: string } | null;
  summary: {
    income: number;
    expense: number;
    net: number;
    count: number;
    opening: number;
    closing: number;
    breakdown: { key: string; type: "income" | "expense"; amount: number }[];
  };
};

export type RecapListResponse = {
  data: BookRecap[];
  /** Day after the latest recap; null before the first one. */
  nextStartDate: string | null;
};

export function listRecaps(book: RecapBook): Promise<RecapListResponse> {
  return apiFetch<RecapListResponse>(`/admin/recaps?book=${book}`);
}

export function createRecap(input: {
  book: RecapBook;
  startDate?: string;
  endDate: string;
}): Promise<unknown> {
  return apiFetch("/admin/recaps", { method: "POST", body: input });
}

export function deleteRecap(id: string): Promise<unknown> {
  return apiFetch(`/admin/recaps/${id}`, { method: "DELETE" });
}
