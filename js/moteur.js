// © 2026 Hani Slimani. Tous droits réservés.

// Le moteur : des points de lumière en WebGL2, sans bibliothèque.
// Un point a une place dans la scène A et une dans la scène B ; la carte graphique le fait voyager.

import { IMMEUBLE, SEMAINES } from "./calendrier.js";
import { TOUR } from "./reperes.js";

export const LARGEUR = 512;
export const HAUTEUR = 256;
export const N = LARGEUR * HAUTEUR;
export const GROUPES = 2048; // films, communes, pays… chacun peut s'allumer ou s'éteindre

// ce que fait un point une fois posé
export const FIXE = 0, MER = 1, REFLET = 2, ETOILE = 3, FILM = 4, CARTE = 5, FRAUDE = 6, TRAINEE = 7, VILLE = 8, GLOBE = 9, PRE = 10, SOLEIL = 11, CHEMIN = 12, VOIE = 13,
  ANNEAU = 14, SIGNE = 15, FAISCEAU = 16, TRAFIC = 17, FLEUVE = 18, PHARE = 19, RAMEAU = 20, AIGRETTE = 21, GRAINE = 22, FENETRE = 23, ASCENSEUR = 24, CORDE = 25;

const POINTS_VERT = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp usampler2D;
uniform sampler2D uPosA, uPosB, uColA, uColB, uEtatA, uEtatB, uPre;
uniform usampler2D uGrpA, uGrpB;
uniform sampler2D uSillage, uSignes;
uniform vec2 uBalai;   // où est le faisceau de l'analyse, et jusqu'où il est déjà passé
uniform vec4 uLampe;   // la lumière qui suit la souris au-dessus de la ville : x, z, rayon, force
uniform float uSable;  // combien la souris pousse les points
uniform float uPassage, uTemps, uPixels, uNet, uFlou, uSeuil, uEclat, uRemous, uAplat;
uniform vec2 uDecalage;
uniform vec4 uSoleil;
uniform mat4 uVue, uProj;
uniform mat3 uGlobe;
uniform vec3 uCentreGlobe, uOeil;
out vec3 vCouleur;
out float vEclat;
out float vDisque;
flat out float vSigne;
float signe = -1.;     // un des seize caractères, ou rien

float pioche(float a, float b) { return floor(fract(sin(a * 78.233 + b * 12.9898) * 43758.5453) * 16.); }

float houle(vec2 p) {
  float t = uTemps;
  return sin(p.x * .31 + t * .8) * .13 + sin(p.y * .47 - t * .65 + p.x * .13) * .12
       + sin((p.x + p.y) * 1.05 + t * 1.25) * .045 + sin(p.x * 2.3 - p.y * 1.7 + t * 1.8) * .02;
}
float pente(vec2 p) {
  float t = uTemps;
  return cos(p.y * .47 - t * .65 + p.x * .13) * .5 + cos((p.x + p.y) * 1.05 + t * 1.25) * .55
       + cos(p.x * 2.3 - p.y * 1.7 + t * 1.8) * .55;
}
vec4 hasard(uint n) {
  uvec4 v = uvec4(n, n ^ 0x9E3779B9u, n * 1664525u + 1013904223u, n * 22695477u + 1u);
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
  v ^= v >> 16u;
  v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
  return vec4(v) / 4294967295.;
}

// l'arbre bouge à peine en bas, un peu plus en haut
vec3 vent(vec3 p) {
  float v = max(p.y, 0.);
  v *= v;
  return v * vec3(sin(uTemps * .55 + p.y * .22 + p.z * .3) * .0011, sin(uTemps * .8 + p.x * .5) * .0004, cos(uTemps * .47 + p.x * .2) * .0008);
}

