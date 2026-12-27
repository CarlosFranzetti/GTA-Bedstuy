/**
 * Window life in the shader (FACADES). Every window quad of a lot carries a per-window seed in the `aStyle` vertex attribute
 * (baked by `LotBatch.flush`, facade.ts), so one shared glass material (one draw call per variant, as before) shows a different
 * room behind every pane: open and dark, slatted blind at a random height, curtains drawn in one of eight fabrics, sheers, a
 * pulled shade, foil or board over the glass. At night the same seed decides whether the room is lit, in which tone (amber lamp,
 * warm white, pale tube, blue television light, rarely green or pink), and how the light falls (blinds and curtains glow as
 * fabric, open glass shows a lamp pool). The canvas paints the frame, sash lines, the reveal bevel and the sky reflection;
 * its emissive map carries the glass mask in R. Tiled quads (`ru` > 1, ground-floor strips) get a new seed per tile.
 * No lettering. The television glow is a static blue-white (no clock reaches the shader).
 */
import * as THREE from 'three';

const WIN_VERT = `attribute vec4 aStyle;
varying vec3 vWinSeed;
varying float vWinTrade;`;

const WIN_FRAG_DECL = `varying vec3 vWinSeed;
varying float vWinTrade;
float gWinGlow = 0.0;
vec3 gWinTone = vec3( 1.0 );
float wnHash( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
float wnNoise( vec2 p ) {
  vec2 i = floor( p ); vec2 f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( wnHash( i ), wnHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( wnHash( i + vec2( 0.0, 1.0 ) ), wnHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
}
vec3 wnPal( float h ) {
  h = fract( h ) * 8.0;
  vec3 c = h < 1.0 ? vec3( 0.54, 0.29, 0.29 ) : h < 2.0 ? vec3( 0.29, 0.42, 0.54 ) : h < 3.0 ? vec3( 0.55, 0.48, 0.29 ) : h < 4.0 ? vec3( 0.36, 0.29, 0.42 )
    : h < 5.0 ? vec3( 0.29, 0.48, 0.37 ) : h < 6.0 ? vec3( 0.69, 0.6, 0.47 ) : h < 7.0 ? vec3( 0.85, 0.82, 0.76 ) : vec3( 0.22, 0.24, 0.27 );
  return pow( c, vec3( 2.2 ) );
}
// DEKALB4: the cloth of a quiet window: white, cream, grey, rarely a slate blue
vec3 wnCalm( float h ) {
  h = fract( h );
  vec3 c = h < 0.42 ? vec3( 0.86, 0.85, 0.8 ) : h < 0.7 ? vec3( 0.74, 0.67, 0.54 ) : h < 0.93 ? vec3( 0.56, 0.57, 0.58 ) : vec3( 0.36, 0.42, 0.5 );
  return pow( c, vec3( 2.2 ) );
}
vec3 wnLampCol( float h ) {
  // amber, warm white, pale tube, television blue, green, pink
  return h < 0.34 ? vec3( 1.0, 0.7, 0.36 ) : h < 0.62 ? vec3( 1.0, 0.86, 0.62 ) : h < 0.78 ? vec3( 0.9, 0.95, 1.0 ) : h < 0.9 ? vec3( 0.42, 0.58, 1.0 ) : h < 0.95 ? vec3( 0.7, 1.0, 0.78 ) : vec3( 1.0, 0.58, 0.78 );
}`;

