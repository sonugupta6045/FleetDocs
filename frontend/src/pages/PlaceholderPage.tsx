interface PlaceholderPageProps {
  title: string;
  description: string;
}

export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <section className="bg-white border border-slate-200 rounded-[8px] p-6 shadow-sm">
      <h1 className="text-2xl font-semibold text-[#1F4E79] mb-2">{title}</h1>
      <p className="text-base text-slate-600">{description}</p>
    </section>
  );
}