// place d'un point dans une scène, avec la vie qui va avec
void poser(sampler2D tPos, sampler2D tCol, usampler2D tGrp, sampler2D tEtat, ivec2 ij, vec4 g,
           out vec3 p, out float taille, out vec3 couleur, out float eclat) {
  vec4 q = texelFetch(tPos, ij, 0);
  vec4 c = texelFetch(tCol, ij, 0);
  int groupe = int(texelFetch(tGrp, ij, 0).r);
  vec4 etat = texelFetch(tEtat, ivec2(groupe, 0), 0) * 4.; // r : éclat, g : mise en avant, b : taille
  int genre = int(c.a * 255. + .5);
  p = q.xyz;
  taille = q.w;
  couleur = c.rgb * c.rgb; // couleurs rangées en racine pour garder les sombres
  eclat = 1.;
  float t = uTemps;
  if (genre == ${FIXE}) {
    p += .018 * vec3(sin(t * .7 + g.x * 6.28), cos(t * .6 + g.y * 6.28), sin(t * .5 + g.z * 6.28));
    float vague = exp(-pow((p.x - mod(t * 5.5, 64.) + 14.) * .55, 2.));
    eclat = .82 + .3 * sin(t * (.8 + g.w * 2.) + g.y * 6.28) + vague * 1.1;
  } else if (genre == ${MER}) {
    p.y += houle(p.xz);
    float s = pente(p.xz);
    eclat = .20 + 3.4 * pow(max(s - .30, 0.), 2.6);
  } else if (genre == ${REFLET}) {
    // l'image du nom, cassée par les vaguelettes
    float creux = -p.y;
    float s = sin(creux * 5.3 - t * 1.7 + sin(p.x * .55 + t * .4) * 1.4) + .7 * sin(creux * 11. + t * 1.3 + sin(p.x * 1.3 - t * .6) * 1.9) + .4 * sin(creux * 23. - t * 2.3 + p.x * 2.1);
    p.x += s * (.012 + .04 * creux);
    p.y -= .05 * s;
    eclat = max(.62 + .40 * s, .04) * exp(-creux * .66) * 1.5;
  } else if (genre == ${ETOILE}) {
    eclat = .72 + .4 * sin(t * (.6 + 2.2 * g.y) + g.z * 6.28);
    // une étoile du fond qui se retrouve devant la caméra ferait une grosse tache : on l'éteint
    if (length(p) > 28.) eclat *= smoothstep(14., 34., distance(p, uOeil));
  } else if (genre == ${FILM}) {
    p += .05 * vec3(sin(t * .33 + float(groupe)), cos(t * .27 + float(groupe) * 1.7), sin(t * .3 + float(groupe) * .6));
    eclat = etat.r;
    taille *= etat.b;
  } else if (genre == ${CARTE}) {
    // un point de la carte ; p.z garde la note du modèle
    float note = p.z;
    float sorti = step(uSeuil, note) * step(.01, note) * step(p.x, uBalai.y); // fausse alerte
    eclat = .92 + .14 * sin(t * (.6 + g.y * 1.7) + g.z * 6.28);
    if (groupe > 0) {
      float n = float(groupe);
      float encre = textureLod(uSignes, vec2((pioche(n, floor(t * (2.1 + mod(n * 7., 5.) * .8) + n * 3.7)) + c.r) / 16., c.g), 2.).a;
      encre = smoothstep(.15, .7, encre);
      couleur = mix(vec3(.012, .030, .080), vec3(1.25, 1.32, 1.4), encre);
      taille *= 1. + .28 * encre;
    }
    float bande = exp(-pow((p.x * .9 + p.y * .5 - mod(t * 2.1, 44.) + 20.) * .40, 2.));
    couleur += vec3(.05, .09, .18) * bande;
    float f = p.x - uBalai.x;
    float vif = exp(-f * f * 30.), traine = exp(f * .75) * step(f, 0.);
    couleur = couleur * (1. + 2.4 * vif + 1.1 * traine) + vec3(.20, .55, 1.) * (.55 * vif + .035 * traine);
    p.z = note * sorti;
    couleur = mix(couleur, vec3(1., .60, .14), sorti);
    eclat = mix(eclat, 2.4, sorti);
    taille *= 1. + sorti * 2.4;
  } else if (genre == ${FRAUDE}) {
    // etat : r = combien elle sort de la carte, g = l'onde autour, b = 0 cachée, 1 trouvée, 2 ratée
    float trouvee = step(.5, etat.b) * step(etat.b, 1.5);
    p.z *= etat.r;
    couleur *= mix(vec3(1., .035, .025), vec3(1., .34, .26), smoothstep(.5, 1., c.r));
    eclat = trouvee * min(etat.r, 1.) * (1. + .16 * sin(t * 2.4 + float(groupe)));
    taille *= .3 + .7 * etat.r;
  } else if (genre == ${TRAINEE}) {
    float trouvee = step(.5, etat.b) * step(etat.b, 1.5);
    eclat = trouvee * .62 * (.35 + .65 * fract(p.z * .45 - t * .5 + g.x * .3));
    p.z *= etat.r;
    couleur = vec3(1., .10, .06);
  } else if (genre == ${ANNEAU}) {
    float trouvee = step(.5, etat.b) * step(etat.b, 1.5), ratee = step(1.5, etat.b);
    float fixe = step(.5, c.r);
    float r = mix(.12 + 1.25 * etat.g, .21, fixe);
    p.xy += r * vec2(cos(p.z), sin(p.z));
    p.z = .05;
    couleur = mix(vec3(1., .10, .06), vec3(.62, .74, 1.), ratee);
    eclat = mix(trouvee * step(.01, etat.g) * pow(max(1. - etat.g, 0.), 1.6) * 1.6, trouvee * .75 + ratee * (.62 + .25 * sin(t * 1.6 + float(groupe))), fixe);
  } else if (genre == ${SIGNE}) {
    // des paquets de chiffres traversent la salle, chacun à sa vitesse
    p.x = mod(p.x + t * float(groupe) * .01 + 60., 120.) - 60.;
    signe = pioche(float(gl_VertexID) * .618, floor(t * (.35 + g.y * 1.6) + g.x * 9.));
    eclat = smoothstep(60., 46., abs(p.x)) * smoothstep(6., 16., distance(p, uOeil));
    // la carte cache ce qui passe derrière elle
    if (p.z < 0.) {
      vec2 trace = abs(mix(uOeil.xy, p.xy, uOeil.z / (uOeil.z - p.z)) - vec2(0., 5.2)) - vec2(8., 5.045);
      eclat *= smoothstep(-.05, .45, max(trace.x, trace.y));
    }
  } else if (genre == ${FAISCEAU}) {
    p.x = uBalai.x;
    eclat = step(abs(uBalai.x), 8.3) * exp(-p.z * .85) * smoothstep(5.9, 4.9, abs(p.y - 5.2)) * (.7 + .3 * g.y);
  } else if (genre == ${VILLE}) {
    float lampe = exp(-dot(p.xz - uLampe.xy, p.xz - uLampe.xy) / (uLampe.z * uLampe.z)) * uLampe.w;
    // quand une commune s'éteint, ses fenêtres s'éteignent une par une
    float allume = smoothstep(g.x * .8, g.x * .8 + .2, etat.r);
    eclat = mix(.05, max(etat.r, 1.), allume) * (.80 + .28 * sin(t * (.5 + g.y) + g.z * 6.28)) * mix(1., .40, smoothstep(24., 90., distance(p, uOeil))) + lampe * .6;
    couleur = mix(couleur, vec3(1., .96, .88), clamp(etat.g - 1. + lampe * .5, 0., .85));
    p.y += lampe * (.04 + .22 * g.w * g.w) + max(etat.g - 1., 0.) * .10 * g.w;
  } else if (genre == ${TRAFIC}) {
    // une voiture va d'un carrefour à l'autre, puis recommence
    float l = max(distance(q.xy, q.zw), .02);
    float u = fract(t * (.13 + .07 * g.y) / l + g.x);
    p = vec3(mix(q.x, q.z, u), .012, mix(q.y, q.w, u));
    taille = .027;
    eclat = smoothstep(0., .05, u) * smoothstep(1., .95, u) * mix(1., .25, smoothstep(18., 60., distance(p, uOeil))) * mix(.35, 1., min(etat.r, 1.));
  } else if (genre == ${FLEUVE}) {
    float s = pente(p.xz * 4.5);
    eclat = .30 + 2.6 * pow(max(s - .2, 0.), 2.);
  } else if (genre == ${PHARE}) {
    float a = t * .42 + p.z + (g.z - .5) * .05;
    eclat = pow(1. - p.x / 9., 2.) * (.75 + .25 * g.y);
    p = vec3(${TOUR.x}, ${TOUR.haut}, ${TOUR.z}) + vec3(cos(a) * p.x, p.y * p.x * .012, sin(a) * p.x);
  } else if (genre == ${GLOBE}) {
    vec3 n = uGlobe * p;
    p = n + uCentreGlobe;
    float face = dot(normalize(n), normalize(uOeil - p));
    eclat = etat.r * smoothstep(-.12, .38, face) * (.8 + .25 * sin(t + g.x * 6.28));
  } else if (genre == ${PRE}) {
    vec2 grille = (p.xz + 20.) * 2.;               // une case = un demi-mètre ; le pré se répète au loin
    vec4 m = texture(uPre, fract(grille / 80.));   // r : mouton, g : loup
    float coeur = smoothstep(.46, .20, length(fract(grille) - .5));
    float mouton = smoothstep(.35, .85, m.r) * coeur, loup = smoothstep(.35, .85, m.g) * smoothstep(.62, .25, length(fract(grille) - .5));
    p.y += mouton * .22 + loup * .75 + sin(p.x * .45 + t * .9 + p.z * .22) * .12;
    couleur = mix(couleur, vec3(1., .93, .78), mouton);
    couleur = mix(couleur, vec3(1., .14, .04), loup);
    float brise = .62 + .55 * sin(p.x * .4 + p.z * .28 - t * .9);
    eclat = mix(brise, 1.5, mouton);
    eclat = mix(eclat, 4.6, loup);
    taille *= 1. + .35 * mouton + 1.2 * loup;
  } else if (genre == ${SOLEIL}) {
    eclat = .9 + .15 * sin(t * .8 + g.x * 6.28);
    p.x += sin(p.y * 6. + t * .9) * .02;
  } else if (genre == ${CHEMIN}) {
    p.y += houle(p.xz);
    float s = pente(p.xz);
    eclat = (.1 + 4.2 * pow(max(s - .15, 0.), 2.)) * min(etat.r, 1.);
  } else if (genre == ${VOIE}) {
    eclat = .8 + .3 * sin(t * (.4 + g.y) + g.z * 6.28);
  } else if (genre == ${RAMEAU}) {
    // un brin de l'arbre ; q.w dit à quelle distance de la racine on est, et la sève monte
    taille = mix(.046, .030, smoothstep(7., 20., q.w));
    float seve = pow(fract(q.w * .050 - t * .095 + float(groupe) * .137 + floor(g.x * 3.) / 3.), 26.);
    float vif = max(etat.g - 1., 0.);
    p += vent(p);
    eclat = (.40 + .14 * sin(t * (.5 + g.y) + g.z * 6.28)) * mix(.16, 1., min(etat.r, 1.)) * (1. + 1.4 * vif) + seve * (2.6 + 3. * vif) * min(etat.r, 1.);
    couleur = mix(couleur, vec3(1., .93, .78), clamp(seve * .7 + vif * .3, 0., 1.));
  } else if (genre == ${AIGRETTE}) {
    p += vent(p);
    float vif = max(etat.g - 1., 0.);
    eclat = etat.r * (.84 + .2 * sin(t * (.6 + g.y * 1.6) + g.z * 6.28)) * (1. + .9 * vif);
    couleur = mix(couleur, vec3(1.), clamp(vif * .35, 0., .6));
    taille *= 1. + .25 * vif;
  } else if (genre == ${GRAINE}) {
    // des graines de lumière partent avec le vent
    float vie = fract(t * (.016 + .012 * g.y) + g.x);
    p += vec3(vie * (8. + 7. * g.z), sin(vie * 7. + g.w * 6.28) * .9 + vie * (g.y * 5. - 2.4), cos(vie * 5. + g.y * 6.) * 1.5);
    eclat = smoothstep(0., .08, vie) * smoothstep(1., .55, vie) * (.7 + .3 * sin(t * 2. + g.w * 9.)) * min(etat.r, 1.);
  } else if (genre == ${CORDE}) {
    // des cordes tendues, qui vibrent quand un mot est dit ; etat.g donne la force de la voix
    float voix = .15 + max(etat.g - 1., 0.);
    float s = p.z * 5., pres = exp(-p.x * p.x / 150.);
    float onde = sin(p.x * 1.1 - t * 4.6 + s * .35) * .5 + sin(p.x * 2.6 + t * 6.8 + s * .7) * .32 + sin(p.x * 5.7 - t * 10. + s * 1.1) * .18;
    p.y += onde * pres * voix * (.62 + .38 * sin(t * 5.3 + p.x * .22 + 2. * sin(t * 1.9)));
    eclat = (.22 + .78 * pres) * (.8 + .25 * sin(t * (.5 + g.y) + g.z * 6.28)) * (1. + .5 * voix);
  } else if (genre == ${FENETRE}) {
    // un jour du calendrier : ses ampoules s'allument l'une après l'autre
    float allume = smoothstep(g.x * .6, g.x * .6 + .4, etat.r);
    eclat = mix(.03, max(etat.r, 1.), allume) * (.88 + .12 * sin(t * (.3 + g.y * .6) + g.z * 6.28)) * (1. + 1.1 * max(etat.g - 1., 0.));
    couleur = mix(couleur, vec3(1., .97, .90), clamp(etat.g - 1., 0., .75));
  } else if (genre == ${ASCENSEUR}) {
    float n = float(groupe);
    p.y += ${(SEMAINES.length * IMMEUBLE.etage).toFixed(2)} * smoothstep(.03, .97, .5 - .5 * cos(t * (.07 + .026 * n) + n * 1.9));
  }
}

