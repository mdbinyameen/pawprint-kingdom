#include "gfx.h"
#include "rlgl.h"
#include <array>
#include <cstddef>
#include <string>

#if defined(GRAPHICS_API_OPENGL_ES3)
static const std::string HEAD = "#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n";
#else
static const std::string HEAD = "#version 330\n";
#endif

// ---- Shaders
static const char *NOISE = R"(
float h2(vec2 p){uvec2 q=uvec2(ivec2(p))*uvec2(1597334673u,3812015801u);uint n=(q.x^q.y)*1597334673u;return float(n>>8)/16777215.;}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return n2(p)*.5+n2(p*2.03)*.27+n2(p*4.1)*.15+n2(p*8.2)*.08;}
)";
static const char *LIGHT = R"(
uniform vec3 sunDir,sun,sky,ground,fog,eye;uniform float fogD,dark,time,clouds,wet;
/** Bright lines that sunlight draws through moving water. */
float ripple(vec3 w){if(wet<.5)return 0.;float a=1.-abs(sin(w.x*.8+w.y*.3+sin(w.z*.7+time*.9)*1.5+time*.4)),b=1.-abs(sin(w.z*.85+sin(w.x*.75-time*.7)*1.6-time*.3));return pow(max(a,b),7.)*.8+pow(a*b,3.)*1.4;}
vec3 misty(vec3 c,vec3 w){float d=distance(w,eye);float f=1.-exp(-pow(d*fogD,2.));float s=pow(max(dot(normalize(w-eye),sunDir),0.),6.);return mix(c,mix(fog,sun,s*.35)*(1.-dark*.65),f);}
)";
static const char *SHAPE_VS = R"(
layout(location=0) in vec3 pos;layout(location=1) in vec3 nrm;layout(location=2) in vec4 a0;layout(location=3) in vec4 a1;layout(location=4) in vec4 a2;layout(location=5) in vec4 a3;layout(location=6) in vec4 a4;
uniform mat4 vp;uniform float isBox,time;out vec3 w,n;out vec4 col;out vec3 more;out vec4 hair;
void main(){
  mat3 B=mat3(a0.x,a1.x,a2.x,a0.y,a1.y,a2.y,a0.z,a1.z,a2.z);vec3 s=max(vec3(length(B[0]),length(B[1]),length(B[2])),vec3(1e-5));mat3 N=mat3(B[0]/s.x,B[1]/s.y,B[2]/s.z);vec3 p;
  if(isBox>.5){float r=(a4.w<0.?-a4.w:.24)*min(s.x,min(s.y,s.z));p=N*(pos*(s*.5-r)+nrm*r);n=N*nrm;}else{p=B*pos;n=normalize(N*(nrm/s));}
  w=p+vec3(a0.w,a1.w,a2.w);if(a4.y>0.)w.xz+=vec2(sin(time*1.4+w.x*.15),cos(time*1.1+w.z*.17))*.05*a4.y;
  col=a3;more=vec3(a4.x,a4.z,0.);hair=vec4(pos*s,a4.w);gl_Position=vp*vec4(w,1.);})";
static const char *DIRT_VS = R"(
layout(location=0) in vec3 pos;layout(location=1) in vec3 nrm;layout(location=2) in vec3 tint;uniform mat4 vp;out vec3 w,n;out vec4 col;out vec3 more;out vec4 hair;
void main(){w=pos;n=nrm;col=vec4(tint,0.);more=vec3(.05,0.,1.);hair=vec4(0.);gl_Position=vp*vec4(w,1.);})";
static const char *GRASS_VS = R"(
layout(location=0) in vec3 pos;layout(location=1) in vec3 nrm;layout(location=2) in vec4 a0;layout(location=3) in vec4 a1;uniform mat4 vp;uniform float time;uniform vec3 feet,eye,blade,tip;out vec3 w,n;out vec4 col;out vec3 more;out vec4 hair;
void main(){hair=vec4(0.);float c=cos(a1.x),s=sin(a1.x),h=pos.y,size=a0.w*(1.-smoothstep(38.,52.,distance(a0.xz,eye.xz)));vec3 p=vec3(c*pos.x,h,s*pos.x)*size*vec3(1.,1.25,1.);float bend=h*h*size;
  p.x+=bend*(.3*sin(time*1.7+a0.x*.35+a0.z*.2)+.12*sin(time*4.+a0.z));p.z+=bend*.22*cos(time*1.4+a0.z*.3);vec2 d=a0.xz-feet.xz;float q=length(d);float near=1.-smoothstep(.4,1.5,q);p.xz+=d/max(q,.05)*near*bend*1.4;p.y*=1.-near*.55;
  w=a0.xyz+p;n=normalize(vec3(s*.25,1.,-c*.25));col=vec4(mix(blade*vec3(.1,.2,.24),mix(blade,tip,a1.z)*(1.-.42*a1.w),h)*(.75+a1.y*.55),0.);more=vec3(.2,0.,2.);gl_Position=vp*vec4(w,1.);})";
static const char *LIT_FS = R"(
in vec3 w,n;in vec4 col;in vec3 more;in vec4 hair;out vec4 o;uniform sampler2D shade;uniform mat4 lvp;uniform float shadeOn,shadePx;
float lightHere(vec3 N){if(shadeOn<.5)return 1.;vec4 q=lvp*vec4(w+N*.06,1.);vec3 p=q.xyz/q.w*.5+.5;if(p.x<.01||p.y<.01||p.x>.99||p.y>.99||p.z>1.)return 1.;float s=0.,z=p.z-.0012;
  vec2 g=p.xy/shadePx-.5,f=fract(g),b=(floor(g)+.5)*shadePx;for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){vec2 wt=vec2(x==-1?1.-f.x:x==2?f.x:1.,y==-1?1.-f.y:y==2?f.y:1.);s+=step(z,texture(shade,b+vec2(float(x),float(y))*shadePx).r)*wt.x*wt.y;}return s/9.;}
