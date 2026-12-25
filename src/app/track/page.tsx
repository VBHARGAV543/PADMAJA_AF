import TrackClient from "./track-client";

type TrackPageProps = {
  searchParams: Promise<{ order?: string | string[] }>;
};

export default async function TrackPage({ searchParams }: TrackPageProps) {
  const params = await searchParams;
  const value = Array.isArray(params.order) ? params.order[0] : params.order;
  return <TrackClient initialOrderNumber={value ?? ""} />;
}
