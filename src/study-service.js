import {fullStudy, validStudy} from './study-mode.js';

export const studyEndpoint = import.meta.env.VITE_GOOGLE_SCRIPT_URL?.trim() || '';

async function readResponse(response) {
  const result = await response.json().catch(() => null);
  if (!response.ok || !result || result.success === false) throw new Error(result?.error || 'The study service could not be reached. Please retry.');
  return result;
}
export async function loadStudyConfiguration(signal) {
  if (!studyEndpoint) return {mode:'full', available:false};
  const url = new URL(studyEndpoint);
  url.searchParams.set('action', 'configuration');
  url.searchParams.set('_', String(Date.now()));
  const result = await readResponse(await fetch(url, {signal:signal?AbortSignal.any([signal,AbortSignal.timeout(45000)]):AbortSignal.timeout(45000), redirect:'follow'}));
  // Older deployments safely retain their existing Full behavior until upgraded.
  if (!['full','round-robin'].includes(result.mode)) return {mode:'full', available:false};
  return {...result, available:true};
}
export async function postStudyAction(payload) {
  if (!studyEndpoint) throw new Error('Configure VITE_GOOGLE_SCRIPT_URL and deploy the latest Apps Script to use admin settings.');
  return readResponse(await fetch(studyEndpoint, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify(payload), redirect:'follow', signal:AbortSignal.timeout(45000)}));
}
export async function startStudySession(participantId, signal) {
  const config = await loadStudyConfiguration(signal);
  if (config.mode === 'full') return {...fullStudy};
  const result = await postStudyAction({action:'assign_scenario', participantId});
  if (!validStudy(result.study)) throw new Error('The server did not return a valid use-case assignment. Please retry.');
  return result.study;
}
