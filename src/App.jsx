import React, { useEffect, useMemo, useState } from "react";
import { initialState, legalMoves, playMove, gameStatus, inCheck, squareToName } from "./chess.js";

const glyphs = {
  wK:"♔", wQ:"♕", wR:"♖", wB:"♗", wN:"♘", wP:"♙",
  bK:"♚", bQ:"♛", bR:"♜", bB:"♝", bN:"♞", bP:"♟"
};
const formatTime = n => `${Math.floor(n/60).toString().padStart(2,"0")}:${(n%60).toString().padStart(2,"0")}`;

export default function App() {
  const [game,setGame]=useState(initialState);
  const [selected,setSelected]=useState(null);
  const [clocks,setClocks]=useState({w:600,b:600});
  const [running,setRunning]=useState(true);
  const [promotion,setPromotion]=useState(null);
  const [notice,setNotice]=useState("");
  const status=gameStatus(game);
  const options=useMemo(()=>selected?legalMoves(game,selected):[],[game,selected]);
  const legalTargets=options.map(m=>m.to.join(","));
  const checkedKing=inCheck(game,game.turn);
  const [initialMinutes,setInitialMinutes]=useState(10);

  useEffect(()=>{
    if(!running || status.over || clocks.w<=0 || clocks.b<=0) return;
    const id=setInterval(()=>setClocks(prev=>({...prev,[game.turn]:Math.max(0,prev[game.turn]-1)})),1000);
    return ()=>clearInterval(id);
  },[running,status.over,game.turn,clocks.w,clocks.b]);

  useEffect(()=>{
    if(clocks.w===0 || clocks.b===0) setRunning(false);
  },[clocks]);

  const winner = clocks.w===0 ? "Black wins on time." : clocks.b===0 ? "White wins on time." : null;

  function reset() {
    setGame(initialState()); setSelected(null); setClocks({w:initialMinutes*60,b:initialMinutes*60});
    setRunning(true); setPromotion(null); setNotice("");
  }
  function chooseSquare(r,c) {
    if(!running || status.over || winner) return;
    const piece=game.board[r][c], color=piece?.[0];
    if(selected) {
      const move=options.find(m=>m.to[0]===r&&m.to[1]===c);
      if(move) {
        if(move.promotion) { setPromotion(move); return; }
        commit(move,"Q"); return;
      }
    }
    if(piece && color===game.turn) setSelected([r,c]);
    else { setSelected(null); setNotice("That is not a legal move. Select one of your pieces and a highlighted square."); }
  }
  function commit(move,promote) {
    const result=playMove(game,move,promote);
    if(result.ok) { setGame(result.state); setSelected(null); setPromotion(null); setNotice(result.notation); }
    else setNotice("Illegal move. Please try again.");
  }
  const rows=game.board.map((row,r)=>row.map((piece,c)=>{
    const isLight=(r+c)%2===0, isSelected=selected?.[0]===r&&selected?.[1]===c;
    const target=legalTargets.includes(`${r},${c}`), isKingCheck=piece===game.turn+"K"&&checkedKing;
    const last=game.history.at(-1);
    const lastSquare=last && (last.from===squareToName(r,c)||last.to===squareToName(r,c));
    return <button key={`${r}-${c}`} aria-label={`${squareToName(r,c)} ${piece||"empty"}`}
      onClick={()=>chooseSquare(r,c)}
      className={`square ${isLight?"light":"dark"} ${isSelected?"selected":""} ${lastSquare?"last-move":""} ${isKingCheck?"king-check":""}`}>
      {c===0&&<span className="rank">{8-r}</span>}
      {r===7&&<span className="file">{String.fromCharCode(97+c)}</span>}
      {target&&<span className={`target ${piece?"capture":""}`}/>}
      {piece&&<span className={`piece ${piece[0]==="w"?"white-piece":"black-piece"}`}>{glyphs[piece]}</span>}
    </button>;
  }));
  const movePairs=[];
  for(let i=0;i<game.history.length;i+=2) movePairs.push({number:game.history[i].number,white:game.history[i],black:game.history[i+1]});
  return <main className="app-shell">
    <header className="topbar"><div className="brand-mark">♞</div><div><div className="eyebrow">TWO PLAYER • LOCAL GAME</div><h1>Offline Chess</h1></div><span className="offline-pill"><i/> Works offline</span></header>
    <section className="layout">
      <div className="board-panel">
        <div className={`player-strip ${game.turn==="b"?"active":""}`}>
          <div className="avatar dark-avatar">♟</div><div className="player-info"><b>Black</b><small>{game.turn==="b"?"Playing now":"Waiting"}</small></div>
          <div className={`clock ${game.turn==="b"&&running?"clock-active":""}`}>{formatTime(clocks.b)}</div>
        </div>
        <div className="board-wrap"><div className="board">{rows.flat()}</div></div>
        <div className={`player-strip ${game.turn==="w"?"active":""}`}>
          <div className="avatar light-avatar">♙</div><div className="player-info"><b>White</b><small>{game.turn==="w"?"Playing now":"Waiting"}</small></div>
          <div className={`clock ${game.turn==="w"&&running?"clock-active":""}`}>{formatTime(clocks.w)}</div>
        </div>
      </div>
      <aside className="side-panel">
        <section className="status-card">
          <div className="section-kicker">GAME STATUS</div>
          <div className="status-line"><span className={`turn-dot ${game.turn==="w"?"white-dot":"black-dot"}`}/><strong>{winner||status.message}</strong></div>
          {notice&&<p className="notice">{notice}</p>}
          <div className="status-actions"><button className="primary-btn" onClick={reset}>New game</button><button className="secondary-btn" onClick={()=>setRunning(v=>!v)}>{running?"Pause":"Resume"}</button></div>
        </section>
        <section className="moves-card">
          <div className="moves-heading"><div><div className="section-kicker">GAME RECORD</div><h2>Move history</h2></div><span className="move-count">{game.history.length} moves</span></div>
          <div className="move-table">
            {movePairs.length===0?<div className="empty-moves"><span>♜</span><b>No moves yet</b><small>Make the first move to begin the game record.</small></div>:
              <table><thead><tr><th>#</th><th>White</th><th>Black</th></tr></thead><tbody>{movePairs.map(p=><tr key={p.number}><td>{p.number}.</td><td>{p.white?.san||"—"}</td><td>{p.black?.san||"—"}</td></tr>)}</tbody></table>}
          </div>
        </section>
        <section className="settings-card">
          <div className="section-kicker">GAME SETTINGS</div><label htmlFor="time">Time per player</label>
          <select id="time" value={initialMinutes} onChange={e=>{setInitialMinutes(Number(e.target.value));setClocks({w:Number(e.target.value)*60,b:Number(e.target.value)*60});setRunning(true);}}>
            <option value="3">3 minutes</option><option value="5">5 minutes</option><option value="10">10 minutes</option><option value="15">15 minutes</option><option value="30">30 minutes</option>
          </select>
          <p>Timers run only for the player whose turn it is.</p>
        </section>
      </aside>
    </section>
    <footer>Local two-player chess · Standard algebraic notation · No chess engine or chess library</footer>
    {promotion&&<div className="modal-backdrop"><div className="promotion-modal"><div className="section-kicker">PAWN PROMOTION</div><h2>Choose a piece</h2><p>Your pawn reached the final rank.</p><div className="promotion-options">{["Q","R","B","N"].map(t=><button key={t} onClick={()=>commit(promotion,t)}>{glyphs[game.turn+t]}<small>{({Q:"Queen",R:"Rook",B:"Bishop",N:"Knight"})[t]}</small></button>)}</div></div></div>}
    {winner&&<div className="toast">{winner}</div>}
  </main>;
}