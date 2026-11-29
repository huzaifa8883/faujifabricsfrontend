import { useEffect, useRef, useState } from 'react';
import { Wallet, Plus, Pencil, Trash2, X, Loader2 } from 'lucide-react';
import StatCard from '../components/StatCard';
import { useAuth } from '../context/AuthContext';
import * as api from '../services/api';
export const money = (n) => `Rs. ${Number(n).toLocaleString('en-PK',{minimumFractionDigits:2,maximumFractionDigits:2})}`;
export const localDate = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const categories = ['Rent','Salary','Utilities','Transport','Marketing','Misc'];
const blank = () => ({title:'',category:'Misc',amount:'',expense_date:localDate(),notes:''});
const errorText = (e) => e.response?.data?.error || 'Request failed. Please try again.';
export default function Expenses(){
  const {can}=useAuth();
  const [filters,setFilters]=useState({from:'',to:'',category:''});
  const [page,setPage]=useState(1), [revision,refresh]=useState(0);
  const [data,setData]=useState(null), [error,setError]=useState(''), [loading,setLoading]=useState(true);
  const [form,setForm]=useState(null), [editing,setEditing]=useState(null), [busy,setBusy]=useState(false), [formError,setFormError]=useState('');
  const dialog=useRef(null);
  useEffect(()=>{
    let active=true; setLoading(true); setError(''); setData(null);
    api.getExpenses({...filters,page}).then(({data})=>{if(active){setData(data); if(page>1 && !data.items.length)setPage(page-1);}}).catch(e=>{if(active)setError(errorText(e));}).finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[filters,page,revision]);
  useEffect(()=>{if(form && !dialog.current?.open)dialog.current?.showModal(); else if(!form && dialog.current?.open)dialog.current.close();},[form]);
  const changeFilter=(key,value)=>{setPage(1);setFilters(f=>({...f,[key]:value}));};
  const open=(item)=>{setEditing(item?.id ?? null);setForm(item?{title:item.title,category:item.category,amount:item.amount_text ?? String(item.amount),expense_date:item.expense_date,notes:item.notes}:blank());setFormError('');};
  const close=()=>{if(!busy)setForm(null);};
  const save=async(e)=>{e.preventDefault();if(busy)return;setBusy(true);setFormError('');try{if(editing)await api.updateExpense(editing,form);else await api.createExpense(form);setForm(null);refresh(v=>v+1);}catch(e){setFormError(errorText(e));}finally{setBusy(false);}};
  const remove=async(item)=>{if(busy || !window.confirm(`Permanently delete expense “${item.title}”?`))return;setBusy(true);try{await api.deleteExpense(item.id);refresh(v=>v+1);}catch(e){setError(errorText(e));}finally{setBusy(false);}};
  return <div className="p-4 sm:p-6 lg:p-8 space-y-5 animate-fade-in">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold text-white flex gap-2 items-center"><Wallet className="text-cyan-400" size={21}/> Office Expenses</h2><p className="text-sm text-slate-400">Track and manage operating costs.</p></div>{can('expenses','create')&&<button className="btn-primary" disabled={busy} onClick={()=>open()}><Plus size={16}/> Add Expense</button>}</div>
    <div className="grid sm:grid-cols-2 gap-4"><StatCard icon={Wallet} label="Filtered expense total" value={data?money(data.total):'—'} accent="amber"/><StatCard label="Matching records" value={data?.count??'—'}/></div>
    <div className="glass-card p-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 items-end">
      <label className="text-sm text-slate-300">From<input type="date" className="input-field mt-1" value={filters.from} onChange={e=>changeFilter('from',e.target.value)}/></label>
      <label className="text-sm text-slate-300">To<input type="date" className="input-field mt-1" value={filters.to} onChange={e=>changeFilter('to',e.target.value)}/></label>
      <label className="text-sm text-slate-300">Category<select className="input-field mt-1" value={filters.category} onChange={e=>changeFilter('category',e.target.value)}><option value="">All categories</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
      <button className="btn-secondary" onClick={()=>{setPage(1);setFilters({from:'',to:'',category:''});}}>Clear filters</button>
    </div>
    {error&&<div role="alert" className="glass-card p-4 text-rose-300">{error} <button className="btn-secondary ml-2" onClick={()=>refresh(v=>v+1)}>Retry</button></div>}
    {loading?<div className="flex gap-2 justify-center py-12 text-slate-400"><Loader2 className="animate-spin"/> Loading expenses…</div>:data&&<div className="glass-card overflow-hidden"><div className="overflow-x-auto"><table className="w-full text-sm text-left text-slate-300"><thead className="bg-white/5 text-slate-400"><tr>{['Date','Title','Category','Amount','Notes','Actions'].map(t=><th className="p-3 whitespace-nowrap" key={t}>{t}</th>)}</tr></thead><tbody>{data.items.map(item=><tr key={item.id} className="border-t border-white/10"><td className="p-3 whitespace-nowrap">{item.expense_date}</td><td className="p-3 text-white break-words min-w-[140px]">{item.title}</td><td className="p-3">{item.category}</td><td className="p-3 whitespace-nowrap text-amber-300">{money(item.amount_text??item.amount)}</td><td className="p-3 min-w-[140px] break-words">{item.notes||'—'}</td><td className="p-3"><div className="flex gap-2">{can('expenses','edit')&&<button disabled={busy} aria-label="Edit expense" className="btn-secondary" onClick={()=>open(item)}><Pencil size={15}/></button>}{can('expenses','delete')&&<button disabled={busy} aria-label="Delete expense" className="btn-secondary text-rose-300" onClick={()=>remove(item)}><Trash2 size={15}/></button>}</div></td></tr>)}</tbody></table></div>{!data.items.length&&<p className="p-8 text-center text-slate-400">No expenses found.</p>}<div className="p-3 flex items-center justify-between gap-2 text-sm text-slate-400"><button className="btn-secondary disabled:opacity-40" disabled={page===1} onClick={()=>setPage(p=>p-1)}>Previous</button><span>Page {page} of {Math.max(1,Math.ceil(data.count/50))}</span><button className="btn-secondary disabled:opacity-40" disabled={page*50>=data.count} onClick={()=>setPage(p=>p+1)}>Next</button></div></div>}
    <dialog ref={dialog} onCancel={e=>{e.preventDefault();close();}} className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-white/10 bg-slate-900 text-white p-0 backdrop:bg-black/70 backdrop:backdrop-blur-sm max-h-[90vh] overflow-y-auto" aria-labelledby="expense-heading">
      {form&&<form onSubmit={save} className="p-5 space-y-4"><div className="flex justify-between items-center"><h3 id="expense-heading" className="text-lg font-bold">{editing?'Edit Expense':'Add Expense'}</h3><button type="button" aria-label="Close" disabled={busy} onClick={close}><X size={20}/></button></div>
      <fieldset disabled={busy} className="space-y-3"><label className="block text-sm text-slate-300">Title<input autoFocus required maxLength={200} className="input-field mt-1" value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))}/></label>
      <label className="block text-sm text-slate-300">Category<select className="input-field mt-1" value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
      <label className="block text-sm text-slate-300">Amount (Rs.)<input required type="number" min="0.01" max="9999999999.99" step="0.01" className="input-field mt-1" value={form.amount} onChange={e=>setForm(f=>({...f,amount:e.target.value}))}/></label>
      <label className="block text-sm text-slate-300">Expense date<input required type="date" className="input-field mt-1" value={form.expense_date} onChange={e=>setForm(f=>({...f,expense_date:e.target.value}))}/></label>
      <label className="block text-sm text-slate-300">Notes<textarea maxLength={2000} rows={3} className="input-field mt-1" value={form.notes} onChange={e=>setForm(f=>({...f,notes:e.target.value}))}/></label></fieldset>
      {formError&&<p role="alert" className="text-rose-300 text-sm">{formError}</p>}<div className="flex justify-end gap-2"><button type="button" disabled={busy} onClick={close} className="btn-secondary">Cancel</button><button disabled={busy} className="btn-primary" type="submit">{busy?'Saving…':'Save Expense'}</button></div></form>}
    </dialog>
  </div>;
}
