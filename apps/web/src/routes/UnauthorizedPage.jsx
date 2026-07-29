export function UnauthorizedPage() {
  return (
    <main className="centered-page">
      <section className="panel" role="alert">
        <p className="eyebrow">Access restricted</p>
        <h1>Unauthorized</h1>
        <p>You do not have permission to open this page.</p>
      </section>
    </main>
  );
}
