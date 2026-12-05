import {useEffect,useState} from 'react';
import {blindEvBands,type BlindAudit,type BlindHistory,type BlindStudyReport,type PricingReport} from './shared/blind-study';
import {individualSports} from './shared/individual-sports';
import {dateTime} from './shared/format';

const probability=new Intl.NumberFormat('it-IT',{style:'percent',maximumFractionDigits:1});
const odds=new Intl.NumberFormat('it-IT',{minimumFractionDigits:2,maximumFractionDigits:2});
const weekDate=new Intl.DateTimeFormat('it-IT',{dateStyle:'medium',timeZone:'UTC'});

function StudyHistory({history,scheduled,checkedAt,selectWeek}:{history:BlindHistory;scheduled:boolean;checkedAt:string;selectWeek:(week:string)=>void}){
  return <div>
    <h3>Storico e confronto nel tempo · Tennis tavolo</h3>
    {scheduled&&<p>{checkedAt<history.startsAt?`Dal ${dateTime(history.startsAt)} la raccolta prosegue ogni 20 minuti.`:'Raccolta programmata ogni 20 minuti.'}</p>}
    <p>Periodi di 12 settimane UTC, per data della previsione. Il punteggio Brier confronta le probabilità sulle stesse partite con inizio verificato. Più è basso, meglio è.</p>
    {history.older&&<button className="text-button" onClick={()=>selectWeek(history.older!)}>Settimane precedenti</button>}
    {history.newer&&<button className="text-button" onClick={()=>selectWeek(history.newer!)}>Settimane successive</button>}
    {history.weeks.map((row,index)=><details key={row.from} open={index===0}>
      <summary>Settimana del {weekDate.format(new Date(row.from))} · {row.recorded} registrate</summary>
      <p>Esatto {row.exact} · Sbagliato {row.incorrect} · In attesa {row.pending} · Esclusi {row.invalid}</p>
      <p>Con inizio verificato · Esatto {row.verifiedExact} · Sbagliato {row.verifiedIncorrect}</p>
      {row.paired>0&&<p>Brier su {row.paired} partite · Modello {row.brier?.toFixed(4)} · Bet365 {row.marketBrier?.toFixed(4)}</p>}
      {!!row.recheckedPrices?.observed&&<div>
        <p>Quote recuperate al ricontrollo · {row.recheckedPrices.observed} partite, {row.recheckedPrices.pairs} con entrambe le quote</p>
        {row.recheckedPrices.comparison&&<p>Brier su {row.recheckedPrices.comparison.count} partite verificate con entrambe le quote recuperate · Modello {row.recheckedPrices.comparison.modelBrier.toFixed(4)} · Bet365 {row.recheckedPrices.comparison.marketBrier.toFixed(4)} · Variante sperimentale 90% Bet365 e 10% modello {row.recheckedPrices.comparison.candidateBrier.toFixed(4)}</p>}
      </div>}
      {row.peer&&<p>Brier su {row.peer.count} partite comuni ai tre metodi · Modello {row.peer.modelBrier.toFixed(4)} · Elo {row.peer.eloBrier.toFixed(4)} · Bet365 {row.peer.marketBrier.toFixed(4)}</p>}
      {row.candidate&&<p>Brier su {row.candidate.count} partite del nuovo test · Bet365 con correzione sportiva 25% {row.candidate.brier.toFixed(4)} · Bet365 {row.candidate.marketBrier.toFixed(4)}</p>}
      {row.external&&<p>Brier su {row.external.count} partite del test esterno Elo · Calibrato {row.external.brier.toFixed(4)} · Elo {row.external.eloBrier.toFixed(4)} · Bet365 {row.external.marketBrier.toFixed(4)}</p>}
      {row.agreement&&<p>Correzione sportiva quando i favoriti coincidono · {row.agreement.count} confronti, {row.agreement.disagreements} favoriti in disaccordo · Brier variante {row.agreement.brier.toFixed(4)} · Modello {row.agreement.sportsBrier.toFixed(4)} · Bet365 {row.agreement.marketBrier.toFixed(4)}</p>}
      {row.disagreements.some(band=>band.available>0)&&<ul className="competition-list">
        {row.disagreements.filter(band=>band.available>0).map(band=><li key={band.minimum}><span>
          <strong>Sfavorito Bet365 da {odds.format(band.minimum)}{band.maximum===null?' in su':` a meno di ${odds.format(band.maximum)}`}</strong>
          <small>{band.available} confrontabili · {band.n} selezionate dal modello · Esatto {band.exact} · Sbagliato {band.wrong}</small>
          {band.roi!==null&&<small>Rendimento teorico {probability.format(band.roi)} · Quota media esatti {band.meanExactOdds===null?'—':odds.format(band.meanExactOdds)} · Sbagliati {band.meanWrongOdds===null?'—':odds.format(band.meanWrongOdds)}</small>}
          {band.consensus.available>0&&<small>Confermate da Elo · {band.consensus.n} su {band.consensus.available} valutabili · Esatto {band.consensus.exact} · Sbagliato {band.consensus.wrong}</small>}
        </span></li>)}
      </ul>}
    </details>)}
    <details>
      <summary>Ultimi risultati salvati ({history.recent.length})</summary>
      {history.recent.length===0&&<p>In attesa dei primi esiti.</p>}
      <ul className="competition-list">{history.recent.map(row=><li key={row.id}><span>
        <strong>{row.home} – {row.away}</strong>
        <small>{row.league} · Fine {dateTime(row.finishedAt)} · Vincitore {row[row.winner]}</small>
        {row.sets&&<small>Set in ordine {row.sets.map(([home,away])=>`${home}–${away}`).join(', ')}</small>}
        <small>{row.prediction==='exact'?'Esatto':row.prediction==='wrong'?'Sbagliato':'Parità di stima'} · {row.status==='verified'?'Inizio verificato':'Esito ricevuto, inizio da verificare'}</small>
        <small>Previsione del {dateTime(new Date(row.seenAt).toISOString())} · {row.model} · {probability.format(row.homeProbability)} / {probability.format(1-row.homeProbability)}</small>
        {row.peerHomeProbability!==undefined&&<small>Elo · {probability.format(row.peerHomeProbability)} / {probability.format(1-row.peerHomeProbability)}</small>}
        {row.marketBlend25HomeProbability!==undefined&&<small>Test con correzione sportiva 25% · {probability.format(row.marketBlend25HomeProbability)} / {probability.format(1-row.marketBlend25HomeProbability)}</small>}
        <small>Bet365 · {row.homeOdds===null?'Quota assente':odds.format(row.homeOdds)} / {row.awayOdds===null?'Quota assente':odds.format(row.awayOdds)}</small>
      </span></li>)}</ul>
    </details>
  </div>;
}

