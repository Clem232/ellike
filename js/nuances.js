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
uniform sampler2D uA0,uA1,uBruit; uniform vec3 uBrume,uEclat;
void main(){
  vec4 t=vA.x<.5/255.?texture(uA0,vU):texture(uA1,vU); float a=t.a; if(a<.003) discard; vec3 c=t.rgb/max(a,.004)*vC.rgb;
  float l=dot(c,vec3(.3,.55,.15));
  if(vB.x+vB.y>0.){ float n=texture(uBruit,vW*.0052).g*.7+texture(uBruit,vW*.021).r*.3;
    if(vB.y>0.){ float e=smoothstep(n-.06,n+.06,vB.y*1.3-.15); float rim=exp(-abs(n-(vB.y*1.3-.15))*26.)*step(.01,1.-vB.y); c=mix(c,vec3(.05,.07,.13)+vec3(.20,.26,.38)*l*l,e); c*=1.-rim*.45; }
    if(vB.x>0.) a*=smoothstep(vB.x*1.25-.2,vB.x*1.25-.02,n+.02); }
  c=mix(c,vec3(l)*vec3(.60,.67,.80),vB.z);
  c=mix(c,uBrume,vA.y); c=mix(c,uEclat,vA.z); a*=vC.a; o=vec4(c*a,a*(1.-vA.w));
}`;

const FS_POST = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uScene,uLum,uLueur,uBruit,uMat; uniform vec2 uRes,uCam,uVue; uniform float uT,uSec,uMal,uFlou,uGrain;
uniform vec4 uMarge,uEncoche; uniform vec3 uPapier,uFlash; uniform vec4 uOnde[4]; uniform float uFlashA,uTaches;
uniform vec4 uLav[8],uLavO[8],uLavC[8]; uniform float uLavN,uLavS; // lavis de l'interface : boite, origine de la coulure + portee + force, couleur + sechage
vec3 pig(vec3 c,float d){ return pow(clamp(c,.002,.998),vec3(max(d,.05))); }
void main(){
  vec2 p=vec2(vUv.x,1.-vUv.y)*uRes; // unites virtuelles (hauteur 900)
  vec2 wo=(uCam+(p-uRes*.5)*(uVue.y*2./uRes.y));
  float b1=texture(uBruit,p/820.).g,b2=texture(uBruit,p/210.+.4).r,b3=texture(uBruit,p/64.).g;
  // cadre : la peinture s'arrete avant le bord de la feuille
  float sd=min(min(p.x-uMarge.x,uRes.x-uMarge.z-p.x),min(p.y-uMarge.y,uRes.y-uMarge.w-p.y));
  float enc=max(p.x-uEncoche.z,p.y-uEncoche.w); enc=min(enc,0.)+length(max(vec2(p.x-uEncoche.z,p.y-uEncoche.w),0.)); if(uEncoche.z>1.) sd=min(sd,enc);
  sd+=(b1-.5)*26.+(b2-.5)*13.+(b3-.5)*4.;
  sd-=uMal*(46.+90.*b1);
  // sechage : 1 = feuille blanche, 0 = peinture complete
  vec2 ce=(p-uRes*.5)/uRes.y; float f=(b1*.62+b2*.25+b3*.13)*.75+length(ce)*.42-.05; float se=(1.-uSec)*1.35-.16; float sw=(se-f)*420.; if(uSec>.001) sd=min(sd,sw);
  float peint=smoothstep(-.4,1.4,sd);
  vec3 pap=uPapier*(1.+(texture(uMat,p/330.).r-.5)*.2);
  // eclaboussures et aureoles sur la marge
  if(uLavN>.5){ float gm=texture(uMat,p/210.).r-.5,n=(b1-.5)*24.+(b2-.5)*17.+(b3-.5)*6.,ec=texture(uBruit,p/118.+.31).r*.62+texture(uBruit,p.yx/640.+.1).r*.48;
    for(int i=0;i<8;i++){ if(float(i)>=uLavN) break; vec4 B=uLav[i],O=uLavO[i],C=uLavC[i]; vec2 q=abs(p-B.xy)-B.zw; if(max(q.x,q.y)>64.) continue;
      float m=n*(1.-.45*smoothstep(150.,420.,B.z)); float d=length(max(q+9.,0.))+min(max(q.x+9.,q.y+9.),0.)-9.+m; float c=length((p-O.xy)*vec2(.86,1.2))-O.z+n*1.9; float h=clamp(.5+.5*(c-d)/22.,0.,1.); d=mix(d,c,h)+22.*h*(1.-h); // la coulure avance depuis l'origine
      float bord=exp(min(d,0.)/3.2),dans=smoothstep(1.,-1.,d),den=.30+.34*b1+.16*(p.y-B.y)/B.w+gm*.55; den=max(den,.05)*(1.-.6*C.w)+bord*(.42+.2*C.w)+.12*exp(-pow((d+13.)/5.,2.))*b2;
      float pt=smoothstep(.705,.72,ec)*smoothstep(30.,9.,d)*smoothstep(-1.,2.,d)*smoothstep(8.,-26.,c); float k=O.w*(dans*den+pt*.5);
      pap=mix(pap*pow(clamp(C.rgb,.02,.99),vec3(k*1.15)),mix(pap,C.rgb*vec3(.74,.68,.72),clamp(k*1.25,0.,.86)),uLavS); } }
  float g=texture(uBruit,p/520.+.17).g; pap*=1.-.07*texture(uBruit,p/900.).b*smoothstep(-120.,0.,sd);
  vec2 pr=vec2(p.x*.83+p.y*.56,p.y*.83-p.x*.56); float gou=smoothstep(.70,.715,texture(uBruit,pr/210.+.6).r*.6+texture(uBruit,pr.yx/1130.+.23).r*.5)*smoothstep(-60.,-6.,sd)*(1.-peint)*uTaches;
  if(peint<.002&&gou<.01){ o=vec4(pap,1.); return; }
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
  c=pig(c,1.+.55*exp(-max(sd,0.)/4.5)+.22*smoothstep(60.,0.,sd)*b2);
  c=mix(c,pap,.16*exp(-pow((sd-11.)/6.,2.)));
  vec3 gc=pig(texture(uScene,vec2(.5)).rgb*.8+.1,1.1);
  o=vec4(mix(mix(pap,pap*gc,gou*.65),c,peint),1.);
}`;