/** Runs after `map_fragment`: reads the painted frame / glass, replaces the glass pixels with the room behind them. */
const WIN_MAIN = `
if ( vWinSeed.z > 0.002 ) {
  vec2 wnT = floor( vMapUv );
  vec3 wnS = floor( vWinSeed * 255.0 + 0.5 ); // snap the interpolated byte: hashing a varying with ulp noise would speckle every pixel
  float wnA = wnHash( wnS.xy * 0.0713 + wnT * vec2( 1.7, 3.1 ) + 0.13 );
  float wnB = wnHash( wnS.yx * 0.0571 + wnT * vec2( 2.9, 1.3 ) + 0.57 );
  float wnC = wnHash( wnS.xy * 0.0437 + wnT * vec2( 4.1, 2.3 ) + 0.91 );
  float wnD = wnHash( wnS.yx * 0.0319 + wnT * vec2( 3.3, 5.1 ) + 0.29 );
  float wnE = wnHash( wnS.xy * 0.0233 + wnT * vec2( 5.3, 2.7 ) + 0.71 );
  float wnMask = texture2D( emissiveMap, vEmissiveMapUv ).r;
  // DEKALB4: aStyle.w 254 = a quiet new-house window, 253 = upper glass with the sky in it
  float wnKind = floor( vWinTrade * 255.0 + 0.5 );
  bool wnQuiet = wnKind > 252.5;
  bool wnOffice = wnQuiet && wnKind < 253.5;
  if ( wnOffice ) wnA *= 0.5;
  else if ( wnQuiet && wnA >= 0.93 ) wnA = 0.3;
  if ( wnQuiet && wnE > 0.9 ) wnE = 0.5;
  vec2 wf = fract( vMapUv );
  vec2 gp = clamp( vec2( ( wf.x - 0.09 ) / 0.82, ( wf.y - 0.17 ) / 0.74 ), 0.0, 1.0 );
  vec3 wnRefl = diffuseColor.rgb;
  float wnRoomN = wnNoise( gp * vec2( 5.0, 4.0 ) + wnB * 20.0 );
  vec3 wnRoom = pow( vec3( 0.12, 0.115, 0.11 ) * ( 0.5 + 0.9 * wnB ), vec3( 2.2 ) ) * ( 0.6 + 0.9 * wnRoomN );
  wnRoom += vec3( 0.03, 0.027, 0.022 ) * smoothstep( 0.8, 0.9, gp.y ) * wnC;
  vec3 wnIn = wnRoom;
  float wnLitP = 0.35;
  float wnFabric = 0.0;
  float wnLamp = 0.0;
  float wnReflK = 0.5;
  if ( wnA < 0.26 ) {
    wnLamp = 1.0; wnLitP = 0.34; wnReflK = 0.5;
  } else if ( wnA < 0.5 ) {
    float wnDrop = 0.2 + 0.75 * wnB;
    float wnIs = step( 1.0 - wnDrop, gp.y );
    float wnSl = 0.86 + 0.14 * step( 0.5, fract( gp.y * 30.0 ) );
    vec3 wnBc = wnC < 0.45 ? vec3( 0.82, 0.8, 0.74 ) : wnC < 0.7 ? vec3( 0.72, 0.64, 0.5 ) : wnC < 0.85 ? vec3( 0.5, 0.52, 0.55 ) : vec3( 0.3, 0.22, 0.17 );
    if ( wnQuiet ) wnBc = wnC < 0.5 ? vec3( 0.82, 0.81, 0.77 ) : wnC < 0.8 ? vec3( 0.74, 0.68, 0.56 ) : vec3( 0.52, 0.53, 0.55 );
    vec3 wnBlind = pow( wnBc, vec3( 2.2 ) ) * wnSl * ( 0.85 + 0.2 * wnNoise( gp * vec2( 3.0, 40.0 ) ) );
    float wnBar = smoothstep( 0.035, 0.0, abs( gp.y - ( 1.0 - wnDrop ) ) ) * wnIs;
    wnIn = mix( wnRoom, wnBlind * ( 1.0 - 0.45 * wnBar ), wnIs );
    wnFabric = wnIs; wnLamp = 1.0 - wnIs; wnLitP = 0.55; wnReflK = mix( 0.4, 0.1, wnIs );
  } else if ( wnA < 0.72 ) {
    float wnW = 0.28 + 0.2 * wnB;
    float wnCx = min( gp.x, 1.0 - gp.x );
    float wnIs = 1.0 - smoothstep( wnW - 0.03, wnW, wnCx );
    float wnFold = 0.78 + 0.22 * sin( gp.x * 44.0 + wnC * 6.0 ) * sin( gp.y * 3.0 + 1.0 );
    vec3 wnCol = ( wnQuiet ? wnCalm( wnC ) : wnPal( wnC ) ) * wnFold * ( 0.85 + 0.25 * wnNoise( gp * vec2( 20.0, 3.0 ) ) );
    wnIn = mix( wnRoom, wnCol, wnIs );
    wnIn = mix( wnIn, vec3( 0.02 ), smoothstep( 0.965, 0.985, gp.y ) );
    wnFabric = wnIs; wnLamp = 1.0 - wnIs; wnLitP = 0.6; wnReflK = mix( 0.4, 0.1, wnIs );
  } else if ( wnA < 0.85 ) {
    float wnFold = 0.85 + 0.15 * sin( gp.x * 30.0 + wnB * 6.0 );
    vec3 wnSheer = pow( vec3( 0.86, 0.85, 0.8 ), vec3( 2.2 ) ) * wnFold;
    wnIn = mix( wnRoom, wnSheer, 0.5 + 0.2 * wnB );
    wnFabric = 0.7; wnLitP = 0.62; wnReflK = 0.2;
  } else if ( wnA < 0.93 ) {
    float wnDrop = 0.45 + 0.55 * wnB;
    float wnIs = step( 1.0 - wnDrop + 0.04 * sin( gp.x * 6.0 ), gp.y );
    vec3 wnSh = pow( vec3( 0.84, 0.78, 0.6 ), vec3( 2.2 ) ) * ( 0.92 + 0.12 * wnNoise( gp * 6.0 ) );
    wnIn = mix( wnRoom, wnSh, wnIs );
    wnFabric = wnIs; wnLamp = 1.0 - wnIs; wnLitP = 0.45; wnReflK = mix( 0.4, 0.12, wnIs );
  } else {
    vec3 wnFoil = wnC < 0.5 ? vec3( 0.55, 0.56, 0.58 ) * ( 0.8 + 0.4 * wnNoise( gp * vec2( 14.0, 9.0 ) ) ) : vec3( 0.36, 0.26, 0.17 ) * ( 0.85 + 0.3 * wnNoise( gp * vec2( 4.0, 30.0 ) ) );
    wnIn = pow( wnFoil, vec3( 2.2 ) );
    wnLitP = 0.0; wnReflK = wnC < 0.5 ? 0.6 : 0.05;
  }
  float wnDepth = max( smoothstep( 0.86, 1.0, gp.y ) * 0.55, max( smoothstep( 0.12, 0.0, gp.x ) * 0.4, smoothstep( 0.9, 1.0, gp.x ) * 0.15 ) );
  wnIn *= 1.0 - wnDepth;
  vec3 wnGlass = mix( wnIn, wnRefl, wnReflK * 0.4 + 0.05 );
  // STREETREAL: the glass sits back from the frame: the head throws a shadow across the top of the pane and one jamb a narrower one
  wnGlass *= ( 1.0 - 0.6 * smoothstep( 0.8, 0.97, gp.y ) ) * ( 1.0 - 0.4 * smoothstep( 0.11, 0.02, gp.x ) );
  if ( wnOffice ) wnGlass = mix( wnGlass, mix( vec3( 0.045, 0.075, 0.12 ), vec3( 0.2, 0.29, 0.43 ), gp.y ), 0.45 + 0.2 * step( 0.6, fract( ( gp.x + gp.y ) * 0.8 + wnB ) ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, wnGlass, wnMask );
  float wnLit = step( wnD, wnLitP );
  vec3 wnTone = wnLampCol( wnE );
  float wnTv = step( 0.78, wnE ) * step( wnE, 0.9 );
  float wnPool = wnLamp * ( 0.45 + 0.55 * ( 1.0 - smoothstep( 0.0, 0.9, length( ( gp - vec2( 0.3 + 0.4 * wnC, 0.82 ) ) * vec2( 1.0, 1.4 ) ) ) ) );
  vec3 wnFab = mix( wnTone, wnTone * pow( ( wnQuiet ? wnCalm( wnC ) : wnPal( wnC ) ) * 2.2, vec3( 0.7 ) ), 0.6 ) * 0.95;
  vec3 wnG = wnTone * wnPool * 0.8 + wnFab * wnFabric;
  wnG *= 1.0 - wnDepth * 0.5;
  wnG *= mix( 1.0, 0.55 + 0.45 * wnNoise( gp * 5.0 + wnA * 9.0 ), wnTv );
  gWinGlow = wnMask * wnLit;
  gWinTone = wnG;
}`;