void main(){vec3 N=normalize(n),V=normalize(eye-w),A=col.rgb;if(dot(N,V)<0.&&more.z<.5)N=-N;
  if(hair.w>.5){float near=1.-smoothstep(12.,26.,distance(w,eye));vec2 q=vec2(atan(hair.x,hair.z)*9.,hair.y*9.);float a=n2(q*vec2(3.2,1.)),b=n2(q*vec2(6.5,2.)+7.);A*=1.+((a-.5)*.42+(b-.5)*.4)*near;N=normalize(N+vec3(a-.5,0.,b-.5)*.34*near);}
  if(more.z>.5&&more.z<1.5){float g=fbm(w.xz*1.7),k=n2(w.xz*9.);A*=.72+g*.55+(k-.5)*.12;N=normalize(N+vec3(n2(w.xz*5.)-.5,0.,n2(w.zx*5.+9.)-.5)*.28);}
  float l=dot(N,sunDir),d=max(l,0.),sh=lightHere(N);if(more.z>1.5)d=.55+.45*d;vec3 c=A*(mix(ground,sky,N.y*.5+.5)*(1.-dark*.55)+sun*d*sh*(1.-dark*.75));
  vec3 H=normalize(sunDir+V);float g=more.x;c+=sun*pow(max(dot(N,H),0.),mix(10.,160.,g))*g*sh*(1.-dark);c+=(sky*.5+sun*.16*max(dot(-V,sunDir)+.5,0.))*pow(1.-max(dot(N,V),0.),3.)*(.2+hair.w*.45+g*.5)*(more.z>.5?.3:1.);
  if(more.z>1.5)c+=A*sun*pow(max(dot(-V,sunDir),0.),3.)*.8*sh;c+=A*sun*ripple(w)*max(N.y,0.)*(.35+.65*sh);c+=A*col.a*2.2;c=more.y<-.5?vec3(.02,.055,.07):mix(c,vec3(1.25,1.15,.95),more.y*.75);o=vec4(misty(c,w),1.);})";
// Bodies with joints: smooth like good vinyl, with soft light that wraps around, a wide gentle shine and a bright edge.
static const char *SKIN_VS = R"(
layout(location=0) in vec3 pos;layout(location=1) in vec3 nrm;layout(location=2) in vec4 tint;layout(location=3) in vec4 joint;layout(location=4) in vec4 weight;layout(location=5) in float shine;
uniform mat4 vp;uniform vec4 bones[144];out vec3 w,n;out vec4 col;out float gl;
void main(){vec4 a=vec4(0.),b=vec4(0.),c=vec4(0.);for(int i=0;i<4;i++){int j=int(joint[i]+.5)*3;a+=bones[j]*weight[i];b+=bones[j+1]*weight[i];c+=bones[j+2]*weight[i];}
  vec4 p=vec4(pos,1.);n=vec3(dot(a.xyz,nrm),dot(b.xyz,nrm),dot(c.xyz,nrm));w=vec3(dot(a,p),dot(b,p),dot(c,p));col=tint;gl=shine;gl_Position=vp*vec4(w,1.);})";
static const char *SKIN_FS = R"(
in vec3 w,n;in vec4 col;in float gl;out vec4 o;uniform sampler2D shade;uniform mat4 lvp;uniform float shadeOn,shadePx,white,glowing;
float lightHere(vec3 N){if(shadeOn<.5)return 1.;vec4 q=lvp*vec4(w+N*.07,1.);vec3 p=q.xyz/q.w*.5+.5;if(p.x<.01||p.y<.01||p.x>.99||p.y>.99||p.z>1.)return 1.;vec2 g=p.xy/shadePx-.5,f=fract(g);g=(floor(g)+.5)*shadePx;float s=0.,z=p.z-.0016;for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++)s+=step(z,texture(shade,g+vec2(float(x),float(y))*shadePx).r)*(x<0?1.-f.x:x>1?f.x:1.)*(y<0?1.-f.y:y>1?f.y:1.);return smoothstep(0.,1.,s/9.);}
void main(){vec3 N=normalize(n),V=normalize(eye-w),A=col.rgb;float ao=col.a,soft=1.-smoothstep(.35,.65,gl),l=dot(N,sunDir),wrap=.3*soft,d=max((l+wrap)/(1.+wrap),0.),sh=lightHere(N);
  vec3 c=A*(mix(ground,sky,N.y*.5+.5)*ao*1.65*(1.-dark*.55)+sun*d*sh*mix(.6,1.,ao)*(1.-dark*.75));c+=A*A*sun*soft*.3*(1.-smoothstep(0.,.5,abs(l+.05)))*ao*(1.-dark);
  vec3 H=normalize(sunDir+V);float nh=max(dot(N,H),0.);c+=sun*sh*(1.-dark)*mix(pow(nh,170.*gl+9.)*gl,pow(nh,12.)*.045+pow(nh,48.)*.06,soft);
  float rim=pow(1.-max(dot(N,V),0.),3.);c+=(sky*.6+sun*.25*max(dot(-V,sunDir)+.6,0.))*rim*mix(.12+gl*.6,.3,soft)*ao;if(gl>.6)c+=mix(sky,sun*.35,.4)*pow(max(reflect(-V,N).y,0.),3.)*(gl-.5)*.55*ao;
  c+=A*sun*ripple(w)*max(N.y+.2,0.)*.6;c+=A*glowing*2.2;c=white<-.5?vec3(.02,.055,.07):mix(c,vec3(1.25,1.15,.95),white*.75);o=vec4(misty(c,w),1.);})";