void main() {
  ivec2 ij = ivec2(gl_VertexID % ${LARGEUR}, gl_VertexID / ${LARGEUR});
  vec4 g = hasard(uint(gl_VertexID));
  vec3 a, b, ca, cb;
  float ta, tb, ea, eb;
  poser(uPosA, uColA, uGrpA, uEtatA, ij, g, a, ta, ca, ea);
  float signeA = signe;
  float k = 0.;
  vec3 p = a, couleur = ca;
  float taille = ta, eclat = ea;
  if (uPassage > 0.) {
    poser(uPosB, uColB, uGrpB, uEtatB, ij, g, b, tb, cb, eb);
    float retard = .28 * g.x + .22 * clamp(.5 + a.x * .035, 0., 1.);
    k = smoothstep(retard, retard + .5, uPassage);
    signe = k < .5 ? signeA : signe;
    float vol = sin(k * 3.14159);
    p = mix(a, b, k);
    // en route, les points suivent des courants : ils filent en rubans au lieu de s'éparpiller
    float u = uTemps * .35;
    vec3 q = p + (g.yzw - .5) * 1.4;
    vec3 courant = vec3(sin(q.y * .46 + u) + .55 * sin(q.z * .95 - u * .7), sin(q.z * .40 + u * .8) + .55 * sin(q.x * .84 + u), sin(q.x * .38 - u * .9) + .55 * sin(q.y * .90 + u * .6));
    p += vol * uRemous * (courant * .82 + (g.wyz - .5) * .55);
    couleur = mix(ca, cb, k);
    taille = mix(ta, tb, k);
    eclat = mix(ea, eb, k) * (1. + vol * .25);
  }
  vec4 v = uVue * vec4(p, 1.);
  vec4 clip = uProj * v;
  // la souris pousse les points comme une main dans l'eau
  if (clip.w > .1) {
    vec2 ecran = clip.xy / clip.w + uDecalage;
    vec2 pousse = textureLod(uSillage, ecran * .5 + .5, 0.).rg * 2. - 1.004;
    pousse *= step(.012, length(pousse));
    float f = .55 + .9 * g.y;
    clip.xy += pousse * f * .42 * clip.w * uSable;
    eclat *= 1. + 2.2 * length(pousse) * uSable;
  }
  clip.xy += uDecalage * clip.w;
  float d = max(clip.w, .05);
  float s = taille * uPixels / d;
  // flou de profondeur : la lumière s'étale, elle ne disparaît pas
  float flou = min(abs(d - uNet) / d * uFlou * uPixels * .001, 26.);
  float total = sqrt(s * s + flou * flou);
  float mini = 1.35;
  float vu = clamp(total, mini, 90.);
  float rapport = s / max(vu, .001);
  vEclat = uEclat * eclat * min(rapport * rapport, 1.6) * smoothstep(.8, 5., d);
  vCouleur = couleur;
  vDisque = smoothstep(5., 16., vu) * clamp(flou / max(s, .01), 0., 1.);
  vSigne = signe;
  gl_Position = vEclat < .002 ? vec4(2., 2., 2., 1.) : clip;
  gl_PointSize = vu;
}`;

const POINTS_FRAG = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec3 vCouleur;
in float vEclat;
in float vDisque;
flat in float vSigne;
uniform sampler2D uSignes;
out vec4 sortie;
void main() {
  vec2 q = gl_PointCoord * 2. - 1.;
  float r = dot(q, q);
  if (r > 1.) discard;
  float a = mix(exp(-r * 3.4) * 1.55, smoothstep(1., .82, r) * .62, vDisque);
  if (vSigne > -.5) {
    float x = q.x * .6667;
    a = mix(abs(x) < .5 ? texture(uSignes, vec2((vSigne + .5 + x) / 16., gl_PointCoord.y)).a * 1.4 : 0., a * .5, vDisque * vDisque);
  }
  sortie = vec4(vCouleur * vEclat * a, 0.);
}`;

