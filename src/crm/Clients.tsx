import { useNavigate } from 'react-router';
import { money, num } from '../lib/format';
import { useCrm } from './data';
import { Page } from './ui';

export function Clients() {
  const { workspaces, switchTo } = useCrm();
  const go = useNavigate();
  const fees = workspaces.reduce((n, w) => n + (w.monthly_fee_cents ?? 0), 0);
  return (
    <Page title="All clients" sub={`${workspaces.length} clients, ${money(fees)} a month in management fees. Each client’s data is kept separate, and their own login opens only their workspace.`}>
      <div className="table"><table>
        <thead><tr><th>Client</th><th>Package</th><th className="r">Monthly fee</th><th className="r">Leads, 30 days</th><th className="r">Revenue, 30 days</th><th className="r">Open pipeline</th><th className="r">Overdue tasks</th><th><span className="sr">Open</span></th></tr></thead>
        <tbody>{workspaces.map((w) => <tr key={w.id}><td><b className="client"><i style={{ background: w.accent }} />{w.name}</b><small>{w.industry}</small></td><td>{w.plan}</td><td className="r">{money(w.monthly_fee_cents ?? 0)}</td><td className="r">{num(w.leads_30)}</td><td className="r">{money(w.revenue_30_cents)}</td><td className="r">{money(w.open_value_cents)}<small>{w.open_deals} deals</small></td><td className="r">{w.overdue || 'None'}</td><td className="r"><button className="b small" onClick={() => { switchTo(w.id); go('/crm'); }}>Open<span className="sr"> {w.name}</span></button></td></tr>)}</tbody>
      </table></div>
    </Page>
  );
}