static const char *SKIN_DEPTH_FS = "out vec4 o;void main(){o=vec4(1.);}";
static const char *DEPTH_FS = "in vec3 w,n;in vec4 col;in vec3 more;out vec4 o;void main(){o=vec4(1.);}";
static const char *SKY_VS = "layout(location=0) in vec3 pos;uniform mat4 vp;uniform vec3 eye;out vec3 d;void main(){d=pos;vec4 p=vp*vec4(eye+pos*200.,1.);gl_Position=p.xyww;}";
static const char *SKY_FS = R"(
in vec3 d;out vec4 o;uniform vec3 top,mid,low;
void main(){vec3 n=normalize(d);float y=n.y;vec3 c=mix(low,mid,smoothstep(-.08,.18,y));c=mix(c,top,smoothstep(.12,.75,y));float s=max(dot(n,sunDir),0.);c+=sun*(smoothstep(.9992,.9996,s)*9.+pow(s,220.)*.7+pow(s,12.)*.28)*(1.-dark);
  if(y>.02){vec2 p=n.xz/(y+.12);float a=fbm(p*1.1+time*.012),b=fbm(p*1.1+time*.012+sunDir.xz*.12);float k=smoothstep(.48,.74,a);vec3 cl=mix(vec3(.62,.68,.78),vec3(1.25,1.18,1.05),clamp(.55+(a-b)*3.,0.,1.));c=mix(c,mix(fog*1.3,cl,clouds),k*.85*min(clouds*2.,1.)*smoothstep(.02,.2,y));}if(wet>.5)c+=sun*pow(max(y,0.),3.)*(.12+.3*ripple(vec3(n.x/(y+.1)*4.,0.,n.z/(y+.1)*4.)));
  c=mix(c,vec3(.02,.05,.04)+low*.12,dark*.85);o=vec4(c,1.);})";
static const char *WATER_VS = "layout(location=0) in vec3 pos;uniform mat4 vp;out vec3 w;void main(){w=pos;gl_Position=vp*vec4(w,1.);}";
static const char *WATER_FS = R"(
in vec3 w;out vec4 o;uniform vec3 deep,mid,top;uniform float hot;
void main(){if(hot>.5){vec2 q=w.xz*.16;float a=fbm(q+vec2(fbm(q*1.7+time*.05),fbm(q*1.3-time*.04))*1.6),b=fbm(w.xz*.7+time*.06);float crack=1.-smoothstep(.0,.13,abs(a-.5)),crust=smoothstep(.35,.7,b);vec3 c=mix(vec3(.9,.13,.02),vec3(.12,.02,.015),crust*(1.-crack))+vec3(3.4,1.15,.18)*crack*(.75+.25*sin(time*1.3+a*20.));o=vec4(misty(c,w),1.);return;}float e=.12;vec2 q=w.xz*.55;float a=fbm(q+time*.22),b=fbm(q+vec2(e,0.)+time*.22),c2=fbm(q+vec2(0.,e)+time*.22);vec3 n=normalize(vec3((a-b)*1.5,1.,(a-c2)*1.5)),v=normalize(eye-w);float f=.04+.96*pow(1.-max(dot(n,v),0.),4.);
  vec3 r=reflect(-v,n);vec3 c=mix(deep,mix(mid,top,clamp(r.y,0.,1.)),f);float s=max(dot(r,sunDir),0.);c+=sun*(pow(s,260.)*7.+pow(s,30.)*.25)*(1.-dark);vec2 cell=floor(w.xz*3.);float tw=step(.985,h2(cell+400.))*pow(max(sin(time*3.+h2(cell+700.)*40.),0.),8.);c+=vec3(3.)*tw*smoothstep(.35,.0,length(fract(w.xz*3.)-.5));
  o=vec4(misty(c,w),.74+f*.25);})";
static const char *FX_VS = R"(
layout(location=0) in vec3 pos;layout(location=1) in vec3 uvw;layout(location=2) in vec4 a0;layout(location=3) in vec4 a1;layout(location=4) in vec4 a2;layout(location=5) in vec4 a3;layout(location=6) in vec4 a4;uniform mat4 vp;uniform vec3 camR,camU;out vec2 uv;out vec4 col;out vec4 more;out vec3 w;
void main(){uv=uvw.xy;col=a3;more=a4;vec3 t=vec3(a0.w,a1.w,a2.w);if(a4.x<.5)w=t+(camR*pos.x+camU*pos.y)*a0.x;else{vec3 p=pos;if(a4.x>2.5&&a4.x<3.5)p.xz*=mix(.18,1.,p.y*p.y);w=vec3(dot(a0.xyz,p),dot(a1.xyz,p),dot(a2.xyz,p))+t;}gl_Position=vp*vec4(w,1.);})";
static const char *FX_FS = R"(
in vec2 uv;in vec4 col;in vec4 more;in vec3 w;out vec4 o;uniform float time;
float h2(vec2 p){uvec2 q=uvec2(ivec2(p))*uvec2(1597334673u,3812015801u);uint n=(q.x^q.y)*1597334673u;return float(n>>8)/16777215.;}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){int m=int(more.x+.5);float k=more.y,a=1.;vec3 c=col.rgb;
  if(m==0)a=smoothstep(1.,.2,length(uv*2.-1.));
  else if(m==1){float head=k*1.7;a=smoothstep(head-.8,head-.05,uv.x)*step(uv.x,head)*smoothstep(0.,.1,uv.y)*smoothstep(1.,.65,uv.y)*(1.-smoothstep(.65,1.,k));c=mix(c*.75,vec3(1.5,1.6,1.1),smoothstep(.3,.08,uv.y)*.8);}
  else if(m==2){a=pow(1.-uv.y,1.6)*(1.-k)*(.45+.75*n2(vec2(uv.x*46.,uv.y*4.-time*7.)));a=min(a*1.5,1.);c*=.8+pow(1.-uv.y,6.);}
  else if(m==3){float s=sin(uv.x*18.85+uv.y*8.-time*15.)*.5+.5,q=n2(vec2(uv.x*24.-time*9.,uv.y*9.));a=smoothstep(.25,.95,s*.65+q*.5)*smoothstep(0.,.12,uv.y)*smoothstep(1.,.7,uv.y)*.8;c*=.6+s*.9;}
  else if(m==4)a=pow(1.-uv.y,1.4)*(.35+.65*n2(vec2(uv.x*30.,uv.y*6.-time*4.)));
  else if(m==5){float d=length(uv*2.-1.);a=smoothstep(1.,.97,d)*(.16+.3*step(d,k)+.6*smoothstep(.88,.94,d));}
  else {float e=max(abs(uv.x*2.-1.),0.);a=.16+.3*step(uv.y,k)+.5*smoothstep(.86,.93,e);a*=smoothstep(1.,.99,e);}
  a*=col.a;if(a<.004)discard;o=vec4(c,a);})";
