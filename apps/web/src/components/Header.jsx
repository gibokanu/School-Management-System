export function Header() {
  return (
    <header className="header">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <div>
        <p className="eyebrow">MVP 1 Foundation</p>
        <h1>Secondary School Management System</h1>
      </div>
      <div className="header__meta" aria-label="Current academic context">
        2026 / Term 1
      </div>
    </header>
  );
}