// Les immeubles : des blocs pleins et sombres, qui cachent le ciel et les lumières derrière eux.
const BLOC_VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aPlace;   // x, z, demi-largeur, demi-profondeur
layout(location = 1) in vec2 aHaut;    // bas, haut
uniform mat4 uVue, uProj;
uniform vec2 uDecalage;
uniform vec3 uOeil;
out float vLoin;
out float vHaut;
void main() {
  int face = gl_VertexID / 6, c = gl_VertexID % 6;
  vec2 uv = vec2(c == 1 || c == 2 || c == 4, c == 2 || c == 4 || c == 5) * 2. - 1.;
  vec3 p = face == 0 ? vec3(uv.x, uv.y, 1.) : face == 1 ? vec3(uv.x, uv.y, -1.) : face == 2 ? vec3(1., uv.y, uv.x) : face == 3 ? vec3(-1., uv.y, uv.x) : vec3(uv.x, 1., uv.y);
  p = vec3(aPlace.x + p.x * aPlace.z, mix(aHaut.x, aHaut.y, p.y * .5 + .5), aPlace.y + p.z * aPlace.w);
  vLoin = distance(p, uOeil);
  vHaut = p.y;
  gl_Position = uProj * uVue * vec4(p, 1.);
  gl_Position.xy += uDecalage * gl_Position.w;
}`;
const BLOC_FRAG = `#version 300 es
precision highp float;
in float vLoin;
in float vHaut;
uniform vec3 uBrume;
uniform float uForce;
out vec4 sortie;
void main() {
  // plus un immeuble est loin, plus l'air de la ville l'éclaircit, surtout au ras du sol
  float air = (1. - exp(-max(vLoin - 40., 0.) * .010)) * (.35 + .65 * exp(-vHaut * .10));
  sortie = vec4(uBrume * air * uForce, uForce);
}`;

// Les fils : arcs entre pays, liens entre films, constellation. Des points posés sur une courbe.
const FILS_VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aDebut;   // xyz + phase
layout(location = 1) in vec4 aMilieu;  // xyz + vitesse
layout(location = 2) in vec4 aFin;     // xyz + épaisseur
layout(location = 3) in vec4 aCouleur; // rgb + éclat
uniform mat4 uVue, uProj;
uniform mat3 uGlobe;
uniform vec3 uCentreGlobe, uOeil;
uniform vec2 uDecalage;
uniform float uTemps, uPixels, uNombre, uSurGlobe, uForce;
out vec3 vCouleur; out float vEclat; out float vDisque; flat out float vSigne;
void main() {
  vSigne = -1.;
  float u = float(gl_VertexID) / (uNombre - 1.);
  vec3 p = mix(mix(aDebut.xyz, aMilieu.xyz, u), mix(aMilieu.xyz, aFin.xyz, u), u);
  float face = 1.;
  if (uSurGlobe > .5) {
    vec3 n = uGlobe * p;
    p = n + uCentreGlobe;
    face = smoothstep(-.25, .2, dot(normalize(n), normalize(uOeil - p)));
  }
  vec4 clip = uProj * uVue * vec4(p, 1.);
  clip.xy += uDecalage * clip.w;
  float onde = fract(u - uTemps * aMilieu.w + aDebut.w);
  float pouls = aDebut.w > 8. ? .2 : pow(onde, 9.); // phase 9 : un trait calme, sans lumière qui court
  float s = aFin.w * uPixels / max(clip.w, .05) * (1. + pouls * 1.6);
  float vu = max(s, 1.3);
  vCouleur = aCouleur.rgb;
  vEclat = aCouleur.a * uForce * face * (.34 + 3.2 * pouls) * min(s * s / (vu * vu), 1.);
  vDisque = 0.;
  gl_Position = clip;
  gl_PointSize = vu;
}`;

