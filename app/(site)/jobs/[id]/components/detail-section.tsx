import Panel from "@/components/panel";

export default function DetailSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Panel className="px-5 py-4">
      <h2 className="text-sm font-medium text-white">{title}</h2>
      <div className="mt-3">{children}</div>
    </Panel>
  );
}
