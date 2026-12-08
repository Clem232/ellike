'use strict';
/* Shaders. Principe : la « densité de pigment » est un exposant appliqué à la couleur (loi de Beer), comme un vrai lavis. */
const VS_PLEIN = `#version 300 es
in vec2 a; out vec2 vUv; void main(){ vUv=a; gl_Position=vec4(a*2.-1.,0.,1.); }`;

const FS_FOND = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uBruit,uMat; uniform vec2 uCam,uVue,uDim; uniform float uT,uEncre,uRaies,uSurf;
uniform vec3 uHaut,uMil,uBas,uLoin,uCrete,uRayon; uniform vec4 uRelief;
vec3 pig(vec3 c,float d){ return pow(clamp(c,.002,.995),vec3(max(d,.05))); }
float raie(vec2 s,float k,float f){ float x=s.x+s.y*.42+uCam.x*k; float a=texture(uBruit,vec2(x*f,uT*.012+k)).r, b=texture(uBruit,vec2(x*f*2.3+.4,uT*.02)).r; return smoothstep(.5,.78,a)*.7+smoothstep(.55,.8,b)*.35; }
void main(){
  vec2 s=vec2((vUv.x-.5)*2.*uVue.x,(.5-vUv.y)*2.*uVue.y), w=uCam+s;
  float t=clamp((uCam.y+s.y*1.15)/uDim.y,0.,1.);
  vec3 c=t<.45?mix(uHaut,uMil,smoothstep(0.,.45,t)):mix(uMil,uBas,smoothstep(.45,1.,t));
  vec2 q=(uCam*.1+s)/1500.; vec2 der=vec2(uT*.0016,-uT*.0009);
  float n=texture(uBruit,q*.8+der).r,n2=texture(uBruit,q*1.1+.3-der).g,au=texture(uBruit,q*1.4+.1).b;
  c=pig(c,1.+(n-.5)*.8+(n2-.5)*.34+au*.2);
  float haut=1.-smoothstep(0.,.95,t), ry=exp(-max(w.y-uSurf,0.)/1900.);
  c+=uRayon*raie(s,.12,.00042)*uRaies*.16*(.25+ry);
  for(int i=0;i<3;i++){
    float f=float(i),p=.16+.15*f; vec2 k=uCam*p+s; vec2 z=k/(2300.-f*330.)*uRelief.z+vec2(f*.37,f*.61);
    float r=texture(uBruit,z).r,r2=texture(uBruit,z*3.1+.2).g;
    float base=uDim.y*p*uRelief.x+170.+f*70., top=uDim.y*p*uRelief.y-330.+f*-60.;
    float d=(r-.5)*1.7+(r2-.5)*.22+(k.y-base)/560.; d=max(d,(r-.5)*1.9+(r2-.5)*.25+(top-k.y)/430.+uRelief.w);
    float a=smoothstep(0.,.008,d); vec3 l=mix(uLoin,uCrete,.22+.3*f);
    float dens=1.+(texture(uBruit,k/700.).g-.5)*.6+.7*exp(-max(d,0.)*55.)-.18*exp(-pow((d-.05)*38.,2.));
    dens+=.2*smoothstep(0.,.01,d-.2-(r2-.5)*.4)+.2*smoothstep(0.,.01,d-.46-(r2-.5)*.5);
    c=mix(c,pig(l,dens),a*.93);
    c+=uRayon*raie(s+vec2(f*300.,0.),p,.0005+f*.00012)*uRaies*(.05+.05*f)*(.15+ry);
  }
  float su=uSurf-w.y; // surface
  if(su>-260.){ float g=texture(uMat,vec2(w.x/900.+uT*.01,(w.y-uSurf)/240.+uT*.02)).b, g2=texture(uMat,vec2(w.x/640.-uT*.013,(w.y-uSurf)/170.)).b; float m=smoothstep(-260.,30.,su); c=mix(c,uRayon,m*.34); c+=uRayon*(g+g2)*m*.4; }
  c=mix(c,pig(c*vec3(.55,.62,.82),1.5),uEncre);
  o=vec4(c,1.);
}`;

const FS_ROCHE = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uBruit,uMat,uSdf; uniform vec2 uCam,uVue,uDim; uniform float uT,uEncre,uCaust,uProf;
uniform vec3 uBord,uRoc,uFondR,uMousse,uRayon;
vec3 pig(vec3 c,float d){ return pow(clamp(c,.002,.995),vec3(max(d,.05))); }
float sd(vec2 w){ return texture(uSdf,w/uDim).r; }
void main(){
  vec2 w=uCam+vec2((vUv.x-.5)*2.*uVue.x,(.5-vUv.y)*2.*uVue.y); vec2 S=texture(uSdf,w/uDim).rg; float d=S.r; if(d<-16.) discard;
  float n=texture(uBruit,w/640.).g,n2=texture(uBruit,w/190.+.3).r,n3=texture(uBruit,w/120.).g,ro=texture(uMat,w/430.).g;
  d+=(n3-.5)*11.; float a=smoothstep(-.9,1.1,d); if(a<.004) discard;
  vec2 g=vec2(sd(w+vec2(9.,0.))-sd(w-vec2(9.,0.)),sd(w+vec2(0.,9.))-sd(w-vec2(0.,9.))); g/=length(g)+1e-4;
  float up=smoothstep(.05,.85,g.y);
  vec3 c=mix(uBord,uRoc,smoothstep(4.,74.,d+(n2-.5)*46.)); c=mix(c,uFondR,smoothstep(20.,uProf,d+(n-.5)*90.));
  float dens=1.+(n-.5)*.75+(n3-.5)*.3+(ro-.5)*.75*exp(-d/170.);
  float L=34.; for(int i=0;i<4;i++){ float e=d-L-(n-.5)*L*1.1-(n2-.5)*22.; dens+=.13*smoothstep(0.,2.5,e)+.3*exp(-abs(e)/2.2)*step(0.,e); L*=1.75; }
  float bois=S.g;
  if(bois>.02){ vec3 b=mix(vec3(.60,.42,.33),vec3(.22,.15,.2),smoothstep(0.,120.,d)); float py=w.y/44.+(n-.5)*.35; float l=abs(fract(py)-.5); float vx=fract(sin(floor(py)*91.7)*43758.5)*5.; float j=abs(fract(w.x/310.+vx)-.5);
    float fil=texture(uBruit,vec2(w.x/520.,w.y/24.)).g; float db=1.+(fil-.5)*1.3+.9*smoothstep(.43,.5,l)+.7*smoothstep(.492,.5,j)+(n-.5)*.5; c=mix(c,b,bois); dens=mix(dens,db+.1*smoothstep(0.,2.,d-50.),bois); }
  dens+=.95*exp(-max(d,0.)/3.)-.32*exp(-pow((d-13.)/7.,2.));
  float mo=up*exp(-max(d-4.,0.)/(16.+26.*n2)); c=mix(c,uMousse,clamp(mo*1.1,0.,.92)*(1.-bois*.6));
  c=pig(c,dens);
  float ca=texture(uMat,w/520.+vec2(uT*.018,uT*.011)).b*texture(uMat,w/410.-vec2(uT*.014,-uT*.009)+.4).b;
  c+=uRayon*ca*1.5*uCaust*(up*.9+.12)*exp(-max(d,0.)/64.);
  if(uEncre>.01){ float dr=texture(uBruit,vec2(w.x/150.,w.y/900.-uT*.004)).g; c=mix(c,vec3(.035,.05,.10),uEncre*smoothstep(.45,.75,dr+ (1.-up)*.12)*exp(-max(d,0.)/60.)*.9); }
  o=vec4(c*a,a);
}`;

