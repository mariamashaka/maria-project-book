import BudgetCard from './BudgetCard.jsx';
import TopBar from './TopBar.jsx';

// Вкладка «Бюджет»: деньги каждого проекта отдельно, без общего котла.
export default function Budgets({ book }) {
  const { projects } = book.data;
  const withBudget = projects.filter((p) => p.budget);
  const without = projects.filter((p) => !p.budget);
  return (
    <>
      <TopBar title="Бюджет" />
      <main>
        {!withBudget.length && <p className="hint">Пока ни у одного проекта нет бюджета.</p>}
        {withBudget.map((p) => (
          <section key={p.id}>
            <h2>{p.title}</h2>
            <BudgetCard project={p} />
          </section>
        ))}
        {without.length > 0 && <h2>Добавить бюджет</h2>}
        {without.map((p) => <a key={p.id} className="add link" href={`#b/${p.id}`}>+ {p.title}</a>)}
      </main>
    </>
  );
}
