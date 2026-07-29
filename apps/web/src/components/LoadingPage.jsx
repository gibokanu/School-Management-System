export function LoadingPage({ message = 'Loading...' }) {
  return (
    <div className="centered-page" aria-live="polite">
      <p>{message}</p>
    </div>
  );
}