// Un titre : des lettres posées debout dans la scène. Dessinées deux fois : une pour leur lueur,
// une par-dessus l'image finie, à la définition de l'écran, pour rester nettes même si l'appareil peine.
const TITRE_VERT = `#version 300 es
precision highp float;
uniform mat4 uVue, uProj;
uniform vec2 uDecalage;
uniform vec4 uBoite;   // gauche, bas, largeur, hauteur
out vec2 uv;
void main() {
  uv = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vec4 clip = uProj * uVue * vec4(uBoite.xy + uv * uBoite.zw, 0., 1.);
  clip.xy += uDecalage * clip.w;
  gl_Position = clip;
}`;
const TITRE_FRAG = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D uImage;
uniform float uLever, uForce, uNet;
out vec4 sortie;
void main() {
  float a = texture(uImage, vec2(uv.x, 1. - uv.y)).a;
  // une lueur passe de gauche à droite et laisse les lettres allumées derrière elle
  float front = uLever * 1.5 - .2;
  float vu = 1. - smoothstep(front - .22, front, uv.x);
  float passe = exp(-pow((uv.x - front + .13) / .085, 2.)) * (1. - smoothstep(.86, 1., uLever));
  if (uNet > .5) {
    vec3 teinte = mix(vec3(1., .945, .885), vec3(.955, .972, 1.), smoothstep(.1, .7, uv.y));
    a *= uForce * vu;
    sortie = vec4(teinte * a, a);
  } else {
    sortie = vec4(vec3(1., .93, .84) * a * uForce * vu * (.42 + passe * 3.2), 1.);
  }
}`;

const PLEIN = `#version 300 es
precision highp float;
out vec2 uv;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
  uv = p * .5 + .5;
  gl_Position = vec4(p, 0., 1.);
}`;

const FOND = `#version 300 es
precision highp float;
in vec2 uv;
uniform mat3 uRepere;
uniform vec2 uChamp, uDecalage;
uniform vec3 uZenith, uHorizon, uLueur, uAbysse, uNuee;
uniform vec4 uAstre;   // direction de la lueur (x, y), largeur, force
uniform float uTemps, uLigne, uMer;
out vec4 sortie;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float bruit(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
float nuages(vec2 p) {
  float s = 0., a = .5;
  for (int i = 0; i < 5; i++) { s += a * bruit(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= .5; }
  return s;
}
void main() {
  vec2 q = (uv * 2. - 1. - uDecalage) * uChamp;
  vec3 d = normalize(uRepere * vec3(q, -1.));
  float e = d.y;
  float az = atan(d.x, -d.z);
  vec3 ciel = mix(uHorizon, uZenith, pow(clamp(mix(abs(e), e, uMer) / .75, 0., 1.), .42));
  vec3 mer = mix(ciel, mix(uHorizon * .34, uAbysse, pow(clamp(-e / .3, 0., 1.), .5)), uMer);
  vec3 c = mix(mer, ciel, smoothstep(-.004, .004, e + uLigne));
  float proche = exp(-pow((az - uAstre.x) / uAstre.z, 2.));
  float bande = exp(-abs(e - uAstre.y) * 7.) * .55 + exp(-abs(e - uAstre.y) * 26.) * .8;
  c += uLueur * uAstre.w * proche * bande * mix(1. - .68 * uMer, 1., step(0., e + uLigne));
  float n = nuages(vec2(az * 2.2, e * 3.4) + vec2(uTemps * .006, 0.));
  float m = nuages(vec2(az * 4.6 + 7., e * 7.) - vec2(uTemps * .01, 0.));
  c += uNuee * smoothstep(.36, .82, n * .7 + m * .3) * mix(1., smoothstep(-.02, .12, e + uLigne * 8.), uMer);
  sortie = vec4(max(c, 0.), 1.);
}`;

const REDUIRE = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D uImage;
uniform vec2 uPas;
out vec4 sortie;
void main() {
  vec3 c = texture(uImage, uv).rgb * 4.;
  c += texture(uImage, uv + uPas * vec2(-1, -1)).rgb + texture(uImage, uv + uPas * vec2(1, -1)).rgb;
  c += texture(uImage, uv + uPas * vec2(-1, 1)).rgb + texture(uImage, uv + uPas * vec2(1, 1)).rgb;
  sortie = vec4(min(c / 8., vec3(60.)), 1.);
}`;

const AGRANDIR = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D uImage;
uniform vec2 uPas;
uniform float uPart;
out vec4 sortie;
void main() {
  vec3 c = texture(uImage, uv + uPas * vec2(-1, 0)).rgb + texture(uImage, uv + uPas * vec2(1, 0)).rgb
         + texture(uImage, uv + uPas * vec2(0, -1)).rgb + texture(uImage, uv + uPas * vec2(0, 1)).rgb;
  c = c * 2. + texture(uImage, uv + uPas * vec2(-1, -1)).rgb + texture(uImage, uv + uPas * vec2(1, -1)).rgb
         + texture(uImage, uv + uPas * vec2(-1, 1)).rgb + texture(uImage, uv + uPas * vec2(1, 1)).rgb;
  c += texture(uImage, uv).rgb * 4.;
  sortie = vec4(c / 16. * uPart, 1.);
}`;

const FINIR = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D uFondImage, uPoints, uHalo;
uniform float uTemps, uHaloForce, uVoile;
uniform vec2 uTaille;
out vec4 sortie;
float h21(vec2 p) { p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
vec3 film(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main() {
  vec2 c = uv - .5;
  float bord = dot(c, c);
  vec2 ecart = c * bord * .006;
  vec3 pts = vec3(texture(uPoints, uv + ecart).r, texture(uPoints, uv).g, texture(uPoints, uv - ecart).b);
  vec3 x = texture(uFondImage, uv).rgb * (1. - clamp(texture(uPoints, uv).a, 0., 1.)) + pts + texture(uHalo, uv).rgb * uHaloForce;
  x *= 1. - bord * .62;
  x *= uVoile;
  x = pow(film(x * .92), vec3(1. / 2.2));
  x += (h21(uv * uTaille + fract(uTemps) * 61.) - .5) * .022;
  sortie = vec4(x, 1.);
}`;

export function creerMoteur(toile) {
  const gl = toile.getContext("webgl2", { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const rendu = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");
  const FORMAT = rendu ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE];

  function programme(vert, frag) {
    const pr = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, code);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(pr, s);
    }
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    const u = {};
    for (let i = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
      const { name } = gl.getActiveUniform(pr, i);
      u[name] = gl.getUniformLocation(pr, name);
    }
    return { pr, u };
  }
  const prog = {
    points: programme(POINTS_VERT, POINTS_FRAG),
    fils: programme(FILS_VERT, POINTS_FRAG),
    bloc: programme(BLOC_VERT, BLOC_FRAG),
    titre: programme(TITRE_VERT, TITRE_FRAG),
    fond: programme(PLEIN, FOND),
    reduire: programme(PLEIN, REDUIRE),
    agrandir: programme(PLEIN, AGRANDIR),
    finir: programme(PLEIN, FINIR),
  };
  const vide = gl.createVertexArray();

  function texture(l, h, [interne, format, type], donnees = null, filtre = gl.NEAREST) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, interne, l, h, 0, format, type, donnees);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, filtre);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    return t;
  }
  const F32 = [gl.RGBA32F, gl.RGBA, gl.FLOAT];
  const U8 = [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE];
  const U16 = [gl.R16UI, gl.RED_INTEGER, gl.UNSIGNED_SHORT];

  const etatNeutre = new Uint8Array(GROUPES * 4).fill(64); // 64 / 255 × 4 ≈ 1

  /** Une scène devient trois textures : places, couleurs, groupes. */
  function envoyer({ pos, col, grp, blocs }) {
    const etat = new Uint8Array(etatNeutre);
    const s = {
      pos: texture(LARGEUR, HAUTEUR, F32, pos),
      col: texture(LARGEUR, HAUTEUR, U8, col),
      grp: texture(LARGEUR, HAUTEUR, U16, grp),
      etat: texture(GROUPES, 1, U8, etat),
      valeurs: etat,
      change: false,
      blocs: null,
    };
    if (blocs) {
      const vao = gl.createVertexArray(), t = gl.createBuffer();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, t);
      gl.bufferData(gl.ARRAY_BUFFER, blocs, gl.STATIC_DRAW);
      [[4, 0], [2, 16]].forEach(([taille, debut], i) => {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, taille, gl.FLOAT, false, 24, debut);
        gl.vertexAttribDivisor(i, 1);
      });
      gl.bindVertexArray(null);
      s.blocs = { vao, t, n: blocs.length / 6 };
    }
    return s;
  }
  function oublier(s) {
    for (const k of ["pos", "col", "grp", "etat"]) gl.deleteTexture(s[k]);
    if (s.blocs) { gl.deleteVertexArray(s.blocs.vao); gl.deleteBuffer(s.blocs.t); }
  }

  /** Une toile 2D devient une image nette à toutes les tailles. */
  function imprimer(image) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    return t;
  }

  // le sillage de la souris
  const SL = 96, SH = 54;
  const sillage = new Uint8Array(SL * SH * 2).fill(128);
  const texSillage = texture(SL, SH, [gl.RG8, gl.RG, gl.UNSIGNED_BYTE], sillage, gl.LINEAR);
  const PRE_L = 80, PRE_H = 80;
  const texPre = texture(PRE_L, PRE_H, U8, new Uint8Array(PRE_L * PRE_H * 4), gl.LINEAR);

  // les seize caractères des chiffres qui défilent
  let texSignes = texture(1, 1, U8, new Uint8Array(4));

  // les fils
  const FILS_MAX = 64, PAR_FIL = 260;
  const tampon = gl.createBuffer();
  const vaoFils = gl.createVertexArray();
  gl.bindVertexArray(vaoFils);
  gl.bindBuffer(gl.ARRAY_BUFFER, tampon);
  gl.bufferData(gl.ARRAY_BUFFER, FILS_MAX * 64, gl.DYNAMIC_DRAW);
  for (let i = 0; i < 4; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 64, i * 16);
    gl.vertexAttribDivisor(i, 1);
  }
  gl.bindVertexArray(null);
  let nbFils = 0;

  // les images intermédiaires
  let taille = [0, 0];
  let images = null;
  function cible(l, h) {
    const t = texture(l, h, FORMAT, null, gl.LINEAR);
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f, l, h };
  }
  let finesse = 0;
  function mesurer(L, H, f = 1) {
    if (L === taille[0] && H === taille[1] && f === finesse) return;
    if (images) {
      for (const c of [images.points, images.fond, ...images.halo]) { gl.deleteTexture(c.t); gl.deleteFramebuffer(c.f); }
      gl.deleteRenderbuffer(images.profondeur);
    }
    taille = [L, H];
    finesse = f;
    toile.width = L;
    toile.height = H;
    const l = Math.max(Math.round(L * f), 2), h = Math.max(Math.round(H * f), 2);
    const halo = [];
    let a = l, b = h;
    for (let i = 0; i < 6; i++) {
      a = Math.max(a >> 1, 2);
      b = Math.max(b >> 1, 2);
      halo.push(cible(a, b));
    }
    const points = cible(l, h);
    const profondeur = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, profondeur);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, l, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, profondeur);
    images = { points, profondeur, fond: cible(Math.max(l >> 2, 2), Math.max(h >> 2, 2)), halo };
  }

  const lier = (p, noms) => Object.entries(noms).forEach(([nom, t], i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.uniform1i(p.u[nom], i);
  });
  const vers = (c) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, c ? c.f : null);
    gl.viewport(0, 0, c ? c.l : taille[0], c ? c.h : taille[1]);
  };
  const plein = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

  function dessinerTitres(v, net) {
    const liste = (v.titres ?? []).filter((t) => t.force > 0.004);
    if (!liste.length) return;
    const p = prog.titre;
    gl.useProgram(p.pr);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, net ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);
    gl.uniformMatrix4fv(p.u.uVue, false, v.vue);
    gl.uniformMatrix4fv(p.u.uProj, false, v.proj);
    gl.uniform2fv(p.u.uDecalage, v.decalage);
    gl.uniform1f(p.u.uNet, net ? 1 : 0);
    for (const t of liste) {
      lier(p, { uImage: t.image });
      gl.uniform4fv(p.u.uBoite, t.boite);
      gl.uniform1f(p.u.uLever, t.lever);
      gl.uniform1f(p.u.uForce, t.force);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.disable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
  }

  /** Dessine une image. v rassemble la caméra, les couleurs du ciel et les réglages. */
  function dessiner(v) {
    gl.bindVertexArray(vide);
    gl.disable(gl.BLEND);

    // le ciel et l'horizon, en petit car tout y est doux
    let p = prog.fond;
    gl.useProgram(p.pr);
    vers(images.fond);
    gl.uniformMatrix3fv(p.u.uRepere, false, v.repere);
    gl.uniform2fv(p.u.uChamp, v.champ);
    gl.uniform2fv(p.u.uDecalage, v.decalage);
    for (const k of ["zenith", "horizon", "lueur", "abysse", "nuee"]) gl.uniform3fv(p.u[`u${k[0].toUpperCase()}${k.slice(1)}`], v.ciel[k]);
    gl.uniform4fv(p.u.uAstre, v.ciel.astre);
    gl.uniform1f(p.u.uLigne, v.ciel.ligne);
    gl.uniform1f(p.u.uMer, v.ciel.mer);
    gl.uniform1f(p.u.uTemps, v.temps);
    plein();

    // les points s'ajoutent les uns aux autres, comme de vraies lumières
    vers(images.points);
    const { a, b } = v;
    gl.clearColor(0, 0, 0, 0);
    const murs = (a === b ? [[a, 1]] : [[a, 1 - v.passage * 2.5], [b, v.passage * 2.5 - 1.5]]).filter(([s, force]) => s.blocs && force > 0);
    if (murs.length) {
      gl.enable(gl.DEPTH_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      p = prog.bloc;
      gl.useProgram(p.pr);
      gl.uniformMatrix4fv(p.u.uVue, false, v.vue);
      gl.uniformMatrix4fv(p.u.uProj, false, v.proj);
      gl.uniform2fv(p.u.uDecalage, v.decalage);
      gl.uniform3fv(p.u.uOeil, v.oeil);
      gl.uniform3fv(p.u.uBrume, v.ciel.horizon.map((x, i) => x * 0.8 + v.ciel.lueur[i] * v.ciel.astre[3] * 0.42));
      for (const [s, force] of murs) {
        gl.uniform1f(p.u.uForce, Math.min(force, 1));
        gl.bindVertexArray(s.blocs.vao);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, s.blocs.n);
      }
      gl.bindVertexArray(vide);
      gl.depthMask(false);
    } else gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    p = prog.points;
    gl.useProgram(p.pr);
    for (const s of [a, b]) {
      if (!s.change) continue;
      s.change = false;
      gl.bindTexture(gl.TEXTURE_2D, s.etat);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GROUPES, 1, gl.RGBA, gl.UNSIGNED_BYTE, s.valeurs);
    }
    lier(p, { uPosA: a.pos, uColA: a.col, uGrpA: a.grp, uEtatA: a.etat, uPosB: b.pos, uColB: b.col, uGrpB: b.grp, uEtatB: b.etat, uSillage: texSillage, uPre: texPre, uSignes: texSignes });
    for (const k of ["passage", "temps", "pixels", "net", "flou", "seuil", "eclat", "remous"]) gl.uniform1f(p.u[`u${k[0].toUpperCase()}${k.slice(1)}`], v[k]);
    gl.uniform2fv(p.u.uDecalage, v.decalage);
    gl.uniform2fv(p.u.uBalai, v.balai);
    gl.uniform4fv(p.u.uLampe, v.lampe);
    gl.uniform1f(p.u.uSable, v.sable);
    gl.uniformMatrix4fv(p.u.uVue, false, v.vue);
    gl.uniformMatrix4fv(p.u.uProj, false, v.proj);
    gl.uniformMatrix3fv(p.u.uGlobe, false, v.globe);
    gl.uniform3fv(p.u.uCentreGlobe, v.centreGlobe);
    gl.uniform3fv(p.u.uOeil, v.oeil);
    gl.drawArrays(gl.POINTS, 0, v.nombre);

    if (nbFils && v.fils > 0.01) {
      p = prog.fils;
      gl.useProgram(p.pr);
      lier(p, { uSignes: texSignes });
      gl.bindVertexArray(vaoFils);
      gl.uniformMatrix4fv(p.u.uVue, false, v.vue);
      gl.uniformMatrix4fv(p.u.uProj, false, v.proj);
      gl.uniformMatrix3fv(p.u.uGlobe, false, v.globe);
      gl.uniform3fv(p.u.uCentreGlobe, v.centreGlobe);
      gl.uniform3fv(p.u.uOeil, v.oeil);
      gl.uniform2fv(p.u.uDecalage, v.decalage);
      gl.uniform1f(p.u.uTemps, v.temps);
      gl.uniform1f(p.u.uPixels, v.pixels);
      gl.uniform1f(p.u.uNombre, PAR_FIL);
      gl.uniform1f(p.u.uSurGlobe, v.filsGlobe ? 1 : 0);
      gl.uniform1f(p.u.uForce, v.fils);
      gl.drawArraysInstanced(gl.POINTS, 0, PAR_FIL, nbFils);
      gl.bindVertexArray(vide);
    }
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(true);

    // le halo : on réduit l'image six fois, puis on la remonte en l'étalant
    let source = images.points;
    if (v.halo > 0) {
      p = prog.reduire;
      gl.useProgram(p.pr);
      for (const c of images.halo) {
        vers(c);
        gl.useProgram(p.pr);
        lier(p, { uImage: source.t });
        gl.uniform2f(p.u.uPas, 1 / source.l, 1 / source.h);
        plein();
        if (c === images.halo[0]) dessinerTitres(v, false);
        source = c;
      }
      p = prog.agrandir;
      gl.useProgram(p.pr);
      gl.enable(gl.BLEND);
      for (let i = images.halo.length - 1; i > 0; i--) {
        const petit = images.halo[i];
        vers(images.halo[i - 1]);
        lier(p, { uImage: petit.t });
        gl.uniform2f(p.u.uPas, 1 / petit.l, 1 / petit.h);
        gl.uniform1f(p.u.uPart, 1.05);
        plein();
      }
      gl.disable(gl.BLEND);
    }

    p = prog.finir;
    gl.useProgram(p.pr);
    vers(null);
    lier(p, { uFondImage: images.fond.t, uPoints: images.points.t, uHalo: images.halo[0].t });
    gl.uniform1f(p.u.uTemps, v.temps);
    gl.uniform1f(p.u.uHaloForce, v.halo);
    gl.uniform1f(p.u.uVoile, v.voile);
    gl.uniform2f(p.u.uTaille, ...taille);
    plein();
    dessinerTitres(v, true);
  }

  return {
    gl, envoyer, oublier, mesurer, dessiner, imprimer, effacer: (t) => gl.deleteTexture(t),
    signes(image) { gl.deleteTexture(texSignes); texSignes = imprimer(image); },
    sillage: { l: SL, h: SH, valeurs: sillage, envoyer() { gl.bindTexture(gl.TEXTURE_2D, texSillage); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SL, SH, gl.RG, gl.UNSIGNED_BYTE, sillage); } },
    pre: { l: PRE_L, h: PRE_H, envoyer(d) { gl.bindTexture(gl.TEXTURE_2D, texPre); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, PRE_L, PRE_H, gl.RGBA, gl.UNSIGNED_BYTE, d); } },
    /** fils : [{ debut, milieu, fin, couleur, eclat, phase, vitesse, epaisseur }] */
    tendre(fils) {
      nbFils = Math.min(fils.length, FILS_MAX);
      const d = new Float32Array(nbFils * 16);
      fils.slice(0, nbFils).forEach((f, i) => d.set([...f.debut, f.phase ?? 0, ...f.milieu, f.vitesse ?? 0.2, ...f.fin, f.epaisseur ?? 0.02, ...f.couleur, f.eclat ?? 1], i * 16));
      gl.bindBuffer(gl.ARRAY_BUFFER, tampon);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, d);
    },
    get taille() { return taille; },
  };
}
