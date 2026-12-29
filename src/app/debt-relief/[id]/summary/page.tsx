import type { Metadata } from "next";
import FieldSalesContent from "@/components/debt-relief/field-sales/FieldSalesContent";

export const metadata: Metadata = {
  title: "TalkGate - 채무조정 상담",
};

interface FieldSalesPageProps {
  params: Promise<{ id: string }>;
}

export default async function FieldSalesPage({ params }: FieldSalesPageProps) {
  const { id } = await params;
  return <FieldSalesContent analysisId={id} />;
}