const marketLabel=(key:string)=>{
  if(key==='winner')return 'Vincente partita';
  if(key==='first-set')return 'Vincente primo set';
  if(key==='first-set-points-over-19.5')return 'Punti primo set · 19,5';
  const line=key.match(/\d+(\.\d+)?$/)?.[0]?.replace('.',',')??'';
  if(key.startsWith('sets-over-'))return 'Totale set · '+line;
  if(key.startsWith('points-over-'))return 'Totale punti · '+line;
  if(key.startsWith('home-set-handicap-'))return 'Handicap set A · '+(key.includes('minus')?'−':'+')+line;
  if(key.startsWith('home-point-handicap-'))return 'Handicap punti A · '+(key.includes('minus')?'−':'+')+line;
  return key;
};

function PricingResearch({report}:{report:PricingReport|null}){
  const [minimum,setMinimum]=useState('1.30');
  const [preferTwo,setPreferTwo]=useState(false);
  const rows=(report?.recent??[]).filter(row=>row.odds>=(Number(minimum)||1.30))
    .sort((a,b)=>preferTwo?(Math.abs(a.odds-2)-Math.abs(b.odds-2)||b.stressed-a.stressed):b.stressed-a.stressed);
  return <details>
    <summary>Studio prezzi Setka Cup</summary>
    <h3>Opportunità ADM verificate</h3>
    <p>Nessuna disponibile. MoviOdds legge bet365.com.au e la disponibilità su bet365.it resta da confermare. Operatori indipendenti nel consenso: 0.</p>
    <h4>Prezzi osservati · Simulazione</h4>
    <p>Quote del feed archiviate agli orari indicati. Il test di tenuta sottrae 5 punti alla probabilità e riduce del 5% l’incasso netto della quota. È un’analisi di sensibilità.</p>
    <label>Quota minima <input type="number" min="1.01" step=".01" value={minimum} onChange={e=>setMinimum(e.target.value)}/></label>{' '}
    <label><input type="checkbox" checked={preferTwo} onChange={e=>setPreferTwo(e.target.checked)}/> Preferisci quote vicino a 2,00</label>
    {report===null?<p>Registro dei prezzi temporaneamente indisponibile.</p>:rows.length===0?<p>Nessuna osservazione con EV nominale positivo per il filtro scelto.</p>:
      <div className="pricing-table"><table>
        <thead><tr>{['Partita','Mercato e selezione','Fonte e orario','Quota','Mercato senza margine','Modello','Quota equa','EV e sensibilità'].map(title=><th scope="col" key={title}>{title}</th>)}</tr></thead>
        <tbody>{rows.map(row=><tr key={JSON.stringify([row.eventId,row.marketKey,row.side])}>
          <th scope="row">{row.event}</th>
          <td>{marketLabel(row.market)}<br/>{row.side} · {row.line==='To Win'?'Vincente':row.line}</td>
          <td>{row.source} · {row.site}<br/>Prezzo {dateTime(row.quotedAt)}<br/>Rilevato {dateTime(row.observedAt)}</td>
          <td>{odds.format(row.odds)}</td>
          <td>{probability.format(row.marketProbability)}<br/><small>Metodo potenza {probability.format(row.power)}</small></td>
          <td>{probability.format(row.model)}</td>
          <td>{odds.format(row.fair)}</td>
          <td>{probability.format(row.ev)}<br/>{probability.format(row.stressed)} sotto stress<br/><small>{row.trial?'Candidato simulato':'Fuori dalla regola di simulazione'}</small></td>
        </tr>)}</tbody>
      </table></div>}
    {!!report?.coverage.length&&<p>Copertura nelle ultime 150 osservazioni del registro<br/>{report.coverage.map(row=><span key={row.market}>{marketLabel(row.market)} · {row.fixtures} incontri, {row.withModel} stime su {row.snapshots} letture<br/></span>)}</p>}
    {!!report?.summary.length&&<ul className="competition-list">{report.summary.map(row=><li key={row.market}><span>
      <strong>{marketLabel(row.market)} · Registro simulato recente</strong>
      <small>{row.records} selezioni · {row.settled} verificate · {row.exact} esatte · Chiusura confrontabile {row.closing} · Quota dopo 60–180 s {row.delay}</small>
      {row.simulatedRoi!==null&&<small>ROI teorico sul sottoinsieme verificato {probability.format(row.simulatedRoi)} · Drawdown {row.drawdown?.toFixed(2)} unità</small>}
      {row.roiLower!==null&&row.roiUpper!==null&&<small>Intervallo ROI {probability.format(row.roiLower)} – {probability.format(row.roiUpper)}</small>}
      {row.brier!==null&&<small>Brier {row.brier.toFixed(4)} · Log loss {row.logLoss?.toFixed(4)} · Errore di calibrazione {row.ece?.toFixed(4)}</small>}
      {row.clv!==null&&<small>Vantaggio medio rispetto alla probabilità equa di chiusura {probability.format(row.clv)}</small>}
      {row.delayedRoi!==null&&<small>ROI teorico dopo ritardo {probability.format(row.delayedRoi)}</small>}
    </span></li>)}</ul>}
  </details>;
}