/** `totalEmissiveRadiance` for a window: white emissive colour x per-window light x glass mask. */
const WIN_EMISSIVE = `
#ifdef USE_EMISSIVEMAP
  totalEmissiveRadiance *= gWinTone * gWinGlow;
#endif`;

/** Patch a window glass material (map + emissiveMap) with the per-window room shader. Chains with other patches. */
export function patchWindow(m: THREE.MeshStandardMaterial): void {
  if ((import.meta as { env?: Record<string, string> }).env?.VITE_TEXVAR === '0') return;
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    prev?.call(m, shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${WIN_VERT}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vWinSeed = aStyle.xyz;
vWinTrade = aStyle.w;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${WIN_FRAG_DECL}`)
      .replace('#include <map_fragment>', `#include <map_fragment>\n${WIN_MAIN}`)
      .replace('#include <emissivemap_fragment>', WIN_EMISSIVE);
  };
  const prevKey = m.customProgramCacheKey;
  m.customProgramCacheKey = () => `${prevKey ? prevKey.call(m) : ''}|window2`;
  m.needsUpdate = true;
}

/**
 * Shop glass: one tile = one 1.6 m bay (the `ru` repeats of the glass quads), so every bay gets its own interior from the seed:
 * crowded bodega shelves (product shapes in a dozen colours, a cooler door), empty paper-covered glass, a barber or salon (mirror,
 * chairs), a cafe (pendant lamps, tables), a laundromat (rows of round-doored machines), or a plain dim shop with ceiling lights;
 * plus taped flyers, a window sticker or two, and the sky reflection from the painted map. No lettering, only shapes.
 */
