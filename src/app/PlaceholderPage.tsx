type PlaceholderPageProps = {
  title: string;
};

export function PlaceholderPage({ title }: PlaceholderPageProps) {
  return (
    <section className="page-card" aria-labelledby="placeholder-title">
      <p className="eyebrow">正在逐步完善</p>
      <h1 id="placeholder-title">{title}</h1>
      <p className="muted">
        当前阶段先把紧急入口和呼吸练习做好。这里不会显示虚构的案件状态或处理进度。
      </p>
    </section>
  );
}