static const char *SCREEN_FS_HEAD = "in vec2 fragTexCoord;in vec4 fragColor;out vec4 o;uniform sampler2D texture0;uniform vec2 px;\n";
static const char *BRIGHT_FS = "void main(){vec3 c=vec3(0.);for(int y=0;y<2;y++)for(int x=0;x<2;x++)c+=min(texture(texture0,fragTexCoord+(vec2(float(x),float(y))-.5)*2.*px).rgb,vec3(6.));c*=.25;float l=max(c.r,max(c.g,c.b));o=vec4(c*smoothstep(1.35,2.6,l),1.);}";
static const char *BLUR_FS = "void main(){vec3 c=texture(texture0,fragTexCoord).rgb*.2;float s[4]=float[4](.17,.12,.07,.04);for(int i=0;i<4;i++){vec2 d=px*(float(i)*2.+1.5);c+=(texture(texture0,fragTexCoord+d).rgb+texture(texture0,fragTexCoord-d).rgb)*s[i];}o=vec4(c,1.);}";
static const char *FINISH_FS = R"(uniform sampler2D glowT;uniform float exposure,glowOn;
vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float lum(vec2 q){vec3 c=texture(texture0,q).rgb;return dot(c/(c+1.),vec3(.3,.59,.11));}
/** Smooths the steps on slanted edges by looking along each edge. */
vec3 clean(vec2 q){float a=lum(q+px*vec2(-1.,-1.)),b=lum(q+px*vec2(1.,-1.)),c=lum(q+px*vec2(-1.,1.)),d=lum(q+px*vec2(1.,1.)),m=lum(q),lo=min(m,min(min(a,b),min(c,d))),hi=max(m,max(max(a,b),max(c,d)));if(hi-lo<max(.02,hi*.08))return texture(texture0,q).rgb;
  vec2 e=vec2(-((a+b)-(c+d)),(a+c)-(b+d));e=clamp(e/(min(abs(e.x),abs(e.y))+max((a+b+c+d)*.03,.004)),vec2(-6.),vec2(6.))*px;vec3 n=.5*(texture(texture0,q-e/6.).rgb+texture(texture0,q+e/6.).rgb),w=n*.5+.25*(texture(texture0,q-e*.5).rgb+texture(texture0,q+e*.5).rgb);float l=dot(w/(w+1.),vec3(.3,.59,.11));return l<lo||l>hi?n:w;}
void main(){vec3 c=clean(fragTexCoord);if(glowOn>.5)c+=texture(glowT,fragTexCoord).rgb*.55;c=pow(film(c*exposure),vec3(1./2.2));vec2 q=fragTexCoord-.5;c*=1.-dot(q,q)*.32;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.04);c=mix(c,c*c*(3.-2.*c),.22);c*=mix(vec3(.96,.99,1.05),vec3(1.04,1.,.95),smoothstep(.1,.8,l));o=vec4(c,1.);})";

static unsigned program(const std::string &vs, const std::string &fs) { return rlLoadShaderProgram((HEAD + vs).c_str(), (HEAD + fs).c_str()); }
static int loc(unsigned p, const char *n) { return rlGetLocationUniform(p, n); }
static void set(unsigned p, const char *n, float v) { rlSetUniform(loc(p, n), &v, RL_SHADER_UNIFORM_FLOAT, 1); }
static void set(unsigned p, const char *n, V3 v) { rlSetUniform(loc(p, n), &v, RL_SHADER_UNIFORM_VEC3, 1); }
static void set(unsigned p, const char *n, Tint v) { rlSetUniform(loc(p, n), &v, RL_SHADER_UNIFORM_VEC3, 1); }
static void set(unsigned p, const char *n, const Matrix &m) { rlSetUniformMatrix(loc(p, n), m); }

// ---- Instances
static void fill(float *m, const Xf &t) { float v[12] = {t.x.x, t.y.x, t.z.x, t.p.x, t.x.y, t.y.y, t.z.y, t.p.y, t.x.z, t.y.z, t.z.z, t.p.z}; std::copy(v, v + 12, m); }
Inst makeInst(const Xf &t, Tint c, float glow, float gloss, float sway, float white, float fur) { Inst i{}; fill(i.m, t); i.r = c.r; i.g = c.g; i.b = c.b; i.glow = glow; i.gloss = gloss; i.sway = sway; i.white = white; i.fur = fur; return i; }
void Gfx::fx(FxShape s, FxLook look, const Xf &t, Tint c, float alpha, float k, bool light, float power) { FxInst i{}; fill(i.m, t); i.r = c.r * power; i.g = c.g * power; i.b = c.b * power; i.alpha = alpha; i.look = float(look); i.k = k; fxList[s][light].push_back(i); }
void Gfx::puff(V3 p, float size, Tint c, float alpha, bool light) { Xf t; t.x = {size, 0, 0}; t.p = p; fx(QUAD, SOFT, t, c, alpha, 0, light); }