function CalibrationBands({bands}:{bands:BlindAudit['calibration']}){
  return <details>
    <summary>Calibrazione per fascia di quota</summary>
    <p>Confronto sugli stessi esiti con inizio verificato. La probabilità media si confronta con la frequenza di vittoria. Un Brier più basso indica stime migliori.</p>
    <ul className="competition-list">{bands.map(band=><li key={band.label}><span>
      <strong>{band.label} · {band.n} esiti su {band.matches} partite</strong>
      {band.model&&band.market&&<>
        <small>Vittorie osservate {probability.format(band.model.wins/band.n)} · Stima media modello {probability.format(band.model.mean)} · Bet365 {probability.format(band.market.mean)}</small>
        <small>Brier modello {band.model.brier.toFixed(4)} · Bet365 {band.market.brier.toFixed(4)}</small>
        {band.model.ev.filter(row=>row.minimum>0).map(row=><small key={row.minimum}>EV sopra +{probability.format(row.minimum)} · {row.wins} esatte · {row.losses} sbagliate</small>)}
      </>}
      {band.prospective.candidate&&band.prospective.market&&band.prospective.model
        ?<small>Variante su {band.prospective.n} esiti comuni · Brier variante {band.prospective.candidate.brier.toFixed(4)} · Modello {band.prospective.model.brier.toFixed(4)} · Bet365 {band.prospective.market.brier.toFixed(4)}. Vittorie osservate {probability.format(band.prospective.candidate.wins/band.prospective.n)} · Stima variante {probability.format(band.prospective.candidate.mean)}.</small>
        :<small>Variante in attesa di esiti verificati in questa fascia.</small>}
      {band.prospective.candidate?.ev.filter(row=>row.minimum>0).map(row=>{
        const baseline=band.prospective.model?.ev.find(item=>item.minimum===row.minimum);
        return <small key={row.minimum}>Campione comune · EV sopra +{probability.format(row.minimum)} · Modello {baseline?.wins} esatte e {baseline?.losses} sbagliate · Variante {row.wins} esatte e {row.losses} sbagliate</small>;
      })}
    </span></li>)}</ul>
  </details>;
}

