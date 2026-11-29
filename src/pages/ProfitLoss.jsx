import { useEffect,useState } from 'react';
import { DollarSign, TrendingUp, Wallet, Package, Calculator } from 'lucide-react';
import StatCard from '../components/StatCard';
import { getProfitLoss } from '../services/api';
import { money,localDate } from './Expenses';
function periodDates(period){
 const now=new Date(), y=now.getFullYear(),m=now.getMonth();
 if(period==='Last Month')return {from:localDate(new Date(y,m-1,1)),to:localDate(new Date(y,m,0))};
 if(period==='This Year')return {from:localDate(new Date(y,0,1)),to:localDate(now)};
 return {from:localDate(new Date(y,m,1)),to:localDate(now)};
}
const rows=[['revenue','Total Revenue',DollarSign,'cyan'],['cogs','Cost of Goods Sold',Package,'amber'],['gross_profit','Gross Profit',TrendingUp,'green'],['office_expenses','Total Office Expenses',Wallet,'amber'],['net_profit','Net Profit',Calculator,'green']];
export default function ProfitLoss(){
 const [period,setPeriod]=useState('This Month'),[dates,setDates]=useState(()=>periodDates('This Month'));
 const [data,setData]=useState(null),[error,setError]=useState(''),[loading,setLoading]=useState(true),[retry,setRetry]=useState(0);
 useEffect(()=>{let active=true;setData(null);setError('');if(!dates.from||!dates.to||dates.from>dates.to){setLoading(false);setError('Select a valid start and end date.');return;}setLoading(true);getProfitLoss(dates).then(r=>{if(active)setData(r.data);}).catch(e=>{if(active)setError(e.response?.data?.error||'Unable to load report.');}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[dates,retry]);
 return <section className="p-4 sm:p-6 lg:p-8 space-y-5 animate-fade-in"><div><h2 className="text-xl text-white font-bold">Profit &amp; Loss</h2><p className="text-sm text-slate-400">Completed sales less cost of goods and office expenses.</p></div>
 <div className="glass-card p-4 grid sm:grid-cols-3 gap-3"><label className="text-sm text-slate-300">Period<select className="input-field mt-1" value={period} onChange={e=>{const p=e.target.value;setPeriod(p);if(p!=='Custom')setDates(periodDates(p));}}>{['This Month','Last Month','Custom','This Year'].map(p=><option key={p}>{p}</option>)}</select></label>{[['from','From'],['to','To']].map(([key,label])=><label key={key} className="text-sm text-slate-300">{label}<input type="date" className="input-field mt-1" value={dates[key]} onChange={e=>{setPeriod('Custom');setDates(d=>({...d,[key]:e.target.value}));}}/></label>)}</div>
 {loading&&<p className="text-slate-400 py-10 text-center">Loading report…</p>}{error&&<div role="alert" className="glass-card p-4 text-rose-300">{error} <button className="btn-secondary" onClick={()=>setRetry(v=>v+1)}>Retry</button></div>}
 {data&&<><div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">{rows.map(([key,label,Icon,accent])=><StatCard key={key} icon={Icon} label={label} value={money(data[key])} accent={Number(data[key])<0?'red':accent}/>)}</div><div className="glass-card p-4 sm:p-5"><h3 className="font-semibold text-white mb-2">Income statement</h3><p className="text-xs text-slate-400 mb-4">{data.from} — {data.to}</p><table className="w-full text-sm text-slate-300"><thead><tr className="text-slate-400"><th className="text-left py-2">Description</th><th className="text-right py-2">Amount (PKR)</th></tr></thead><tbody>{rows.map(([key,label])=><tr key={key} className={`border-t border-white/10 ${key==='net_profit'?'font-bold bg-cyan-500/10':key==='gross_profit'?'font-semibold':''}`}><td className="py-3 pr-2">{label}</td><td className={`text-right py-3 whitespace-nowrap ${Number(data[key])<0?'text-rose-300':key==='net_profit'?'text-emerald-300':'text-white'}`}>{money(data[key])}</td></tr>)}</tbody></table></div></>}
 <p className="text-xs text-slate-500">Revenue excludes sales tax and includes discounts. COGS uses recorded historical profit; net profit excludes only recorded office expenses. Current month/year are to date.</p></section>;
}
