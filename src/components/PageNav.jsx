export function PageNav({ pages, activePage, onPageChange }) {
  return (
    <nav className="page-nav" aria-label="Page navigation">
      {Object.entries(pages).map(([key, label]) => (
        <button
          key={key}
          type="button"
          className={activePage === key ? "active" : ""}
          onClick={() => onPageChange(key)}
        >
          {label}
        </button>
      ))}
    </nav>
  );
}
