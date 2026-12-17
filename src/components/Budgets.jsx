import BudgetCard from './BudgetCard.jsx';
import TopBar from './TopBar.jsx';

// Вкладка «Бюджет»: деньги каждого проекта отдельно, без общего котла.
export default function Budgets({ book }) {
  const { projects } = book.data;
  const withBudget = projects.filter((p) => p.budget);
  const free = projects.filter((p) => p.free);
  const without = projects.filter((p) => !p.budget && !p.free);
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
        {free.length > 0 && <h2>Бесплатно ♡</h2>}
        {free.map((p) => <a key={p.id} className="card" href={`#p/${p.id}`}><b>{p.title}</b></a>)}
        {without.length > 0 && <h2>Добавить бюджет</h2>}
        {without.map((p) => <a key={p.id} className="add link" href={`#b/${p.id}`}>+ {p.title}</a>)}
      </main>
    </>
  );
}
