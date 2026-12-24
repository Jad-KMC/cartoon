// Third round, after Todd's notes of Dec 24, 2 PM. Loads after round2; a move here replaces the one with the same id.
// Rules added: opposite arm and leg swing together and the elbows bend; looking around is its own action, never part of a walk; hold from underneath, palm up;
// the thumb folds in when pointing; wings really touch what they touch, but the shoulder never stretches off the body.
window.R3=(()=>{const {sin,cos,PI,max}=Math
const redo=(id,o)=>{const m=MOVES.find(x=>x.id===id);if(!m)console.error('no move to replace: '+id);defineMove({...m,...o,round:3})}
// Arms of a human walk, from published gait measurements: each arm goes forward with the opposite leg. The shoulder is furthest forward as the opposite heel lands.
// The elbow never locks: straightest when the arm is behind, most bent just after it is furthest forward. Angles are made larger than life so they read on short arms.
const SHO=[-.12,.40],ELB=[.98,.50],LAG=.10,LAGE=.24 // [middle, swing] in radians; lags in steps
const arm=(s,a,b,w,e)=>{const up=(SHO[0]+SHO[1]*a)*e-.04*(1-e),el=ELB[0]*e+ELB[1]*b*e+.30*(1-e),q=up+el,out=.36+.16*e
 return {hand:[s*(.76+out*1.05+.10*cos(q)),-1.83-1.00*cos(up)*.94-.82*cos(q)*.96,-.12+1.00*sin(up)+.82*sin(q)],turn:[-.16*e*w,s*(.85-.25*e),0]}}
const stride=(k,w,t,m=1)=>{const g=k.amble(w,t,m),a=w.at(t),e=a.env*m,f=w.first,c=x=>cos(PI*(a.ph-x))*f,A=arm(1,c(LAG),c(LAGE),c(LAGE+.14),e),B=arm(-1,-c(LAG),-c(LAGE),-c(LAGE+.14),e),T=c(.04)
 return {...g,hipR:[g.hipR[0],.07*e*T,g.hipR[2]],chest:[g.chest[0],-.13*e*T,g.chest[2]],L:A.hand,R:B.hand,LT:A.turn,RT:B.turn,LP:[.40-.12*e,-.2,-1],RP:[-.40+.12*e,-.2,-1],curlL:.24+.08*c(LAGE)*e,curlR:.24-.08*c(LAGE)*e}}
return {redo,stride}})()
