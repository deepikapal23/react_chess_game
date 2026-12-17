// A small chess rules engine written for this project. No chess library is used.
export const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

export function initialState() {
  return {
    board: [
      ["bR","bN","bB","bQ","bK","bB","bN","bR"],
      Array(8).fill("bP"), Array(8).fill(null), Array(8).fill(null),
      Array(8).fill(null), Array(8).fill(null), Array(8).fill("wP"),
      ["wR","wN","wB","wQ","wK","wB","wN","wR"]
    ],
    turn: "w", castling: { K:true, Q:true, k:true, q:true },
    enPassant: null, halfmove: 0, fullmove: 1, history: [], positionCounts: {}
  };
}
const inside = (r,c) => r>=0 && r<8 && c>=0 && c<8;
const colorOf = p => p ? p[0] : null;
const typeOf = p => p ? p[1] : null;
const opposite = c => c === "w" ? "b" : "w";
const clone = s => ({...s, board:s.board.map(row=>row.slice()), castling:{...s.castling}, history:s.history.slice(), positionCounts:{...s.positionCounts}});

export function findKing(board, color) {
  for (let r=0;r<8;r++) for (let c=0;c<8;c++) if (board[r][c] === color+"K") return [r,c];
  return null;
}
export function isSquareAttacked(board, r, c, byColor) {
  const pawnSourceRow = r + (byColor === "w" ? 1 : -1);
  for (const dc of [-1,1]) if (inside(pawnSourceRow,c+dc) && board[pawnSourceRow][c+dc] === byColor+"P") return true;
  const knight = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
  for (const [dr,dc] of knight) if (inside(r+dr,c+dc) && board[r+dr][c+dc] === byColor+"N") return true;
  const dirs = [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]];
  for (let i=0;i<dirs.length;i++) {
    const [dr,dc]=dirs[i]; let rr=r+dr, cc=c+dc, distance=1;
    while(inside(rr,cc)) {
      const p=board[rr][cc];
      if(p) {
        if(colorOf(p)===byColor) {
          const t=typeOf(p);
          if(distance===1 && t==="K") return true;
          if((i<4 && (t==="R"||t==="Q")) || (i>=4 && (t==="B"||t==="Q"))) return true;
        }
        break;
      }
      rr+=dr; cc+=dc; distance++;
    }
  }
  return false;
}
export function inCheck(state, color=state.turn) {
  const k=findKing(state.board,color);
  return k ? isSquareAttacked(state.board,k[0],k[1],opposite(color)) : false;
}
function pseudoMoves(s, r, c) {
  const b=s.board, p=b[r][c]; if(!p) return [];
  const color=colorOf(p), enemy=opposite(color), type=typeOf(p), out=[];
  const add=(rr,cc,extra={})=>{ if(inside(rr,cc) && colorOf(b[rr][cc])!==color) out.push({from:[r,c],to:[rr,cc],...extra}); };
  if(type==="P") {
    const d=color==="w"?-1:1, start=color==="w"?6:1, promotionRow=color==="w"?0:7;
    if(inside(r+d,c) && !b[r+d][c]) {
      add(r+d,c,{promotion:r+d===promotionRow});
      if(r===start && !b[r+2*d][c]) add(r+2*d,c,{doublePawn:true});
    }
    for(const dc of [-1,1]) {
      const rr=r+d,cc=c+dc;
      if(inside(rr,cc) && colorOf(b[rr][cc])===enemy) add(rr,cc,{promotion:rr===promotionRow});
      if(s.enPassant && s.enPassant[0]===rr && s.enPassant[1]===cc) add(rr,cc,{enPassant:true});
    }
  } else if(type==="N") {
    for(const [dr,dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) add(r+dr,c+dc);
  } else if(type==="K") {
    for(let dr=-1;dr<=1;dr++) for(let dc=-1;dc<=1;dc++) if(dr||dc) add(r+dr,c+dc);
    const home=color==="w"?7:0, enemyColor=opposite(color);
    if(r===home && c===4 && !isSquareAttacked(b,r,c,enemyColor)) {
      const kingRight=color==="w"?"K":"k", queenRight=color==="w"?"Q":"q";
      if(s.castling[kingRight] && b[home][7]===color+"R" && !b[home][5] && !b[home][6] &&
         !isSquareAttacked(b,home,5,enemyColor) && !isSquareAttacked(b,home,6,enemyColor))
        out.push({from:[r,c],to:[home,6],castle:"king"});
      if(s.castling[queenRight] && b[home][0]===color+"R" && !b[home][1] && !b[home][2] && !b[home][3] &&
         !isSquareAttacked(b,home,3,enemyColor) && !isSquareAttacked(b,home,2,enemyColor))
        out.push({from:[r,c],to:[home,2],castle:"queen"});
    }
  } else {
    const dirs=type==="R"?[[1,0],[-1,0],[0,1],[0,-1]]:type==="B"?[[1,1],[1,-1],[-1,1],[-1,-1]]:[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
    for(const [dr,dc] of dirs) {
      let rr=r+dr,cc=c+dc;
      while(inside(rr,cc)) {
        if(!b[rr][cc]) out.push({from:[r,c],to:[rr,cc]});
        else { if(colorOf(b[rr][cc])===enemy) out.push({from:[r,c],to:[rr,cc]}); break; }
        rr+=dr;cc+=dc;
      }
    }
  }
  return out;
}
function applyRaw(s,m,promotion="Q") {
  const n=clone(s), b=n.board, [fr,fc]=m.from, [tr,tc]=m.to, piece=b[fr][fc], color=colorOf(piece), captured=b[tr][tc];
  b[fr][fc]=null;
  if(m.enPassant) b[tr+(color==="w"?1:-1)][tc]=null;
  b[tr][tc]=m.promotion ? color+promotion : piece;
  if(m.castle==="king") { b[tr][5]=b[tr][7]; b[tr][7]=null; }
  if(m.castle==="queen") { b[tr][3]=b[tr][0]; b[tr][0]=null; }
  if(piece==="wK") { n.castling.K=false;n.castling.Q=false; }
  if(piece==="bK") { n.castling.k=false;n.castling.q=false; }
  if(piece==="wR" && fr===7 && fc===0) n.castling.Q=false;
  if(piece==="wR" && fr===7 && fc===7) n.castling.K=false;
  if(piece==="bR" && fr===0 && fc===0) n.castling.q=false;
  if(piece==="bR" && fr===0 && fc===7) n.castling.k=false;
  if(captured==="wR" && tr===7 && tc===0) n.castling.Q=false;
  if(captured==="wR" && tr===7 && tc===7) n.castling.K=false;
  if(captured==="bR" && tr===0 && tc===0) n.castling.q=false;
  if(captured==="bR" && tr===0 && tc===7) n.castling.k=false;
  n.enPassant=m.doublePawn?[(fr+tr)/2,fc]:null;
  n.halfmove=(typeOf(piece)==="P"||captured||m.enPassant)?0:n.halfmove+1;
  if(color==="b") n.fullmove++;
  n.turn=opposite(color);
  return n;
}
export function legalMoves(s, from=null) {
  const all=[];
  for(let r=0;r<8;r++) for(let c=0;c<8;c++) {
    if(colorOf(s.board[r][c])!==s.turn) continue;
    if(from && (from[0]!==r || from[1]!==c)) continue;
    for(const m of pseudoMoves(s,r,c)) {
      const n=applyRaw(s,m);
      if(!inCheck(n,s.turn)) all.push(m);
    }
  }
  return all;
}
const files="abcdefgh";
const squareName=([r,c])=>files[c]+(8-r);
function sanFor(s,m,allMoves,promotion) {
  const piece=s.board[m.from[0]][m.from[1]], type=typeOf(piece), capture=!!s.board[m.to[0]][m.to[1]]||m.enPassant;
  if(m.castle) return m.castle==="king"?"O-O":"O-O-O";
  let san="";
  if(type!=="P") {
    san+=type;
    const rivals=allMoves.filter(x=>x!==m && x.to[0]===m.to[0] && x.to[1]===m.to[1] &&
      s.board[x.from[0]][x.from[1]]===piece);
    if(rivals.length) {
      const sameFile=rivals.some(x=>x.from[1]===m.from[1]);
      const sameRank=rivals.some(x=>x.from[0]===m.from[0]);
      san+=!sameFile?files[m.from[1]]:!sameRank?String(8-m.from[0]):squareName(m.from);
    }
  } else if(capture) san+=files[m.from[1]];
  if(capture) san+="x";
  san+=squareName(m.to);
  if(m.promotion) san+="="+promotion;
  return san;
}
function positionKey(s) {
  return s.board.map(row=>row.map(p=>p||"--").join("")).join("/")+" "+s.turn+" "+
    Object.keys(s.castling).filter(k=>s.castling[k]).join("")+" "+(s.enPassant?s.enPassant.join(","):"-");
}
export function playMove(s, move, promotion="Q") {
  const moves=legalMoves(s), chosen=moves.find(m=>m.from[0]===move.from[0]&&m.from[1]===move.from[1]&&m.to[0]===move.to[0]&&m.to[1]===move.to[1]);
  if(!chosen) return {ok:false,state:s};
  const san=sanFor(s,chosen,moves,promotion), n=applyRaw(s,chosen,promotion);
  const check=inCheck(n,n.turn), nextMoves=legalMoves(n);
  const suffix=check?(nextMoves.length===0?"#":"+"):"";
  const notation=san+suffix;
  n.history=[...s.history,{number:s.fullmove,color:s.turn,san:notation,from:squareName(chosen.from),to:squareName(chosen.to)}];
  const key=positionKey(n); n.positionCounts[key]=(n.positionCounts[key]||0)+1;
  return {ok:true,state:n,notation,check,checkmate:check&&nextMoves.length===0,stalemate:!check&&nextMoves.length===0};
}
export function gameStatus(s) {
  const moves=legalMoves(s), check=inCheck(s);
  if(moves.length===0) return check?{over:true,message:`Checkmate! ${s.turn==="w"?"Black":"White"} wins.`}:{over:true,message:"Draw by stalemate."};
  if(s.halfmove>=100) return {over:true,message:"Draw by the 50-move rule."};
  if(s.positionCounts[positionKey(s)]>=3) return {over:true,message:"Draw by threefold repetition."};
  const pieces=s.board.flat().filter(Boolean);
  if(pieces.every(p=>typeOf(p)==="K") ||
     (pieces.filter(p=>typeOf(p)!=="K").length===1 && pieces.some(p=>["wB","bB","wN","bN"].includes(p))))
    return {over:true,message:"Draw by insufficient material."};
  return {over:false,message:check?`${s.turn==="w"?"White":"Black"} is in check.`:`${s.turn==="w"?"White":"Black"} to move.`};
}
export function squareToName(r,c){return squareName([r,c]);}