// ---- Shapes, all about one step wide
struct Geo { std::vector<float> v; std::vector<unsigned short> i; void add(V3 p, V3 n) { v.insert(v.end(), {p.x, p.y, p.z, n.x, n.y, n.z}); } int size() const { return int(v.size() / 6); } void quad(int a, int b, int c, int d) { for (int q : {a, b, c, b, d, c}) i.push_back((unsigned short)q); } };
static Geo roundBox() { // pos holds the corner, nrm the direction to round it off. The shader puts them together.
  Geo g; const V3 axes[3] = {{1, 0, 0}, {0, 1, 0}, {0, 0, 1}}; const float t[6] = {-1, -.45f, 0, 0, .45f, 1};
  for (int f = 0; f < 6; f++) { V3 n = axes[f / 2] * (f % 2 ? 1.f : -1.f), u = axes[(f / 2 + 1) % 3], v = axes[(f / 2 + 2) % 3]; int base = g.size(); for (int y = 0; y < 6; y++) for (int x = 0; x < 6; x++) g.add(n + u * (x < 3 ? -1.f : 1.f) + v * (y < 3 ? -1.f : 1.f), Vector3Normalize(n + u * t[x] + v * t[y])); for (int y = 0; y < 5; y++) for (int x = 0; x < 5; x++) g.quad(base + y * 6 + x, base + y * 6 + x + 1, base + y * 6 + x + 6, base + y * 6 + x + 7); }
  return g;
}
static Geo sphere(int A, int B) { Geo g; for (int y = 0; y <= B; y++) for (int x = 0; x <= A; x++) { float a = x * TAU / A, b = y * PI / B; V3 p{std::sin(a) * std::sin(b), std::cos(b), std::cos(a) * std::sin(b)}; g.add(p, p); } for (int y = 0; y < B; y++) for (int x = 0; x < A; x++) { int q = y * (A + 1) + x; g.quad(q, q + 1, q + A + 1, q + A + 2); } return g; }
static Geo stone() { // A ball with flat sides.
  const float t = 1.618034f; V3 v[12] = {{-1, t, 0}, {1, t, 0}, {-1, -t, 0}, {1, -t, 0}, {0, -1, t}, {0, 1, t}, {0, -1, -t}, {0, 1, -t}, {t, 0, -1}, {t, 0, 1}, {-t, 0, -1}, {-t, 0, 1}}; const int f[60] = {0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1};
  Geo g; auto tri = [&](V3 a, V3 b, V3 c) { a = Vector3Normalize(a); b = Vector3Normalize(b); c = Vector3Normalize(c); V3 n = Vector3Normalize(a + b + c); int s = g.size(); g.add(a, n); g.add(b, n); g.add(c, n); for (int q = 0; q < 3; q++) g.i.push_back((unsigned short)(s + q)); };
  for (int i = 0; i < 60; i += 3) { V3 a = v[f[i]], b = v[f[i + 1]], c = v[f[i + 2]], ab = (a + b) * .5f, bc = (b + c) * .5f, ca = (c + a) * .5f; tri(a, ab, ca); tri(ab, b, bc); tri(ca, bc, c); tri(ab, bc, ca); } return g;
}
/** n sides. top: width at the top, 0 for a point. */
static Geo pillar(int n, float top) { Geo g; for (int i = 0; i < n; i++) { float a = i * TAU / n, b = (i + 1) * TAU / n, m = (a + b) / 2; bool soft = n > 4; V3 na = Vector3Normalize({std::sin(soft ? a : m), 1 - top, std::cos(soft ? a : m)}), nb = Vector3Normalize({std::sin(soft ? b : m), 1 - top, std::cos(soft ? b : m)}); int s = g.size(); g.add({std::sin(a), -.5f, std::cos(a)}, na); g.add({std::sin(b), -.5f, std::cos(b)}, nb); g.add({std::sin(a) * top, .5f, std::cos(a) * top}, na); g.add({std::sin(b) * top, .5f, std::cos(b) * top}, nb); g.quad(s, s + 1, s + 2, s + 3); for (float y : {-.5f, .5f}) { float r = y < 0 ? 1 : top; if (r <= 0) continue; int c = g.size(); V3 up{0, y * 2, 0}; g.add({0, y, 0}, up); g.add({std::sin(a) * r, y, std::cos(a) * r}, up); g.add({std::sin(b) * r, y, std::cos(b) * r}, up); for (int q = 0; q < 3; q++) g.i.push_back((unsigned short)(c + q)); } } return g; }
static Geo sheet(int n, int kind) { // Flat things for effects: 0 a square, 1 a crescent, 2 a round wall, 3 a disc, 4 a lane.
  Geo g; for (int i = 0; i <= n; i++) { float u = float(i) / n; for (int k = 0; k < 2; k++) { float v = float(k), a = (u - .5f) * 3.9f, thin = std::sin(u * PI); V3 p; if (kind == 1) { float r = 1 - v * .62f * thin; p = {std::sin(a) * r, 0, std::cos(a) * r}; } else if (kind == 2) p = {std::sin(u * TAU), v, std::cos(u * TAU)}; else if (kind == 0) p = {u * 2 - 1, v * 2 - 1, 0}; else if (kind == 3) p = {u * 2 - 1, 0, v * 2 - 1}; else p = {u - .5f, 0, v}; g.add(p, {u, v, 0}); } }
  for (int i = 0; i < n; i++) g.quad(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 3); return g;
}

static constexpr int F = RL_FLOAT;
static void vertices(unsigned vbo, int stride, int third) { rlEnableVertexBuffer(vbo); rlSetVertexAttribute(0, 3, F, false, stride, 0); rlEnableVertexAttribute(0); rlSetVertexAttribute(1, 3, F, false, stride, 12); rlEnableVertexAttribute(1); if (third) { rlSetVertexAttribute(2, third, F, false, stride, 24); rlEnableVertexAttribute(2); } }
void Gfx::bindInstances(Buf &b, int floats) { rlEnableVertexArray(b.vao); rlEnableVertexBuffer(b.inst); for (int i = 0; i < floats / 4; i++) { rlSetVertexAttribute(2 + i, 4, F, false, floats * 4, i * 16); rlEnableVertexAttribute(2 + i); rlSetVertexAttributeDivisor(2 + i, 1); } rlDisableVertexArray(); }
void Gfx::upload(Buf &b, const void *data, int n, int stride) { b.n = n; if (!n) return; if (n > b.room) { if (b.inst) rlUnloadVertexBuffer(b.inst); b.room = std::max(64, n * 3 / 2); b.inst = rlLoadVertexBuffer(nullptr, b.room * stride, true); bindInstances(b, stride / 4); } rlUpdateVertexBuffer(b.inst, data, n * stride, 0); }
void Gfx::drawBuf(const Buf &b, int n) { if (!n) return; rlEnableVertexArray(b.vao); if (n < 0) rlDrawVertexArrayElements(0, b.count, nullptr); else rlDrawVertexArrayElementsInstanced(0, b.count, nullptr, n); rlDisableVertexArray(); }

