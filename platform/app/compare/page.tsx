import type { Metadata } from "next";
import CompareReview from "@/components/CompareReview";

export const metadata: Metadata = { title: "Compare methods" };

export default function ComparePage() {
  return <CompareReview />;
}