const VS_LOT = `#version 300 es
in vec2 aP,aU; in vec4 aC,aA,aB; uniform vec2 uCam,uVue; out vec2 vU,vW; out vec4 vC,vA,vB;
void main(){ vU=aU; vC=aC; vA=aA; vB=aB; vW=aP; vec2 p=(aP-uCam)/uVue; gl_Position=vec4(p.x,-p.y,0.,1.); }`;
const FS_LOT = `#version 300 es
precision highp float; in vec2 vU,vW; in vec4 vC,vA,vB; out vec4 o;
uniform sampler2D uA0,uA1,uA2,uBruit; uniform vec3 uBrume,uEclat; uniform float uVoile;
/* plans lointains : peints dans le mouillé, leurs contours fondent (niveau de mipmap choisi, cinq touches pour l'adoucir) */
vec4 fondu(sampler2D s){ vec2 T=vec2(textureSize(s,0)),d=fwidth(vU)*T; float l=max(uVoile,log2(max(max(d.x,d.y),1.))); vec2 e=exp2(l)*.75/T; return textureLod(s,vU,l)*.28+(textureLod(s,vU+vec2(e.x,e.y*.4),l)+textureLod(s,vU+vec2(-e.y,e.x)*vec2(T.y/T.x*.4,1.),l)+textureLod(s,vU-vec2(e.x,e.y*.4),l)+textureLod(s,vU+vec2(e.x*.4,-e.y),l))*.18; }
void main(){
  vec4 t; if(uVoile>0.) t=vA.x<.5/255.?fondu(uA0):vA.x<1.5/255.?fondu(uA1):fondu(uA2); else t=vA.x<.5/255.?texture(uA0,vU):vA.x<1.5/255.?texture(uA1,vU):texture(uA2,vU); float a=t.a; if(a<.003) discard; vec3 c=t.rgb/max(a,.004)*vC.rgb;
  float l=dot(c,vec3(.3,.55,.15));
  if(vB.x+vB.y>0.){ float n=texture(uBruit,vW*.0052).g*.7+texture(uBruit,vW*.021).r*.3;
    if(vB.y>0.){ float e=smoothstep(n-.06,n+.06,vB.y*1.3-.15); float rim=exp(-abs(n-(vB.y*1.3-.15))*26.)*step(.01,1.-vB.y); c=mix(c,vec3(.05,.07,.13)+vec3(.20,.26,.38)*l*l,e); c*=1.-rim*.45; }
    if(vB.x>0.) a*=smoothstep(vB.x*1.25-.2,vB.x*1.25-.02,n+.02); }
  c=mix(c,vec3(l)*vec3(.60,.67,.80),vB.z);
  c=mix(c,uBrume,vA.y); c=mix(c,uEclat,vA.z); a*=vC.a; o=vec4(c*a,a*(1.-vA.w));
}`;

