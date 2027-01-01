export function Loading({ label = "Loading" }) {
  return (
    <p className="status" role="status">
      <span className="spinner" aria-hidden="true" />
      {label}
    </p>
  );
}

export function Message({ title, children }) {
  return (
    <div className="status card">
      <h2>{title}</h2>
      {children}
    </div>
  );
}

export function LoadError({ message, onRetry }) {
  return (
    <div className="status card" role="alert">
      <h2>This could not be loaded</h2>
      <p>{message}</p>
      <button type="button" className="button secondary" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
