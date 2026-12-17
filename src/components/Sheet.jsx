// Окошко снизу для редактирования.
export default function Sheet({ title, onClose, onSubmit, children }) {
  return (
    <div className="overlay" onClick={onClose}>
      <form className="sheet" noValidate onClick={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
        <h2>{title}</h2>
        {children}
        <button className="primary">Сохранить</button>
        <button type="button" onClick={onClose}>Отмена</button>
      </form>
    </div>
  );
}