void Gfx::open(int shadowPixels) {
  auto make = [](const Geo &g, int third = 0) { Buf b; b.vao = rlLoadVertexArray(); rlEnableVertexArray(b.vao); b.vbo = rlLoadVertexBuffer(g.v.data(), int(g.v.size() * 4), false); vertices(b.vbo, 24, third); b.ibo = rlLoadVertexBufferElement(g.i.data(), int(g.i.size() * 2), false); b.count = int(g.i.size()); rlDisableVertexArray(); return b; };
  const Geo all[SHAPES] = {roundBox(), sphere(20, 13), stone(), pillar(12, 0), pillar(4, 0), pillar(10, .72f), sphere(7, 4)}; for (int i = 0; i < SHAPES; i++) { shape[i] = make(all[i]); }
  const int bits[FXSHAPES] = {1, 40, 64, 1, 1}; for (int i = 0; i < FXSHAPES; i++) for (Buf &b : fxs[i]) b = make(sheet(bits[i], i));
  Geo leaf; for (int i = 0; i < 4; i++) { float h = i / 3.f, w = .075f * (1 - h * h); leaf.add({-w, h, 0}, {0, 1, 0}); leaf.add({w, h, 0}, {0, 1, 0}); } for (int i = 0; i < 3; i++) leaf.quad(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 3); blade = make(leaf);
  Geo cube; for (int i = 0; i < 8; i++) cube.add({i & 1 ? 1.f : -1.f, i & 2 ? 1.f : -1.f, i & 4 ? 1.f : -1.f}, {0, 0, 0}); for (auto q : std::initializer_list<std::array<int, 4>>{{0, 1, 2, 3}, {4, 5, 6, 7}, {0, 1, 4, 5}, {2, 3, 6, 7}, {0, 2, 4, 6}, {1, 3, 5, 7}}) cube.quad(q[0], q[1], q[2], q[3]); skyB = make(cube);
  const std::string l = LIGHT, z = NOISE; lit = program(SHAPE_VS, l + z + LIT_FS); dirt = program(DIRT_VS, l + z + LIT_FS); blades = program(GRASS_VS, l + z + LIT_FS); depth = program(SHAPE_VS, DEPTH_FS); skyP = program(SKY_VS, l + z + SKY_FS); waterP = program(WATER_VS, l + z + WATER_FS); fxP = program(FX_VS, FX_FS); skinP = program(SKIN_VS, l + SKIN_FS); skinDepth = program(SKIN_VS, SKIN_DEPTH_FS);
  auto screen = [](const char *fs) { return LoadShaderFromMemory(nullptr, (HEAD + SCREEN_FS_HEAD + fs).c_str()); }; bright = screen(BRIGHT_FS); blur = screen(BLUR_FS); finish = screen(FINISH_FS);
  shadowSize = shadowPixels; shadowFbo = rlLoadFramebuffer(); rlEnableFramebuffer(shadowFbo); shadowTex = rlLoadTextureDepth(shadowSize, shadowSize, false); rlFramebufferAttach(shadowFbo, shadowTex, RL_ATTACHMENT_DEPTH, RL_ATTACHMENT_TEXTURE2D, 0); if (!rlFramebufferComplete(shadowFbo)) TraceLog(LOG_WARNING, "No room for shadows"); rlDisableFramebuffer();
}
void Gfx::resize(int w, int h, float sharp) {
  if (sceneT.id) { UnloadRenderTexture(sceneT); for (auto &b : bloomT) UnloadRenderTexture(b); } W = int(w * sharp); H = int(h * sharp);
  static int kind = PIXELFORMAT_UNCOMPRESSED_R16G16B16A16; sceneT = LoadRenderTextureEx(W, H, kind); if (kind != PIXELFORMAT_UNCOMPRESSED_R8G8B8A8 && !rlFramebufferComplete(sceneT.id)) { TraceLog(LOG_WARNING, "This phone has no bright pictures, using plain ones"); UnloadRenderTexture(sceneT); kind = PIXELFORMAT_UNCOMPRESSED_R8G8B8A8; sceneT = LoadRenderTextureEx(W, H, kind); } SetTextureFilter(sceneT.texture, TEXTURE_FILTER_BILINEAR); for (auto &b : bloomT) { b = LoadRenderTextureEx(W / 4, H / 4, kind); SetTextureFilter(b.texture, TEXTURE_FILTER_BILINEAR); SetTextureWrap(b.texture, TEXTURE_WRAP_CLAMP); }
}
void Gfx::close() { UnloadRenderTexture(sceneT); for (auto &b : bloomT) UnloadRenderTexture(b); for (Shader s : {finish, blur, bright}) UnloadShader(s); }
/** Sorted into squares of land, so only what can be seen is drawn. */
void Gfx::still(Shape s, const std::vector<Inst> &list) {
  constexpr float P = 40; std::vector<std::pair<std::pair<int, int>, std::vector<Inst>>> cells; for (const Inst &i : list) { std::pair<int, int> c{int(std::floor(i.m[3] / P)), int(std::floor(i.m[11] / P))}; auto f = std::find_if(cells.begin(), cells.end(), [&](auto &q) { return q.first == c; }); if (f == cells.end()) { cells.push_back({c, {}}); f = cells.end() - 1; } f->second.push_back(i); }
  for (auto &[c, all] : cells) { Patch p{{(c.first + .5f) * P, 0, (c.second + .5f) * P}, {}}; p.b.vao = rlLoadVertexArray(); rlEnableVertexArray(p.b.vao); vertices(shape[s].vbo, 24, 0); rlEnableVertexBufferElement(shape[s].ibo); rlDisableVertexArray(); p.b.count = shape[s].count; p.b.n = int(all.size()); p.b.inst = rlLoadVertexBuffer(all.data(), int(all.size() * sizeof(Inst)), false); bindInstances(p.b, sizeof(Inst) / 4); fixed[s].push_back(p); }
}
void Gfx::addGround(V3 c, const std::vector<float> &v, const std::vector<unsigned short> &idx) { Buf b; b.vao = rlLoadVertexArray(); rlEnableVertexArray(b.vao); b.vbo = rlLoadVertexBuffer(v.data(), int(v.size() * 4), false); vertices(b.vbo, 36, 3); b.count = int(idx.size()); b.ibo = rlLoadVertexBufferElement(idx.data(), b.count * 2, false); rlDisableVertexArray(); ground.push_back({c, b}); }
void Gfx::addGrass(V3 c, const std::vector<float> &list) {
  if (list.empty()) return; Patch p{c, {}}; p.b.vao = rlLoadVertexArray(); rlEnableVertexArray(p.b.vao); vertices(blade.vbo, 24, 0); rlEnableVertexBufferElement(blade.ibo); rlDisableVertexArray(); p.b.count = blade.count; p.b.n = int(list.size() / 8); p.b.inst = rlLoadVertexBuffer(list.data(), int(list.size() * 4), false); bindInstances(p.b, 8); grass.push_back(p);
}
void Gfx::clearLand() {
  auto drop = [](Buf &b, bool own) { if (b.vao) rlUnloadVertexArray(b.vao); if (b.inst) rlUnloadVertexBuffer(b.inst); if (own) { if (b.vbo) rlUnloadVertexBuffer(b.vbo); if (b.ibo) rlUnloadVertexBuffer(b.ibo); } b = {}; }; // Plants share one shape, so only their places go.
  for (auto &list : fixed) { for (Patch &p : list) drop(p.b, false); list.clear(); } for (Patch &p : grass) drop(p.b, false); grass.clear(); for (Patch &p : ground) drop(p.b, true); ground.clear(); drop(waterB, true);
}
void Gfx::setWater(float y, Tint c, bool hot) { waterY = y; waterC = c; lava = hot; Geo g; for (int i = 0; i < 4; i++) g.add({i & 1 ? 420.f : -420.f, y, i & 2 ? 420.f : -420.f}, {0, 1, 0}); g.quad(0, 1, 2, 3); waterB.vao = rlLoadVertexArray(); rlEnableVertexArray(waterB.vao); waterB.vbo = rlLoadVertexBuffer(g.v.data(), int(g.v.size() * 4), false); vertices(waterB.vbo, 24, 0); waterB.ibo = rlLoadVertexBufferElement(g.i.data(), int(g.i.size() * 2), false); waterB.count = 6; rlDisableVertexArray(); }

