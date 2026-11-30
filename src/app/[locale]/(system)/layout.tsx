import type { Metadata } from "next";

/** Admin and tenant portals: private, never in search results. */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function SystemLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