const SHOP_MAIN = `
if ( vWinSeed.z > 0.002 ) {
  vec2 wnT = floor( vMapUv );
  vec3 wnS = floor( vWinSeed * 255.0 + 0.5 );
  float wnA = wnHash( wnS.xy * 0.0713 + wnT * vec2( 1.7, 3.1 ) + 0.13 );
  float wnB = wnHash( wnS.yx * 0.0571 + wnT * vec2( 2.9, 1.3 ) + 0.57 );
  float wnC = wnHash( wnS.xy * 0.0437 + wnT * vec2( 4.1, 2.3 ) + 0.91 );
  float wnD = wnHash( wnS.yx * 0.0319 + wnT * vec2( 3.3, 5.1 ) + 0.29 );
  // REALBLOCKS: the trade of the shop (aStyle.w, 0 = unknown): 1 bodega 2 deli 3 kitchen 4 barber 5 hair and nails 6 laundromat 7 phones 8 liquor 9 cafe 10 plain 11 pharmacy
  float wnTr = floor( vWinTrade * 255.0 + 0.5 );
  if ( wnTr > 0.5 ) wnA = wnTr < 1.5 ? 0.1 : wnTr < 4.5 ? 0.44 : wnTr < 6.5 ? 0.7 : wnTr < 9.5 ? 0.55 : 0.9;
  float wnMask = texture2D( emissiveMap, vEmissiveMapUv ).r;
  vec2 wf = fract( vMapUv );
  vec2 gp = clamp( vec2( ( wf.x - 0.0195 ) / 0.9609, ( wf.y - 0.2 ) / 0.761 ), 0.0, 1.0 );
  vec3 wnRefl = diffuseColor.rgb;
  vec3 wnIn = pow( vec3( 0.1, 0.105, 0.11 ), vec3( 2.2 ) ) * ( 0.7 + 0.6 * wnNoise( gp * vec2( 6.0, 4.0 ) + wnB * 9.0 ) );
  vec3 wnLight = vec3( 1.0, 0.85, 0.62 );
  float wnGl = 0.0;       // 0..1 how much of the interior emits at night
  float wnLitP = 0.85;
  float wnBack = smoothstep( 0.42, 0.5, gp.y );
  wnIn += vec3( 0.04, 0.036, 0.03 ) * wnBack; // the back wall and ceiling are a little lighter than the floor
  float wnReflK = 0.35;
  if ( wnTr > 1.5 && wnTr < 2.5 ) {
    // deli: chip and drink shelves on the back wall, a glass meat case with trays, a menu board
    float wnRw = floor( gp.y * 4.0 );
    float wnRy2 = fract( gp.y * 4.0 );
    float wnX2 = gp.x * 20.0 + wnRw * 2.3;
    float wnH2 = wnHash( vec2( floor( wnX2 ), wnRw + wnB * 31.0 ) );
    float wnPr = step( 0.5, gp.y ) * step( 0.15, wnH2 ) * step( abs( fract( wnX2 ) - 0.5 ), 0.36 ) * step( 0.1, wnRy2 ) * step( wnRy2, 0.45 + 0.4 * wnH2 );
    vec3 wnPc2 = wnH2 < 0.35 ? vec3( 0.85, 0.15, 0.1 ) : wnH2 < 0.6 ? vec3( 0.95, 0.8, 0.15 ) : wnH2 < 0.8 ? vec3( 0.15, 0.4, 0.8 ) : vec3( 0.9, 0.88, 0.8 );
    wnIn = mix( wnIn, pow( wnPc2, vec3( 2.2 ) ) * 0.8, wnPr * step( 0.72, gp.x ) + wnPr * step( gp.x, 0.72 ) * step( 0.42, gp.y ) );
    float wnCs = step( 0.05, gp.x ) * step( gp.x, 0.68 ) * step( 0.08, gp.y ) * step( gp.y, 0.38 );
    float wnTy = step( 0.5, fract( gp.x * 7.0 ) );
    wnIn = mix( wnIn, mix( pow( vec3( 0.72, 0.3, 0.26 ), vec3( 2.2 ) ), pow( vec3( 0.85, 0.75, 0.55 ), vec3( 2.2 ) ), wnTy ) * 0.9, wnCs * step( gp.y, 0.26 ) );
    wnIn = mix( wnIn, pow( vec3( 0.7, 0.78, 0.82 ), vec3( 2.2 ) ), wnCs * step( 0.26, gp.y ) * 0.45 );
    float wnMb = step( 0.74, gp.x ) * step( gp.x, 0.96 ) * step( 0.2, gp.y ) * step( gp.y, 0.62 );
    wnIn = mix( wnIn, pow( vec3( 0.08, 0.07, 0.06 ), vec3( 2.2 ) ) + vec3( 0.6, 0.55, 0.4 ) * step( 0.7, fract( gp.y * 18.0 ) ) * step( 0.78, gp.x ) * step( gp.x, 0.92 ) * 0.5, wnMb );
    wnGl = wnPr * 0.7 + wnCs * 0.9 + wnMb * 0.5 + 0.2; wnLight = vec3( 1.0, 0.96, 0.82 ); wnLitP = 0.95; wnReflK = 0.28;
  } else if ( wnTr > 2.5 && wnTr < 3.5 ) {
    // takeout kitchen / pizza: a lit menu board over a steel counter, an oven glow, stools
    float wnBd = step( 0.12, gp.x ) * step( gp.x, 0.62 ) * step( 0.55, gp.y ) * step( gp.y, 0.92 );
    float wnLn = step( 0.55, fract( gp.y * 14.0 ) ) * step( 0.16, gp.x ) * step( gp.x, 0.2 + 0.4 * wnHash( vec2( floor( gp.y * 14.0 ), wnB * 9.0 ) ) );
    wnIn = mix( wnIn, pow( vec3( 0.07, 0.06, 0.06 ), vec3( 2.2 ) ) + pow( vec3( 0.95, 0.85, 0.5 ), vec3( 2.2 ) ) * wnLn * 0.7, wnBd );
    float wnPic = step( 0.66, gp.x ) * step( gp.x, 0.9 ) * step( 0.58, gp.y ) * step( gp.y, 0.9 );
    wnIn = mix( wnIn, pow( vec3( 0.85, 0.5, 0.15 ), vec3( 2.2 ) ) * ( 0.7 + 0.5 * wnNoise( gp * 14.0 ) ), wnPic );
    float wnCt = step( 0.0, gp.y ) * step( gp.y, 0.36 ) * step( 0.04, gp.x ) * step( gp.x, 0.78 );
    wnIn = mix( wnIn, pow( vec3( 0.55, 0.57, 0.58 ), vec3( 2.2 ) ) * ( 0.8 + 0.3 * step( 0.5, fract( gp.x * 5.0 ) ) ), wnCt );
    float wnOv = step( 0.8, gp.x ) * step( gp.x, 0.97 ) * step( 0.1, gp.y ) * step( gp.y, 0.5 );
    wnIn = mix( wnIn, pow( vec3( 1.0, 0.45, 0.12 ), vec3( 2.2 ) ) * 0.8, wnOv * step( abs( gp.y - 0.3 ), 0.09 ) );
    wnIn = mix( wnIn, pow( vec3( 0.2, 0.15, 0.12 ), vec3( 2.2 ) ), wnOv * 0.6 );
    wnGl = wnBd * 0.9 + wnPic * 0.6 + wnCt * 0.5 + wnOv * 0.8 + 0.2; wnLight = vec3( 1.0, 0.82, 0.55 ); wnLitP = 0.93; wnReflK = 0.3;
  } else if ( wnTr > 4.5 && wnTr < 5.5 ) {
    // hair and nails: shelves of small bottles and wig heads on the wall, a mirror and a chair
    float wnRw = floor( gp.y * 6.0 );
    float wnRy2 = fract( gp.y * 6.0 );
    float wnX2 = gp.x * 22.0 + wnRw * 1.7;
    float wnH2 = wnHash( vec2( floor( wnX2 ), wnRw + wnB * 23.0 ) );
    float wnBt = step( 0.45, gp.y ) * step( 0.18, wnH2 ) * step( abs( fract( wnX2 ) - 0.5 ), 0.26 ) * step( 0.12, wnRy2 ) * step( wnRy2, 0.6 + 0.25 * wnH2 );
    vec3 wnBc = wnH2 < 0.3 ? vec3( 0.85, 0.35, 0.6 ) : wnH2 < 0.5 ? vec3( 0.55, 0.3, 0.75 ) : wnH2 < 0.7 ? vec3( 0.95, 0.9, 0.85 ) : vec3( 0.2, 0.15, 0.18 );
    wnIn = mix( wnIn, pow( wnBc, vec3( 2.2 ) ) * 0.85, wnBt * step( gp.x, 0.55 ) );
    float wnMr = step( 0.58, gp.x ) * step( gp.x, 0.95 ) * step( 0.36, gp.y ) * step( gp.y, 0.92 );
    wnIn = mix( wnIn, pow( vec3( 0.6, 0.62, 0.66 ), vec3( 2.2 ) ), wnMr * 0.8 );
    float wnHd = step( length( ( gp - vec2( 0.2 + 0.1 * wnC, 0.3 ) ) * vec2( 1.0, 1.4 ) ), 0.07 ) * step( gp.x, 0.5 );
    wnIn = mix( wnIn, pow( vec3( 0.12, 0.08, 0.07 ), vec3( 2.2 ) ), wnHd );
    float wnChr = step( 0.1, gp.y ) * step( gp.y, 0.4 ) * step( abs( gp.x - 0.76 ), 0.07 );
    wnIn = mix( wnIn, pow( vec3( 0.55, 0.15, 0.3 ), vec3( 2.2 ) ), wnChr );
    wnGl = wnBt * 0.7 + wnMr * 0.9 + 0.22; wnLight = vec3( 1.0, 0.86, 0.94 ); wnLitP = 0.9; wnReflK = 0.4;
  } else if ( wnTr > 6.5 && wnTr < 7.5 ) {
    // phone repair: a wall grid of cases and cables, a glass counter, a lit repair bench
    float wnGx = fract( gp.x * 18.0 );
    float wnGy = fract( gp.y * 7.0 );
    float wnHc = wnHash( vec2( floor( gp.x * 18.0 ), floor( gp.y * 7.0 ) + wnB * 17.0 ) );
    float wnCsx = step( 0.5, gp.y ) * step( 0.12, wnGx ) * step( wnGx, 0.88 ) * step( 0.1, wnGy ) * step( wnGy, 0.85 ) * step( 0.1, wnHc );
    vec3 wnCc = wnHc < 0.3 ? vec3( 0.12, 0.6, 0.85 ) : wnHc < 0.5 ? vec3( 0.9, 0.2, 0.45 ) : wnHc < 0.7 ? vec3( 0.95, 0.8, 0.2 ) : wnHc < 0.85 ? vec3( 0.2, 0.2, 0.24 ) : vec3( 0.85, 0.88, 0.9 );
    wnIn = mix( wnIn, pow( wnCc, vec3( 2.2 ) ) * 0.85, wnCsx );
    float wnCn = step( 0.06, gp.x ) * step( gp.x, 0.9 ) * step( 0.1, gp.y ) * step( gp.y, 0.34 );
    wnIn = mix( wnIn, pow( vec3( 0.6, 0.7, 0.76 ), vec3( 2.2 ) ) * ( 0.8 + 0.4 * step( 0.5, fract( gp.x * 12.0 ) ) ), wnCn * 0.55 );
    wnGl = wnCsx * 0.9 + wnCn * 0.8 + 0.2; wnLight = vec3( 0.86, 0.94, 1.0 ); wnLitP = 0.97; wnReflK = 0.32;
  } else if ( wnTr > 7.5 && wnTr < 8.5 ) {
    // liquor: a wall of bottles in tiers (green, amber, clear), a price strip along every shelf
    float wnRw = floor( gp.y * 5.0 );
    float wnRy2 = fract( gp.y * 5.0 );
    float wnX2 = gp.x * 30.0 + wnRw * 4.1;
    float wnH2 = wnHash( vec2( floor( wnX2 ), wnRw + wnB * 29.0 ) );
    float wnNeck = step( 0.62, wnRy2 ) * step( abs( fract( wnX2 ) - 0.5 ), 0.12 );
    float wnBody2 = step( wnRy2, 0.64 ) * step( abs( fract( wnX2 ) - 0.5 ), 0.3 );
    float wnBo = step( 0.1, wnRy2 ) * step( wnRy2, 0.88 ) * step( 0.1, wnH2 ) * max( wnNeck, wnBody2 );
    vec3 wnBc = wnH2 < 0.3 ? vec3( 0.1, 0.45, 0.22 ) : wnH2 < 0.55 ? vec3( 0.7, 0.4, 0.08 ) : wnH2 < 0.75 ? vec3( 0.8, 0.85, 0.85 ) : wnH2 < 0.9 ? vec3( 0.5, 0.1, 0.12 ) : vec3( 0.1, 0.14, 0.4 );
    wnIn = mix( wnIn, pow( wnBc, vec3( 2.2 ) ) * ( 0.6 + 0.5 * step( 0.5, fract( wnX2 ) ) ), wnBo );
    wnIn = mix( wnIn, pow( vec3( 0.5, 0.48, 0.42 ), vec3( 2.2 ) ), step( wnRy2, 0.07 ) );
    float wnPl = step( 0.06, gp.x ) * step( gp.x, 0.94 ) * step( 0.0, gp.y ) * step( gp.y, 0.2 );
    wnIn = mix( wnIn, wnIn * 0.5 + vec3( 0.02 ), wnPl * 0.35 );
    wnGl = wnBo * 0.8 + 0.18; wnLight = wnC < 0.5 ? vec3( 1.0, 0.8, 0.55 ) : vec3( 0.95, 0.97, 1.0 ); wnLitP = 0.9; wnReflK = 0.3;
  } else if ( wnTr > 10.5 ) {
    // pharmacy: bright white aisles, tall shelf bays with coloured boxes, a back counter
    float wnAi = step( 0.5, fract( gp.x * 6.0 ) );
    float wnRw = floor( gp.y * 6.0 );
    float wnH2 = wnHash( vec2( floor( gp.x * 24.0 ), wnRw + wnB * 19.0 ) );
    float wnBx = step( 0.15, wnH2 ) * step( 0.12, fract( gp.y * 6.0 ) ) * step( fract( gp.y * 6.0 ), 0.78 ) * step( abs( fract( gp.x * 24.0 ) - 0.5 ), 0.36 );
    vec3 wnBc = wnH2 < 0.3 ? vec3( 0.2, 0.65, 0.5 ) : wnH2 < 0.55 ? vec3( 0.9, 0.9, 0.92 ) : wnH2 < 0.8 ? vec3( 0.3, 0.5, 0.85 ) : vec3( 0.9, 0.5, 0.35 );
    wnIn = mix( wnIn, pow( vec3( 0.78, 0.8, 0.8 ), vec3( 2.2 ) ), 0.6 );
    wnIn = mix( wnIn, pow( wnBc, vec3( 2.2 ) ) * 0.9, wnBx * ( 0.5 + 0.5 * wnAi ) );
    wnGl = 0.7 + wnBx * 0.4; wnLight = vec3( 0.92, 1.0, 0.98 ); wnLitP = 0.97; wnReflK = 0.25;
  } else if ( wnA < 0.3 ) {
    // bodega: shelves of product shapes
    float wnRows = 5.0;
    float wnR = floor( gp.y * wnRows );
    float wnRy = fract( gp.y * wnRows );
    float wnCols = 26.0;
    float wnX = gp.x * wnCols + wnR * 3.7;
    float wnI = floor( wnX );
    float wnH = wnHash( vec2( wnI, wnR + wnB * 40.0 ) );
    float wnPh = 0.45 + 0.5 * wnHash( vec2( wnI + 7.0, wnR + wnC * 30.0 ) );
    float wnBodyX = abs( fract( wnX ) - 0.5 ) * 2.0;
    float wnTaper = 1.0 - 0.5 * smoothstep( 0.6, 1.0, wnRy / wnPh );
    float wnProd = step( 0.12, wnH ) * step( wnRy, wnPh ) * step( wnBodyX, 0.82 * wnTaper ) * step( 0.07, wnRy );
    vec3 wnPc = wnH < 0.3 ? vec3( 0.8, 0.12, 0.1 ) : wnH < 0.45 ? vec3( 0.95, 0.78, 0.1 ) : wnH < 0.58 ? vec3( 0.12, 0.35, 0.75 ) : wnH < 0.7 ? vec3( 0.15, 0.6, 0.3 ) : wnH < 0.8 ? vec3( 0.92, 0.9, 0.85 ) : wnH < 0.9 ? vec3( 0.9, 0.4, 0.1 ) : vec3( 0.3, 0.2, 0.45 );
    wnPc = pow( wnPc, vec3( 2.2 ) ) * ( 0.7 + 0.5 * wnBodyX * 0.0 + 0.3 * ( 1.0 - wnBodyX ) );
    float wnShelf = step( wnRy, 0.07 );
    wnIn = mix( wnIn, wnPc * 0.8, wnProd );
    wnIn = mix( wnIn, pow( vec3( 0.55, 0.52, 0.46 ), vec3( 2.2 ) ), wnShelf );
    // a cooler door on the right with a pale glow
    float wnCool = step( 0.82, gp.x ) * step( gp.y, 0.82 ) * step( 0.06, gp.y );
    wnIn = mix( wnIn, pow( vec3( 0.55, 0.65, 0.75 ), vec3( 2.2 ) ) * ( 0.7 + 0.5 * step( 0.5, fract( gp.y * 6.0 ) ) ), wnCool * 0.8 );
    wnGl = wnProd * 0.9 + wnShelf * 0.5 + wnCool * 1.1 + 0.18; wnLight = wnC < 0.5 ? vec3( 1.0, 0.95, 0.78 ) : vec3( 0.9, 0.97, 1.0 ); wnLitP = 0.92; wnReflK = 0.28;
  } else if ( wnA < 0.38 ) {
    // empty: brown paper over the glass, taped
    wnIn = pow( vec3( 0.55, 0.45, 0.32 ), vec3( 2.2 ) ) * ( 0.85 + 0.3 * wnNoise( gp * vec2( 8.0, 3.0 ) ) );
    wnIn = mix( wnIn, pow( vec3( 0.8, 0.78, 0.72 ), vec3( 2.2 ) ), step( 0.5, wnNoise( gp * vec2( 2.0, 1.0 ) + wnB * 7.0 ) ) * 0.5 );
    wnLitP = 0.05; wnReflK = 0.15;
  } else if ( wnA < 0.5 ) {
    // barber / salon: a wall mirror, two chairs, pink-white light
    float wnMir = step( 0.12, gp.x ) * step( gp.x, 0.88 ) * step( 0.42, gp.y ) * step( gp.y, 0.9 );
    wnIn = mix( wnIn, pow( vec3( 0.55, 0.6, 0.65 ), vec3( 2.2 ) ), wnMir * 0.8 );
    float wnCh = step( 0.1, gp.y ) * step( gp.y, 0.42 ) * ( step( abs( gp.x - 0.3 ), 0.06 ) + step( abs( gp.x - 0.65 ), 0.06 ) );
    wnIn = mix( wnIn, pow( vec3( 0.12, 0.1, 0.1 ), vec3( 2.2 ) ), clamp( wnCh, 0.0, 1.0 ) );
    wnGl = wnMir * 1.0 + 0.2; wnLight = vec3( 1.0, 0.88, 0.92 ); wnLitP = 0.88; wnReflK = 0.45;
  } else if ( wnA < 0.64 ) {
    // cafe: pendant lamps, tables
    float wnL = 0.0;
    for ( int k = 0; k < 3; k++ ) { float fk = float( k ); wnL += smoothstep( 0.09, 0.0, length( ( gp - vec2( 0.2 + 0.3 * fk, 0.8 ) ) * vec2( 1.0, 1.4 ) ) ); }
    float wnTb = step( 0.28, gp.y ) * step( gp.y, 0.36 ) * step( 0.5, fract( gp.x * 3.0 + wnB ) );
    wnIn = mix( wnIn, pow( vec3( 0.28, 0.2, 0.12 ), vec3( 2.2 ) ), wnTb );
    wnIn += vec3( 1.0, 0.8, 0.5 ) * 0.35 * wnL;
    wnGl = 0.4 + wnL * 1.2 - wnTb * 0.25; wnLight = vec3( 1.0, 0.72, 0.4 ); wnLitP = 0.9; wnReflK = 0.3;
  } else if ( wnA < 0.76 ) {
    // laundromat: a row of round-doored machines under tube light
    vec2 wnM = vec2( fract( gp.x * 4.0 ) - 0.5, gp.y - 0.34 );
    float wnBody = step( abs( wnM.x ), 0.4 ) * step( 0.03, gp.y ) * step( gp.y, 0.66 );
    float wnDoor = 1.0 - smoothstep( 0.17, 0.19, length( wnM * vec2( 1.0, 1.0 ) ) );
    wnIn = mix( wnIn, pow( vec3( 0.82, 0.84, 0.86 ), vec3( 2.2 ) ), wnBody );
    wnIn = mix( wnIn, pow( vec3( 0.12, 0.16, 0.2 ), vec3( 2.2 ) ), wnDoor * wnBody );
    wnGl = 0.55 + wnBody * 0.4 - wnDoor * 0.3; wnLight = vec3( 0.88, 1.0, 0.96 ); wnLitP = 0.95; wnReflK = 0.25;
  } else {
    // plain dim shop: ceiling tubes, a counter
    float wnTube = step( 0.9, gp.y ) * step( 0.15, fract( gp.x * 2.0 + wnB ) ) * step( fract( gp.x * 2.0 + wnB ), 0.85 );
    float wnCnt = step( 0.1, gp.y ) * step( gp.y, 0.3 ) * step( 0.15, gp.x ) * step( gp.x, 0.6 );
    wnIn = mix( wnIn, pow( vec3( 0.3, 0.25, 0.2 ), vec3( 2.2 ) ), wnCnt );
    wnIn += vec3( 0.7 ) * wnTube;
    wnGl = 0.3 + wnTube * 1.3; wnLight = vec3( 0.95, 0.96, 1.0 ); wnLitP = 0.75; wnReflK = 0.4;
  }
  // taped flyers and a sticker, in shapes only
  for ( int k = 0; k < 3; k++ ) {
    float fk = float( k );
    vec2 pc = vec2( 0.06 + 0.88 * wnHash( vec2( wnC * 9.0 + fk, 1.0 + wnT.x ) ), 0.35 + 0.55 * wnHash( vec2( wnD * 7.0 + fk, 3.0 ) ) );
    vec2 pd = abs( gp - pc ) / vec2( 0.032 + 0.02 * wnHash( vec2( fk, wnB * 5.0 ) ), 0.07 + 0.04 * wnHash( vec2( fk + 3.0, wnA * 5.0 ) ) );
    float pm = step( max( pd.x, pd.y ), 1.0 ) * step( 0.55, wnHash( vec2( wnA * 13.0 + fk * 5.0, wnD * 3.0 ) ) );
    vec3 pcol = fk < 0.5 ? vec3( 0.9, 0.82, 0.2 ) : fk < 1.5 ? vec3( 0.92, 0.92, 0.9 ) : vec3( 0.85, 0.3, 0.3 );
    wnIn = mix( wnIn, pow( pcol, vec3( 2.2 ) ) * ( 0.8 + 0.3 * pd.y ), pm * 0.9 );
    wnGl = mix( wnGl, 0.7, pm );
  }
  float wnDepth = max( smoothstep( 0.9, 1.0, gp.y ) * 0.35, smoothstep( 0.04, 0.0, gp.x ) * 0.25 );
  wnIn *= 1.0 - wnDepth;
  vec3 wnGlass = mix( wnIn, wnRefl, wnReflK * 0.5 + 0.05 );
  diffuseColor.rgb = mix( diffuseColor.rgb, wnGlass, wnMask );
  float wnLit = step( wnD, wnLitP );
  gWinGlow = wnMask * wnLit;
  gWinTone = wnLight * clamp( wnGl, 0.0, 1.3 );
}`;

export function patchShopGlass(m: THREE.MeshStandardMaterial): void {
  if ((import.meta as { env?: Record<string, string> }).env?.VITE_TEXVAR === '0') return;
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    prev?.call(m, shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${WIN_VERT}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vWinSeed = aStyle.xyz;
vWinTrade = aStyle.w;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${WIN_FRAG_DECL}`)
      .replace('#include <map_fragment>', `#include <map_fragment>\n${SHOP_MAIN}`)
      .replace('#include <emissivemap_fragment>', WIN_EMISSIVE);
  };
  const prevKey = m.customProgramCacheKey;
  m.customProgramCacheKey = () => `${prevKey ? prevKey.call(m) : ''}|shop1`;
  m.needsUpdate = true;
}