int Gfx::addSkin(const SkinMesh &m) {
  Buf b; b.vao = rlLoadVertexArray(); rlEnableVertexArray(b.vao); b.vbo = rlLoadVertexBuffer(m.v.data(), int(m.v.size() * sizeof(SkinVertex)), false); int off = 0; const int parts[6] = {3, 3, 4, 4, 4, 1}; for (int i = 0; i < 6; i++) { rlSetVertexAttribute(i, parts[i], F, false, sizeof(SkinVertex), off); rlEnableVertexAttribute(i); off += parts[i] * 4; }
  b.ibo = rlLoadVertexBufferElement(m.i.data(), int(m.i.size() * 2), false); b.count = int(m.i.size()); rlDisableVertexArray(); skins.push_back(b); return int(skins.size()) - 1;
}
void Gfx::skin(int id, const std::vector<Xf> &bones, float white, float glow) { SkinDraw d{id, {}, bones.size() > 1 ? bones[1].p : bones[0].p, white, glow}; for (const Xf &t : bones) if (d.bones.size() < 576) d.bones.insert( /* room for 48 joints, the ones with skin come first */d.bones.end(), {t.x.x, t.y.x, t.z.x, t.p.x, t.x.y, t.y.y, t.z.y, t.p.y, t.x.z, t.y.z, t.z.z, t.p.z}); skinList.push_back(std::move(d)); }