const FS_POST = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uScene,uLum,uLueur,uBruit,uMat,uGlyphe; uniform vec2 uRes,uCam,uVue; uniform float uT,uSec,uMal,uFlou,uGrain,uFeu;
uniform vec4 uMarge,uEncoche,uReserve[4],uOuv; uniform vec3 uPapier,uFlash; uniform vec4 uOnde[4]; uniform float uFlashA;
uniform vec4 uLav[8],uLavO[8],uLavC[8]; uniform float uLavN,uLavS; // lavis de l'interface : boite, origine de la coulure + portee + force, couleur + sechage
uniform vec4 uJauge,uJaugeE,uTrait,uTraitV; // braise : centre, rayon, niveau / prete, en feu, secousse, visible ; trait du gardien : x0, x1, y, demi-hauteur / visible, vie, vie en retard, angle de l'anneau-lame
vec3 pig(vec3 c,float d){ return pow(clamp(c,.002,.998),vec3(max(d,.05))); }
// bruit sans facettes : niveau flou de la texture, interpole en douceur
vec4 lisse(vec2 u,float l){ float T=512./exp2(l); vec2 x=u*T-.5,f=fract(x); return textureLod(uBruit,(x-f+f*f*(3.-2.*f)+.5)/T,l); }
float smin(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
float boite(vec2 q,float r){ return length(max(q+r,0.))+min(max(q.x+r,q.y+r),0.)-r; }
// gouttes tombees du pinceau, une par case au plus : x dedans, y lisere
vec2 goutte(vec2 p,float T,float part,float r0,float r1,float dent){ vec2 ci=floor(p/T); vec4 h=fract(sin(vec4(dot(ci,vec2(127.1,311.7)),dot(ci,vec2(269.5,183.3)),dot(ci,vec2(419.2,371.9)),dot(ci,vec2(97.3,157.1))))*43758.5453); if(h.x>part) return vec2(0.); float r=r0+r1*h.w*h.w*h.w,d=length((p-(ci+.18+.64*h.yz)*T)*vec2(1.,.94+.12*h.y))-r+dent*.9; return vec2(smoothstep(.7,-.7,d),exp(min(d,0.)/1.1)); }
// une rangee de flammes autour d'un cercle : pointues, chacune a son rythme, sans miettes
float langue(float a,float n,float t,float g){ float x=a*n+.5,c=floor(x),f=fract(x)-.5,h=fract(sin(c*91.7+g*17.3)*4375.85),v=.62+.38*sin(t*(3.1+2.2*h)+h*40.),s=f-(h-.5)*.22; return v*(.55+.45*h)*pow(clamp(1.-abs(s)*2.15,0.,1.),.78); }
// pigment pose sur la feuille : transparent sur papier clair, gouache sur papier sombre
vec3 pose(vec3 pap,vec3 c,float k){ return mix(pap*pow(clamp(c,.02,.99),vec3(k*1.15)),mix(pap,c*vec3(.92,.86,.86),clamp(k*1.1,0.,.94)),uLavS); }
void main(){
  vec2 p=vec2(vUv.x,1.-vUv.y)*uRes; // unites virtuelles (hauteur 900)
  vec2 wo=(uCam+(p-uRes*.5)*(uVue.y*2./uRes.y));
  vec4 n1=lisse(p/900.,3.),n2=lisse(p/330.+.4,3.); float b1=n1.g,b2=n2.r,dent=texture(uMat,p/330.).r-.5;
  // cadre : un lavis pose d'un seul geste, qui s'arrete avant le bord de la feuille ; encoche et reserves y sont laissees en blanc
  vec2 mi=(uMarge.xy+uRes-uMarge.zw)*.5; float sd=-boite(abs(p-mi)-(uRes-uMarge.xy-uMarge.zw)*.5,20.);
  float res=1e3; if(uEncoche.z>1.){ res=boite(p-uEncoche.zw,20.); if(uJaugeE.w>.01) res=smin(res,length(p-uJauge.xy)-uJaugeE.w*(uJauge.z+56.)+32.,20.); sd=smin(sd,res,26.); }
  for(int i=0;i<4;i++) if(uOuv[i]>.004){ vec4 R=uReserve[i]; float d=boite(abs(p-R.xy)-R.zw,16.)+(1.-uOuv[i])*(R.w+20.); res=min(res,d); sd=smin(sd,d,20.); }
  sd+=(b1-.5)*19.+(b2-.5)*10.+dent*1.6;
  sd-=uMal*(46.+90.*b1);
  // sechage : 1 = feuille blanche, 0 = peinture complete
  vec2 ce=(p-uRes*.5)/uRes.y; float f=(b1*.66+b2*.34)*.75+length(ce)*.42-.05; float se=(1.-uSec)*1.35-.16; float sw=(se-f)*420.; if(uSec>.001) sd=min(sd,sw);
  float mou=smoothstep(.56,.8,n1.r),peint=smoothstep(-.7-2.6*mou,.9+2.6*mou,sd); // par endroits le bord a fondu dans le papier humide
  vec3 pap=uPapier*(1.+dent*.2);
  // lavis du survol : garde son propre bruit, plus dechire que celui du cadre (c'est voulu)
  if(uLavN>.5){ float b1=texture(uBruit,p/820.).g,b2=texture(uBruit,p/210.+.4).r,b3=texture(uBruit,p/64.).g,gm=texture(uMat,p/210.).r-.5,n=(b1-.5)*24.+(b2-.5)*17.+(b3-.5)*6.,ec=texture(uBruit,p/118.+.31).r*.62+texture(uBruit,p.yx/640.+.1).r*.48;
    for(int i=0;i<8;i++){ if(float(i)>=uLavN) break; vec4 B=uLav[i],O=uLavO[i],C=uLavC[i]; vec2 q=abs(p-B.xy)-B.zw; if(max(q.x,q.y)>64.) continue;
      float m=n*(1.-.45*smoothstep(150.,420.,B.z)); float d=length(max(q+9.,0.))+min(max(q.x+9.,q.y+9.),0.)-9.+m; float c=length((p-O.xy)*vec2(.86,1.2))-O.z+n*1.9; float h=clamp(.5+.5*(c-d)/22.,0.,1.); d=mix(d,c,h)+22.*h*(1.-h); // la coulure avance depuis l'origine
      float bord=exp(min(d,0.)/3.2),dans=smoothstep(1.,-1.,d),den=.30+.34*b1+.16*(p.y-B.y)/B.w+gm*.55; den=max(den,.05)*(1.-.6*C.w)+bord*(.42+.2*C.w)+.12*exp(-pow((d+13.)/5.,2.))*b2;
      float pt=smoothstep(.705,.72,ec)*smoothstep(30.,9.,d)*smoothstep(-1.,2.,d)*smoothstep(8.,-26.,c); float k=O.w*(dans*den+pt*.5);
      pap=mix(pap*pow(clamp(C.rgb,.02,.99),vec3(k*1.15)),mix(pap,C.rgb*vec3(.74,.68,.72),clamp(k*1.25,0.,.86)),uLavS); } }
  // la braise de l'encoche : l'anneau-lame d'Ellike autour d'un godet de pigment, la touche laissee en blanc dedans. Pleine, elle prend feu ; pendant l'embrasement elle se vide
  if(uJaugeE.w>.01&&peint<1.){ vec2 q=p-uJauge.xy; float V=uJaugeE.w,ch=max(uJaugeE.x,uJaugeE.y),R=uJauge.z*(.72+.28*V)*(1.+.08*uJaugeE.z+ch*(.06+.02*sin(uT*3.4))),l=length(q); if(l<R+64.){
    float w=(b1-.5)*4.+(b2-.5)*4.+dent*1.4,d=l-R+w,niv=R-2.*R*uJauge.w,vg=(sin(q.x*.17+uT*2.1)*1.5+sin(q.x*.09-uT*1.3)*1.5)*smoothstep(0.,.1,uJauge.w)*smoothstep(1.,.93,uJauge.w),e=uJauge.w>.995?40.:q.y-niv-vg,bas=smoothstep(-.8,.8,e)*smoothstep(.004,.03,uJauge.w),dans=smoothstep(.8,-.8,d);
    vec3 encre=mix(vec3(.15,.15,.27),vec3(.80,.76,.86),uLavS);
    // aureole de chaleur dans le papier humide, puis les langues de feu : deux rangs de coups de pinceau qui montent en ondulant
    if(ch>.01){ float hors=smoothstep(-.5,1.5,d),au=exp(-max(d-4.,0.)/(13.+9.*b2)); pap=pose(pap,vec3(1.,.66,.36),V*ch*hors*(.60+.16*sin(uT*3.4))*au);
      float on=fract(uT*.42),lo=l-R-10.-on*32.+w*1.6; pap=pose(pap,vec3(.97,.50,.28),V*uJaugeE.x*hors*.5*(1.-on)*(1.-on)*exp(-lo*lo/(3.+14.*on)));
      float mo=clamp((l-R)/30.,0.,1.),th=atan(q.x,-q.y),sol=smoothstep(2.1,1.1,abs(th)); if(q.y<0.) th=mix(th,asin(clamp(q.x/(R+7.),-1.,1.)),min(mo*2.2,.85)); th+=(sin(l*.17-uT*5.4+q.x*.05)*.15+(b2-.5)*.3)*mo;
      float fa=langue(th,2.9,uT*1.0,1.),fb=langue(th+.31,4.3,uT*1.35,7.),aut=exp(-th*th/(1.7+uJaugeE.y))*sol,g=R/28.;
      float da=l-R-5.-ch*g*(3.*sol-9.*(1.-sol)+24.*fa*aut)+dent*2.2,db=l-R-3.-ch*g*(2.*sol-9.*(1.-sol)+15.*fb*aut)+dent*2.2;
      pap=pose(pap,mix(vec3(.96,.40,.17),vec3(.80,.13,.15),mo),V*ch*hors*smoothstep(1.1,-1.1,da)*(.52+.5*b2+dent*1.1+.5*exp(min(da,0.)/1.8)));
      pap=mix(pap,mix(vec3(1.,.88,.52),vec3(.99,.60,.20),smoothstep(0.,.5,mo)),V*ch*hors*smoothstep(1.2,-2.2,db)*(.80+dent*.8)); }
    // l'anneau : un croissant au pinceau, epais d'un cote, ouvert de l'autre, quatre dents couchees sur le dos
    float an=uTraitV.w,ca=cos(an),sa=sin(an); vec2 r=mat2(ca,-sa,sa,ca)*q; float ag=atan(r.y,-r.x),de=(ag+.95)*2.35,fd=fract(de),cr=(fd<.72?fd/.72:(1.-fd)/.28)*step(0.,de)*step(de,4.)*4.6*R/28.,ri=R+5.2-length(r-vec2(4.2,-2.6)*R/28.),ra=max(l-R-8.2-cr,ri)+(b2-.5)*1.6+dent*1.5;
    float poil=lisse(vec2(ag*.21,l/70.),1.).r,ka=V*smoothstep(.8,-.8,ra)*(.95+.5*dent+.35*exp(min(ra,0.)/1.6))*mix(1.,smoothstep(.36,.56,poil),smoothstep(1.2,2.7,abs(ag))*.8);
    pap=mix(pap,mix(encre,mix(vec3(.20,.04,.09),vec3(.52,.07,.12),smoothstep(R,-R,q.y)),ch),clamp(ka*.94,0.,.97)); pap=mix(pap,vec3(1.,.80,.46),V*ch*ka*smoothstep(-3.2,-.4,ri)*.9); // le fil de la lame chauffe a blanc
    // le godet : eau teintee quand il est vide, pigment dense quand il monte, plus fonce la ou il s'est depose ; vide par le feu, il reste noirci
    float fl=lisse(q/150.+vec2(.3,uT*.07),3.).g,pl=max(bas,uJaugeE.y); vec3 cg=mix(vec3(.97,.50,.20),vec3(.80,.17,.15),smoothstep(-R*.9,R*.75,q.y+R*1.1*(fl-.5)));
    float lt=(texture(uGlyphe,q/(2.3*R)+.5).r-.5)*.46*R+dent*.9,gl=smoothstep(-.55,.55,lt),autour=exp(-max(-lt,0.)/1.7)*(1.-gl);
    pap=pose(pap,encre,V*dans*(1.-pl)*(.07+.10*b2+.26*exp(min(d,0.)/1.5)+.62*gl)); pap=mix(pap,vec3(.19,.06,.09)*(1.+dent),V*uJaugeE.y*dans*(1.-bas)*.93);
    float kp=.86+.5*b2+dent*1.1+.62*exp(min(d,0.)/2.2)+.42*exp(-max(e,0.)/2.)+.42*autour; pap=pose(pap,cg,V*dans*bas*(1.-gl)*kp);
    pap=mix(pap,vec3(1.,.70,.30),V*ch*dans*bas*(1.-gl)*(1.-autour)*smoothstep(.40,.80,fl)*.62);
    // la touche : le blanc du papier, net ; un reflet d'or y passe quand elle est prete
    float rf=exp(-pow((q.x*.8+q.y*.5+R*1.6-fract(uT*.21)*R*9.)/5.5,2.)); pap=mix(pap,mix(vec3(1.,.97,.89),vec3(1.,.83,.42),uJaugeE.x*rf),V*dans*pl*gl*.97); } }
  // le trait du gardien : l'encre se retire d'un coup de pinceau
  if(uTraitV.x>.01){ float x=(p.x-uTrait.x)/(uTrait.y-uTrait.x),yy=p.y-uTrait.z; if(x>-.03&&x<1.03&&abs(yy)<uTrait.w*2.6){
    float e=(b1-.5)*5.+(b2-.5)*4.,hh=uTrait.w*(.74+.3*sin(x*3.1+.4)),sec=lisse(vec2(p.x/900.,p.y/46.),2.).r,d=max(abs(yy+e*.7)-hh,(abs(x-.5)-.5)*(uTrait.y-uTrait.x)+(sec-.4)*46.),dans=smoothstep(.9,-.9,d),fr=uTraitV.y*1.07-.035+e*.0016,re=uTraitV.z*1.07-.035+e*.0016;
    float k=dans*(.62+.4*b2+dent+.4*exp(min(d,0.)/2.4)); vec3 av=pose(pap,vec3(.93,.50,.28),k*.8),en=pap*mix(vec3(1.),vec3(.06,.08,.15),clamp(k*1.5,0.,.97)),mo=pose(pap,vec3(.99,.78,.46),k*1.1);
    float lx=uTrait.y-uTrait.x; vec3 t=mix(av,mo,smoothstep(1.,-1.,(x-re)*lx)); t=mix(t,en,smoothstep(1.4,-1.4,(x-fr)*lx)); pap=mix(pap,t,uTraitV.x); } }
  pap*=1.-.06*texture(uBruit,p/900.).b*smoothstep(-120.,0.,sd);
  // premier lavis, tres dilue, qui depasse un peu sous la peinture ; quelques gouttes tombees du pinceau
  float sv=sd+mix(-5.,15.,smoothstep(.34,.68,lisse(p/760.+.71,3.).r))+(n2.g-.5)*9.,lav=smoothstep(-.8,.8,sv)*(1.-peint),gt=0.,gb=0.;
  if(sd<3.&&sd>-74.&&res>6.){ vec2 g=goutte(p,74.,.3,1.1,3.6,dent); gt=g.x*smoothstep(-74.,-60.,sd); gb=g.y; }
  float brule=uFeu*(1.-peint); if(peint<.002&&lav<.004&&gt<.004&&(brule<.004||sd<-80.)){ o=vec4(pap,1.); return; }
  if(peint<.998){ vec2 e=vec2(34.)/uRes; vec3 s=texture(uScene,vUv).rgb*.28+(texture(uScene,vUv+e*vec2(1.,.4)).rgb+texture(uScene,vUv+e*vec2(-.4,1.)).rgb+texture(uScene,vUv-e*vec2(1.,.4)).rgb+texture(uScene,vUv+e*vec2(.4,-1.)).rgb)*.18; s=min(s*min(texture(uLum,vUv).rgb,vec3(1.1)),1.); s=mix(vec3(dot(s,vec3(.3,.55,.15))),s,1.25);
    float k=lav*(.17+.16*b2+dent*.3+.30*exp(-max(sv,0.)/1.9)+.30*exp(min(sd,0.)/4.)); k=max(k,gt*(.34+.5*gb)); pap*=mix(vec3(1.),pow(clamp(s,.04,.98),vec3(.8)),clamp(k,0.,1.)); }
  // embrasement : la feuille roussit autour de la peinture, un lisere de braise court dans la marge
  float bf=lisse(p/210.+vec2(0.,-uT*.05),3.).g,bl=sd+(9.+22.*b2*uFeu)*(1.-.72*smoothstep(4.,-12.,res)); vec3 br=vec3(0.); if(brule>.004){ pap=mix(pap,vec3(.11,.055,.05),brule*.88*smoothstep(-3.,5.,bl)); pap=mix(pap,pap*vec3(.86,.62,.42),brule*.8*smoothstep(-26.,0.,bl)); br=vec3(1.,.42,.12)*brule*(exp(-pow(bl/2.1,2.))*(.55+1.1*smoothstep(.35,.7,bf))+.16*exp(-abs(bl)/11.)); }
  vec2 u=vec2(sin(wo.y*.011+uT*1.1)+sin(wo.y*.023-uT*.7),cos(wo.x*.010+uT*.9))*.0007;
  for(int i=0;i<4;i++){ if(uOnde[i].w>0.){ vec2 v=wo-uOnde[i].xy; float l=length(v); float e=exp(-pow((l-uOnde[i].z)/26.,2.))*smoothstep(10.,110.,uOnde[i].z); u-=v/(l+1.)*e*uOnde[i].w/uVue.y*.5; } }
  vec2 uv=vUv+vec2(u.x,-u.y);
  vec3 c=texture(uScene,uv).rgb; vec3 L=texture(uLum,uv).rgb;
  float nl=(texture(uBruit,wo/560.).r-.5); L*=1.+nl*.16; L=min(L,vec3(1.+.2*(L-1.)/(abs(L-1.)+.25))); c*=L;
  vec3 lu=min(texture(uLueur,uv).rgb,vec3(1.5)); c=c+lu*(1.-min(c,1.)*.82);
  // pigment : grain du papier, auréoles, bord mouille
  float gr=texture(uMat,wo/300.).r-.5; float lum=dot(c,vec3(.3,.55,.15));
  c=pig(min(c,1.),1.+gr*uGrain*(.9-.4*lum)+texture(uBruit,wo/1100.).b*.05);
  c=mix(c,pap,uFlou);
  vec2 vi=(vUv-.5)*vec2(1.05,1.); c*=1.-dot(vi,vi)*.34;
  c=mix(c,uFlash,uFlashA);
  // le pigment s'est depose au bord en sechant, et une eau plus claire est revenue par endroits
  float dep=max(sd,0.),eau=smoothstep(.46,.7,n2.g)*exp(-pow((dep-13.)/8.,2.));
  c=pig(c,1.+(.52-.34*mou)*exp(-dep/3.4)+.20*smoothstep(52.,0.,dep)*b1-.20*eau);
  if(uJaugeE.w>.01) c+=vec3(1.,.42,.14)*uJaugeE.w*max(uJaugeE.x,uJaugeE.y)*(.30+.07*sin(uT*3.4))*exp(-max(length(p-uJauge.xy)-uJauge.z-20.,0.)/30.)*(1.-.6*c.r); // l'ardeur de la braise deborde sur la peinture
  c+=vec3(1.,.40,.12)*uFeu*.34*exp(-dep/54.)*(.45+.8*bf)*(1.-.6*c.r);
  o=vec4(mix(pap,c,peint)+br,1.);
}`;
