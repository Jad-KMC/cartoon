"""Turns the approved motion stage (motion-3d/stage.js) into a guest of World Studio. Every change is listed here; the posing code is not touched."""
import re
def patch(s):
    def R(a,b):
        nonlocal s
        assert s.count(a)==1,(s.count(a),a[:70]);s=s.replace(a,b)
    # World Studio owns the renderer, light, ground and camera
    i=s.index('const R=new T.WebGLRenderer');j=s.index('const duck=await buildDippa');s=s[:i]+'const R=opt.host.R,cam=opt.host.cam,scene=opt.host.group,gp=opt.host.gp,gd=opt.host.gd\n'+s[j:]
    R('scene.add(duck,koala)','gp.add(duck);gd.add(koala)')
    # soft shadows follow the real ground
    R('return ()=>{const o=new T.Mesh(new T.PlaneGeometry(1,1),','return to=>{const o=new T.Mesh(new T.PlaneGeometry(1,1,10,10),')
    R('o.renderOrder=6;scene.add(o);return o}})()','o.renderOrder=6;o.frustumCulled=false;to.add(o);return o}})()')
    R('shP=[blob(),blob(),blob()],shD=[blob(),blob(),blob()]','shP=[blob(gp),blob(gp),blob(gp)],shD=[blob(gd),blob(gd),blob(gd)]')
    i=s.index('const lay=(o,x,y,z,w,h,yaw,a)=>');j=s.index('\n',i);s=s[:i]+'const lay=opt.host.lay'+s[j:]
    R('return {draw,kit,renderer:R,','return {poseDippa,poseDozlo,P0,D0,shP,shD,duck,koala,draw,kit,renderer:R,')
    return s