function FullWinnerArchive({token}:{token:string}){
  const [audit,setAudit]=useState<BlindAudit>();
  const [busy,setBusy]=useState<'summary'|'csv'|null>(null);
  const [error,setError]=useState('');
  async function load(format:'summary'|'csv') {
    if(busy)return;
    setBusy(format);setError('');
    try{
      const response=await fetch('/api/blind-study?archive='+format,{headers:{Authorization:`Bearer ${token}`},signal:AbortSignal.timeout(30_000)});
      if(!response.ok)throw Error();
      if(format==='summary'){setAudit(await response.json() as BlindAudit);return;}
      const url=URL.createObjectURL(await response.blob());
      const link=document.createElement('a');
      link.href=url;link.download='ping-pong-archivio-vincente.csv';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(url),10_000);
    }catch{setError('Archivio temporaneamente non disponibile. Riprova.');}
    finally{setBusy(null);}
  }
  return <details>
    <summary>Archivio completo e studio per soglie EV</summary>
    <p>EV = probabilità del modello × quota Bet365 − 1. Per ciascuna soglia consideriamo una selezione per partita e applichiamo la quota minima del gruppo. Esatto e Sbagliato richiedono inizio verificato.</p>
    <div className="quote-toolbar">
      <button className="secondary" disabled={busy!==null} onClick={()=>load('summary')}>Aggiorna riepilogo</button>
      <button className="secondary" disabled={busy!==null} onClick={()=>load('csv')}>Scarica tutte le partite (CSV)</button>
    </div>
    {busy&&<p role="status">Caricamento archivio…</p>}
    {error&&<p role="alert" className="error">{error}</p>}
    {audit&&<>
      <p>{audit.recorded} partite registrate · {audit.withPrice} con quota · da {dateTime(audit.from??undefined)} a {dateTime(audit.until??undefined)}.</p>
      {audit.paired>0&&<p>Brier su {audit.paired} partite · Modello {audit.brier?.toFixed(4)} · Bet365 {audit.marketBrier?.toFixed(4)}.</p>}
      <ul className="competition-list">{blindEvBands.map(({key,label})=>{
        const row=audit.bands[key],peer=audit.peerConfirmed[key],baseline=audit.peerBaseline[key],settled=row.exact+row.wrong;
        return <li key={key}><span>
          <strong>{label}</strong>
          <small>{row.registered} selezioni · {row.exact} esatte · {row.wrong} sbagliate · {settled?probability.format(row.exact/settled)+' esatte sui verificati':'nessun esito verificato'}</small>
          <small>{row.pending} in attesa · {row.unverified} con inizio da verificare · {row.invalid} escluse{row.roi!==null?' · ROI simulato '+probability.format(row.roi):''}</small>
          {peer.eligible>0&&<small>Su {peer.eligible} partite valutabili con entrambi i modelli · solo modello {baseline.exact} esatte e {baseline.wrong} sbagliate · entrambi oltre soglia {peer.exact} esatte e {peer.wrong} sbagliate</small>}
        </span></li>;
      })}</ul>
      <CalibrationBands bands={audit.calibration}/>
      <details><summary>Per versione del modello</summary><ul className="competition-list">{audit.models.map(row=><li key={row.model}>
        <span><strong>{row.model} · {row.n} partite</strong>{blindEvBands.map(({key,label})=><small key={key}>{label} · {row.bands[key].registered} selezioni · {row.bands[key].exact} esatte · {row.bands[key].wrong} sbagliate</small>)}</span>
      </li>)}</ul></details>
    </>}
  </details>;
}