void Gfx::common(unsigned p, const Matrix &vp, const Light &l, const Camera3D &cam, float time, V3 feet, const Matrix &lvp) {
  rlEnableShader(p); set(p, "vp", vp); set(p, "eye", cam.position); set(p, "time", time); set(p, "sunDir", l.sunDir); set(p, "sun", l.sun); set(p, "sky", l.sky); set(p, "ground", l.ground); set(p, "fog", l.fog); set(p, "fogD", l.fogDensity); set(p, "dark", l.dark); set(p, "top", l.top); set(p, "mid", l.mid); set(p, "low", l.low); set(p, "feet", feet); set(p, "lvp", lvp); set(p, "deep", waterC); set(p, "clouds", l.clouds); set(p, "wet", l.wet); set(p, "hot", lava ? 1.f : 0.f); set(p, "blade", l.blade); set(p, "tip", l.tip); set(p, "shadePx", 1.f / shadowSize);
  int slot = 1; rlSetUniform(loc(p, "shade"), &slot, RL_SHADER_UNIFORM_INT, 1);
}
void Gfx::render(const Camera3D &cam, const Light &l, float time, V3 focus, V3 feet, bool shadows, bool bloom) {
  rlDrawRenderBatchActive(); shapesDrawn = 0; for (int i = 0; i < SHAPES; i++) { upload(shape[i], moving[i].data(), int(moving[i].size()), sizeof(Inst)); shapesDrawn += shape[i].n; }
  V3 gaze = Vector3Normalize(cam.target - cam.position); auto seen = [&](V3 c, float r, float most) { V3 d = c - cam.position; d.y = 0; float far = Vector3Length(d); return far < most + r && Vector3DotProduct(d, gaze) > far * .35f - r * 1.3f; }; for (int i = 0; i < FXSHAPES; i++) for (int k = 0; k < 2; k++) upload(fxs[i][k], fxList[i][k].data(), int(fxList[i][k].size()), sizeof(FxInst));
  // The sun's view. It moves in whole pixels, so shadow edges do not crawl.
  constexpr float R = 34; V3 f = focus; f.x = std::round(f.x); f.z = std::round(f.z); Matrix lv = MatrixLookAt(f + l.sunDir * 70.f, f, {0, 1, 0}), lvp = MatrixMultiply(lv, MatrixOrtho(-R, R, -R, R, 1, 160)); rlDisableBackfaceCulling(); rlEnableDepthTest(); rlEnableDepthMask();
  if (shadows) { rlEnableFramebuffer(shadowFbo); rlViewport(0, 0, shadowSize, shadowSize); rlClearScreenBuffers(); rlEnableShader(depth); set(depth, "vp", lvp); set(depth, "time", time); for (int i = 0; i < BEAD; i++) { set(depth, "isBox", i == BOX ? 1.f : 0.f); for (Patch &p : fixed[i]) if (flat(p.c, f) < 66) drawBuf(p.b, p.b.n); drawBuf(shape[i], shape[i].n); } rlEnableShader(skinDepth); set(skinDepth, "vp", lvp); for (auto &d : skinList) { if (flat(d.at, f) > (skinList.size() > 12 ? 22 : 30) || !seen(d.at, 8, 200)) continue; /* Nobody sees the shadows of a crowd behind the camera. */ rlSetUniform(loc(skinDepth, "bones"), d.bones.data(), RL_SHADER_UNIFORM_VEC4, int(d.bones.size() / 4)); drawBuf(skins[d.id], -1); } rlDisableShader(); rlDisableFramebuffer(); }
  BeginTextureMode(sceneT); ClearBackground(BLACK); rlDisableBackfaceCulling(); rlEnableDepthTest(); rlDisableColorBlend(); rlActiveTextureSlot(1); rlEnableTexture(shadowTex);
  Matrix view = MatrixLookAt(cam.position, cam.target, cam.up), vp = MatrixMultiply(view, MatrixPerspective(cam.fovy * DEG2RAD, double(W) / H, .1, 900));
  common(lit, vp, l, cam, time, feet, lvp); set(lit, "shadeOn", shadows ? 1.f : 0.f); for (int i = 0; i < SHAPES; i++) { set(lit, "isBox", i == BOX ? 1.f : 0.f); for (Patch &p : fixed[i]) if (seen(p.c, 30, i == BEAD ? 55 : 330)) { drawBuf(p.b, p.b.n); shapesDrawn += p.b.n; } drawBuf(shape[i], shape[i].n); }
  common(skinP, vp, l, cam, time, feet, lvp); set(skinP, "shadeOn", shadows ? 1.f : 0.f); for (auto &d : skinList) { if (!seen(d.at, 5, 200)) continue; set(skinP, "white", d.white); set(skinP, "glowing", d.glow); rlSetUniform(loc(skinP, "bones"), d.bones.data(), RL_SHADER_UNIFORM_VEC4, int(d.bones.size() / 4)); drawBuf(skins[d.id], -1); } skinList.clear();
  common(dirt, vp, l, cam, time, feet, lvp); set(dirt, "shadeOn", shadows ? 1.f : 0.f); for (Patch &p : ground) if (seen(p.c, 52, 420)) drawBuf(p.b, -1);
  common(blades, vp, l, cam, time, feet, lvp); set(blades, "shadeOn", shadows ? 1.f : 0.f); V3 look = Vector3Normalize(cam.target - cam.position); for (Patch &p : grass) { V3 d = p.c - cam.position; d.y = 0; if (Vector3Length(d) < 66 && Vector3DotProduct(d, look) > -18) drawBuf(p.b, p.b.n); }
  common(skyP, vp, l, cam, time, feet, lvp); drawBuf(skyB, -1); // Drawn last of the solid things, only where nothing covers it.
  rlEnableColorBlend(); rlDrawRenderBatchActive(); rlSetBlendMode(RL_BLEND_ALPHA); rlDisableDepthMask(); if (waterB.vao) { common(waterP, vp, l, cam, time, feet, lvp); drawBuf(waterB, -1); }
  common(fxP, vp, l, cam, time, feet, lvp); V3 right{view.m0, view.m4, view.m8}, up{view.m1, view.m5, view.m9}; set(fxP, "camR", right); set(fxP, "camU", up);
  rlDisableDepthTest(); for (int i : {DISC, LANE}) drawBuf(fxs[i][0], fxs[i][0].n); rlEnableDepthTest(); for (int i : {QUAD, ARC, WALL}) drawBuf(fxs[i][0], fxs[i][0].n); rlSetBlendMode(RL_BLEND_ADDITIVE); rlEnableShader(fxP); for (int i = 0; i < FXSHAPES; i++) drawBuf(fxs[i][1], fxs[i][1].n);
  rlSetBlendMode(RL_BLEND_ALPHA); rlDisableShader(); rlEnableDepthMask(); rlDisableDepthTest(); rlActiveTextureSlot(1); rlDisableTexture(); rlActiveTextureSlot(0); rlEnableBackfaceCulling(); EndTextureMode();
  for (auto &m : moving) m.clear(); for (auto &a : fxList) for (auto &b : a) b.clear();
  auto pass = [&](Shader s, Texture2D from, RenderTexture2D to, Vector2 px) { BeginTextureMode(to); rlDisableColorBlend(); BeginShaderMode(s); SetShaderValue(s, GetShaderLocation(s, "px"), &px, SHADER_UNIFORM_VEC2); DrawTexturePro(from, {0, 0, float(from.width), -float(from.height)}, {0, 0, float(to.texture.width), float(to.texture.height)}, {0, 0}, 0, WHITE); EndShaderMode(); rlEnableColorBlend(); EndTextureMode(); };
  if (bloom) { float x = 4.f / W, y = 4.f / H; pass(bright, sceneT.texture, bloomT[0], {1.f / W, 1.f / H}); for (float k : {1.f, 2.2f}) { pass(blur, bloomT[0].texture, bloomT[1], {x * k, 0}); pass(blur, bloomT[1].texture, bloomT[0], {0, y * k}); } }
  float on = bloom, ex = l.exposure; Vector2 dot1{1.f / W, 1.f / H}; BeginShaderMode(finish); SetShaderValue(finish, GetShaderLocation(finish, "px"), &dot1, SHADER_UNIFORM_VEC2); SetShaderValue(finish, GetShaderLocation(finish, "exposure"), &ex, SHADER_UNIFORM_FLOAT); SetShaderValue(finish, GetShaderLocation(finish, "glowOn"), &on, SHADER_UNIFORM_FLOAT); SetShaderValueTexture(finish, GetShaderLocation(finish, "glowT"), bloomT[0].texture);
  rlDisableColorBlend(); DrawTexturePro(sceneT.texture, {0, 0, float(W), -float(H)}, {0, 0, float(GetScreenWidth()), float(GetScreenHeight())}, {0, 0}, 0, WHITE); EndShaderMode(); rlEnableColorBlend();
}
