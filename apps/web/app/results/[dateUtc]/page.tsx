import { PageShell, PageHeader } from "@/components/layout/PageShell";
import { ResultView } from "@/components/results/ResultView";

interface ResultPageProps {
  params: Promise<{ dateUtc: string }>;
}

export default async function ResultPage({ params }: ResultPageProps) {
  const { dateUtc } = await params;

  return (
    <PageShell narrow>
      <PageHeader
        eyebrow="Results"
        title={`Draw ${dateUtc}`}
        description="Revealed outcome with verification. Your delta and rank only if authenticated."
      />
      <ResultView dateUtc={dateUtc} />
    </PageShell>
  );
}