export function BlindStudy({token}:{token?:string}) {
  const [report,setReport]=useState<BlindStudyReport>();
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [revision,setRevision]=useState(0);
  const [historyWeek,setHistoryWeek]=useState('');
  useEffect(()=>{
    if(!token)return;
    const controller=new AbortController();
    fetch(historyWeek?`/api/blind-study?historyWeek=${encodeURIComponent(historyWeek)}`:'/api/blind-study',
      {headers:{Authorization:`Bearer ${token}`},signal:controller.signal})
      .then(async response=>{
        if(!response.ok)throw Error();
        const value=await response.json() as BlindStudyReport;
        if(!controller.signal.aborted){setReport(value);setError('');}
      }).catch(()=>{if(!controller.signal.aborted)setError('Stato del test a risultato coperto temporaneamente indisponibile.');});
    return()=>controller.abort();
  },[token,revision,historyWeek]);
  async function collect() {
    if(!token||busy)return;
    setBusy(true);setError('');
    try{
      const response=await fetch('/api/blind-study',{method:'POST',headers:{Authorization:`Bearer ${token}`},signal:AbortSignal.timeout(185_000)});
      if(!response.ok)throw Error();
      setRevision(value=>value+1);
    }catch{setError('Raccolta non confermata. Aggiorna lo stato per vedere i dati già salvati.');}
    finally{setBusy(false);}
  }
  return <section className="panel" aria-labelledby="blind-study-title">
    <h2 id="blind-study-title">Test a risultato coperto · Vincente</h2>
    <p>Prima dell’inizio salviamo la probabilità e le quote Bet365 quando disponibili. Gli esiti arrivano dopo la partita.</p>
    {error&&<p role="alert" className="error">{error}</p>}
    {!report&&!error&&<p role="status">Caricamento del test…</p>}
    {report&&<>
      <p>{report.scheduled?'Raccolta giornaliera attiva.':'Raccolta giornaliera non configurata.'} Ultimo controllo {dateTime(report.checkedAt)}.</p>
      {report.today&&<details open>
        <summary>Partite di oggi per torneo · {report.today.recorded}</summary>
        <p>{weekDate.format(new Date(report.today.date))} · {report.today.withPrice} con quote. Giorno italiano, in base all’orario d’inizio registrato.</p>
        <ul className="competition-list">{report.today.tournaments.map(row=><li key={row.league}><span>
          <strong>{row.league} · {row.recorded} partite</strong>
          <small>Con quote {row.withPrice} · In attesa {row.pending} · Inizio verificato {row.verified}</small>
          <small>Esatti {row.exact} · Sbagliati {row.incorrect} secondo gli esiti ricevuti</small>
          {row.paired>0&&<small>Brier su {row.paired} partite · Modello {row.brier?.toFixed(4)} · Bet365 {row.marketBrier?.toFixed(4)}</small>}
          <small>Variante salvata per {row.variantRegistered} partite{row.variant
            ? ` · Brier su ${row.variant.count} confronti comuni · Variante ${row.variant.brier.toFixed(4)} · Modello ${row.variant.sportsBrier.toFixed(4)} · Bet365 ${row.variant.marketBrier.toFixed(4)}`
            : ' · Confronto in attesa di esiti con inizio verificato'}</small>
        </span></li>)}</ul>
      </details>}
      {token&&<FullWinnerArchive token={token}/>}
      {report.weekly&&<div>
        <h3>Studio settimanale di tennis tavolo</h3>
        <p>Partite in programma fino al {dateTime(report.weekly.until)}.</p>
        <p>{report.weekly.recorded} registrate · {report.weekly.withPrice} con quote Bet365 · {report.weekly.pending} in attesa</p>
        <p>Esatto {report.weekly.exact} · Sbagliato {report.weekly.incorrect}. Con inizio verificato, {report.weekly.verifiedExact} esatti e {report.weekly.verifiedIncorrect} sbagliati.</p>
        {report.weekly.value>0&&<p>Favoriti del modello con EV positivo e inizio verificato · {report.weekly.exactValue} esatti su {report.weekly.value} · Rendimento teorico {report.weekly.theoreticalRoi?.toLocaleString('it-IT',{style:'percent',maximumFractionDigits:1})}.</p>}
        {report.weekly.closingPairs>0&&<p>{report.weekly.betterThanClosing} su {report.weekly.closingPairs} con quota iniziale sopra la quota equa successiva.</p>}
        {report.weeklyDisagreement&&<div>
          <h4>Quando modello e Bet365 indicano favoriti diversi</h4>
          <p>Solo esiti con inizio verificato, entrambe le quote e valore atteso positivo. La quota più alta identifica lo sfavorito Bet365.</p>
          {[{title:`Nuove previsioni dal ${dateTime(report.weeklyDisagreement.startsAt)}`,rows:report.weeklyDisagreement.forward},
            {title:'Previsioni raccolte prima di questo test',rows:report.weeklyDisagreement.earlier}].map(({title,rows})=><details key={title}>
            <summary>{title}</summary>
            <ul className="competition-list">{rows.map(row=><li key={row.minimum}><span>
              <strong>Da {row.minimum.toFixed(2).replace('.',',')}{row.maximum===null?' in su':` a meno di ${row.maximum.toFixed(2).replace('.',',')}`}</strong>
              <small>{row.available} quote confrontabili · {row.n} selezionate · {row.exact} esatte · {row.wrong} sbagliate</small>
              {row.roi!==null&&<small>Rendimento teorico {row.roi.toLocaleString('it-IT',{style:'percent',maximumFractionDigits:1})} · {row.days} {row.days===1?'giorno':'giorni'}</small>}
              {row.consensus.available>0&&<small>Confermate anche da Elo · {row.consensus.n} su {row.consensus.available} valutabili · {row.consensus.exact} esatte · {row.consensus.wrong} sbagliate{row.consensus.roi!==null?` · Rendimento teorico ${row.consensus.roi.toLocaleString('it-IT',{style:'percent',maximumFractionDigits:1})}`:''}</small>}
            </span></li>)}</ul>
          </details>)}
        </div>}
      </div>}
      {report.history&&<StudyHistory history={report.history} scheduled={report.scheduled} checkedAt={report.checkedAt} selectWeek={setHistoryWeek}/>}
      {report.pricing!==undefined&&<PricingResearch report={report.pricing}/>}
      <h3>Riepilogo per sport nel periodo mostrato</h3>
      <ul className="competition-list">{report.sports.map(row=><li key={row.sport}><span>
        <strong>{individualSports[row.sport]}</strong>
        <small>{row.recorded} registrati · {row.withPrice} con quota Bet365 · {row.pending} in attesa</small>
        <small>Esatto {row.exact} · Sbagliato {row.incorrect} · Esclusi {row.invalid}</small>
        <small>Con inizio effettivo verificato · Esatto {row.verifiedExact} · Sbagliato {row.verifiedIncorrect}</small>
        {row.paired>0&&<small>Brier su {row.paired} casi con entrambe le quote · Modello {row.brier?.toFixed(4)} · Bet365 {row.marketBrier?.toFixed(4)}</small>}
      </span></li>)}</ul>
      <p className="fine">Il confronto con Bet365 usa solo incontri con inizio effettivo verificato ed entrambe le quote registrate prima della partita. Le osservazioni senza esito restano in attesa.</p>
      {report.canRun&&report.enabled&&<button className="primary" disabled={busy} onClick={collect}>{busy?'Raccolta in corso…':'Registra nuove previsioni'}</button>}
    </>}
    <button className="text-button" disabled={busy} onClick={()=>setRevision(value=>value+1)}>Aggiorna stato del test</button>
  </section>;
}
