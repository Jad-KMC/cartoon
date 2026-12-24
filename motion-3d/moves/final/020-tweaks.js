// Small changes on top of Astra's moves, made after the overnight review.
{const M=id=>MOVES.find(m=>m.id===id)
// the spoon is the joke, so it has to be enormous
const a=M('P21p-tools');if(a){const st=a.setup,f=a.after;defineMove({...a,
 setup(k){const b=st(k),T=k.T,s=b.tools[2],g=new T.Group(),stem=s.children[0];s.children.slice().forEach(o=>g.add(o));g.remove(stem);g.position.y=.175;const h=k.mesh(new T.CylinderGeometry(.011,.014,.24,12),0xa65f35,g,0,-.16,0);h.scale.z=.8;s.add(g);return b},
 after(t,k,b,A){f(t,k,b,A);const q=t-.28-6.64,s=b.tools[2],u=k.ss(q,1.38,2.21),d=k.lin(q,2.42,3.11);s.scale.setScalar(.36+1.25*u);s.position.y=k.lerp(s.position.y,.035,d*d);s.position.x-=.05*d;
  const T=k.T,from=new T.Quaternion().setFromEuler(new T.Euler(0,0,.35*u)),to=new T.Quaternion().setFromEuler(new T.Euler(-1.5,0,1.15));s.quaternion.copy(from.slerp(to,k.ss(d,0,1)))}})}
// a wider, clearer "nothing here"
const b=M('P12p');if(b){const f=b.pose;defineMove({...b,pose(t,k,x){const o=f(t,k,x),p=o.p,u=k.bump(t,1.05,1.75,2.85,3.4);if(p.wR?.reach)p.wR={...p.wR,reach:[-.32-.13*u,.498+.05*u,.174+.02*u]};p.roll=(p.roll??0)-.05*u;p.wL={ab:.08+.30*u};return o}})}
}
