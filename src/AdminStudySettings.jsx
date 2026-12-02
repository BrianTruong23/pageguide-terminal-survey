import React, {useEffect, useRef, useState} from 'react';
import {Check, LoaderCircle, Settings2, X} from 'lucide-react';
import {caseLetters} from './study-mode.js';
import {loadStudyConfiguration, postStudyAction} from './study-service.js';

export default function AdminStudySettings({onClose, onStartNew}) {
  const dialog=useRef(null);
  const [config,setConfig]=useState(null), [mode,setMode]=useState('full'), [key,setKey]=useState('');
  const [loading,setLoading]=useState(true), [saving,setSaving]=useState(false), [error,setError]=useState(''), [saved,setSaved]=useState(false);
  useEffect(()=>{
    const element=dialog.current; element.showModal(); const controller=new AbortController();
    loadStudyConfiguration(controller.signal).then(value=>{setConfig(value);setMode(value.mode)}).catch(e=>{if(e.name!=='AbortError')setError(e.message)}).finally(()=>setLoading(false));
    return ()=>{controller.abort();if(element.open)element.close()};
  },[]);
  async function save(event){event.preventDefault();setSaving(true);setError('');setSaved(false);
    try{const result=await postStudyAction({action:'admin_set_mode',adminKey:key,mode});setConfig(result);setKey('');setSaved(true)}catch(e){setError(e.message)}finally{setSaving(false)}
  }
  function startNew(){if(window.confirm('Start a new participant in this browser? This clears the current local study draft. Download any responses you need first.'))onStartNew()}
  return <dialog ref={dialog} className="admin-study-dialog" aria-labelledby="admin-settings-title" onCancel={event=>{if(saving)event.preventDefault()}} onClose={onClose}>
    <div className="admin-settings-header"><span className="section-icon"><Settings2 size={20}/></span><div><h2 id="admin-settings-title">Study settings</h2><p>Admin only · Applies to new participants</p></div><button type="button" aria-label="Close study settings" disabled={saving} onClick={()=>dialog.current.close()}><X size={20}/></button></div>
    {loading?<p className="admin-loading"><LoaderCircle size={17} className="submission-spinner"/> Loading settings…</p>:<form onSubmit={save}>
      <fieldset disabled={saving}><legend>Survey version</legend>{[{value:'full',label:'Full',description:'All three use cases are required.'},{value:'round-robin',label:'Round Robin',description:'One assigned use case is required. Rotate A → B → C from completed short-survey records.'}].map(option=><label className={`admin-mode-option ${mode===option.value?'selected':''}`} key={option.value}><input type="radio" name="studyMode" value={option.value} checked={mode===option.value} onChange={()=>{setMode(option.value);setSaved(false)}}/><span><strong>{option.label}</strong><small>{option.description}</small></span></label>)}
      <label className="field-label" htmlFor="study-admin-key">Admin key</label><input id="study-admin-key" type="password" autoComplete="off" value={key} onChange={event=>setKey(event.target.value)} placeholder="Key from the Apps Script showAdminKey function" required/><p className="hint">This key is checked on the server and is never saved in browser storage. Existing participants keep their current version and assignment.</p></fieldset>
      {config?.available===false&&<p className="admin-warning">Deploy the latest Apps Script and run setupStudy before changing the study mode.</p>}
      {Number.isInteger(config?.nextScenario)&&<p className="admin-next-case">Next completed-record rotation: <strong>Use case {caseLetters[config.nextScenario]}</strong></p>}
      {error&&<p className="field-error" role="alert">{error}</p>}
      {saved&&<div className="admin-saved" role="status"><Check size={17}/><span>Saved: {mode==='full'?'Full':'Round Robin'}. New participants will use this version.</span></div>}
      <div className="admin-settings-actions"><button className="primary-button" type="submit" disabled={saving||!key.trim()}>{saving?<LoaderCircle size={16} className="submission-spinner"/>:<Check size={16}/>} {saving?'Saving…':'Save mode'}</button>{saved&&<button className="back-button" type="button" onClick={startNew}>Start new participant here</button>}</div>
    </form>}
  </dialog>;
}
