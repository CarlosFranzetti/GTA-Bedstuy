/**
 * GLSL for the street surfaces (ROADS). Injected after `map_fragment` by patchGroundDetail (groundVariation.ts), so the
 * albedo it works on is already the photo / painted map times the soft world variation field. Everything here is albedo
 * only: no new texture, no new draw, no new triangle. Road-space features (wheel paths, gutters, utility cuts, tar snakes,
 * stop-line oil, steel plates, manholes) read the per-vertex info written by roadInfo.ts; surfaces without it (junction
 * polygons, the open ground) keep the world-space layers only.
 *
 * Scale rules (the owner's note: "the same decals at one scale and one contrast"): feature cells are 7 to 90 m long, hash
 * thresholds keep each kind rare, every shape has a noise-warped edge, and tone is a product of three octaves of
 * non-repeating value noise (5 m, 30 m and per-road), so no tile, grid or cell is readable from the street.
 */

/** WEAR2: how bad the potholes are: their size and how often they come. 1 is how it was until 25 Dec; the owner looked at 1, 1.75 and 2.5 and chose 1.75. */
export const POTHOLE_STRENGTH = 1.75;

/** helper functions every ground kind can use (after gdHash / gdNoise, which the patch declares) */
export const STREET_HELPERS_GLSL = `
const float GD_POT = ${POTHOLE_STRENGTH.toFixed(2)};
float gdFbm( vec2 p ) { return gdNoise( p ) * 0.55 + gdNoise( p * 2.07 + 7.1 ) * 0.3 + gdNoise( p * 4.3 + 3.3 ) * 0.15; }
float gdBoxSd( vec2 p, vec2 h ) { vec2 d = abs( p ) - h; return length( max( d, 0.0 ) ) + min( max( d.x, d.y ), 0.0 ); }
// WEAR: one pothole at offset q (metres) from its centre, radius r: broken gravel inside, shadowed on one lip and lit on the
// other, a pale crumbled rim. Albedo only, so driving is untouched.
void gdPothole( vec2 q, float r, vec2 w, inout vec3 col, inout float m ) {
  r *= 1.0 + 0.5 * ( GD_POT - 1.0 );
  float d = length( q * vec2( 0.8, 1.15 ) ) + ( gdNoise( w * 4.0 ) - 0.5 ) * r * 0.9 + ( gdNoise( w * 13.0 ) - 0.5 ) * r * 0.3;
  float hole = 1.0 - smoothstep( r - 0.02, r + 0.02, d );
  float rim = ( 1.0 - smoothstep( r + 0.02, r + 0.11, d ) ) * ( 1.0 - hole );
  float lip = clamp( ( q.x + q.y ) / r * 0.7, -1.0, 1.0 );
  vec3 pit = vec3( 0.075, 0.064, 0.052 ) * ( 0.6 + 0.9 * gdNoise( w * 17.0 ) ) * ( 1.0 + lip * 0.45 );
  pit *= 1.0 - 0.45 * smoothstep( 0.35, 1.0, d / r ) * step( lip, 0.0 );
  col = mix( col, pit, hole );
  col = mix( col, vec3( 0.31, 0.29, 0.255 ) * ( 0.7 + 0.6 * gdNoise( w * 9.0 ) ), rim * 0.9 );
  m = max( m, max( hole, rim * 0.8 ) );
}
`;

/** asphalt: the whole branch of the ground detail shader for kind 1 */
export const ASPHALT_GLSL = `
// the CC0 asphalt photo is about 0.19 sRGB (0.03 linear): lift it to a tarmac albedo of about 0.09 linear (DIRECTION.md: 0.07 to 0.12, never black)
vec3 gdCol = diffuseColor.rgb * 3.1;
float gdSeed = 0.37; float gdCls = 0.0; bool gdRoad = false; vec4 gdRd = vec4( 0.0 );
#ifdef USE_COLOR_ALPHA
  // PICFIX: the class and seed are the same at every vertex of a road, but an interpolated "constant" still wobbles in its last
  // bits from pixel to pixel (most on a long triangle), and the hashes below turn that wobble into dots. Snap it to its 0.001 step.
  gdRd = vColor; float gdY = floor( gdRd.y * 1000.0 + 0.5 ); gdCls = floor( gdY * 0.001 + 0.0002 ); gdSeed = ( gdY - gdCls * 1000.0 ) * 0.001; gdRoad = gdRd.x > 1.5 && gdRd.w > gdRd.z;
#endif
float gdPx = length( fwidth( gw ) );
float gdTone = ( gdCls > 0.5 ? 0.9 : 1.08 ) * ( 0.78 + 0.44 * gdSeed );
float gdM1 = gdFbm( gw / 31.0 + gdSeed * 13.0 );
float gdM2 = gdFbm( gw / 6.5 + gdSeed * 5.0 );
float gdM3 = gdFbm( gw / 1.9 + gdSeed * 3.0 );
gdTone *= 1.0 + ( gdM1 - 0.5 ) * 1.3 + ( gdM2 - 0.5 ) * 0.55 + ( gdM3 - 0.5 ) * 0.22;
// aggregate: stones of about 2 cm and a 7 cm mottle, faded out by the pixel footprint so nothing aliases at a distance
float gdGA = 1.0 - smoothstep( 0.012, 0.05, gdPx );
float gdGB = 1.0 - smoothstep( 0.04, 0.17, gdPx );
float gdSt = gdHash( floor( gw * 48.0 ) );
float gdSt2 = gdHash( floor( gw * 23.0 ) + 7.0 );
gdTone *= 1.0 + gdGA * ( ( gdSt - 0.5 ) * 0.36 + ( gdSt > 0.94 ? 0.34 : 0.0 ) - ( gdSt2 > 0.9 ? 0.16 : 0.0 ) );
gdTone *= 1.0 + gdGB * ( gdNoise( gw * 15.0 ) - 0.5 ) * 0.24;
vec3 gdOver = vec3( 0.0 ); float gdOverM = 0.0;
gdCol *= mix( vec3( 1.03, 1.0, 0.96 ), vec3( 0.96, 1.0, 1.05 ), gdM1 );
if ( gdCls > 0.5 ) gdCol *= vec3( 0.95, 0.97, 1.03 );
if ( gdRoad ) {
  float rhw = gdRd.x; float rs0 = gdRd.z; float rs1 = gdRd.w;
  float rs = vGdUv.y * 3.0;
  float rc = vGdUv.x * 3.0 - rhw;
  float rk = rhw - abs( rc );
  float re = min( rs - rs0, rs1 - rs );
  float laneC = rhw < 4.4 ? 0.0 : clamp( ( rhw - 2.2 ) * 0.5, 1.5, 3.4 );
  float cl = rhw < 4.4 ? rc : rc - sign( rc ) * laneC;
  float traffic = gdCls > 0.5 ? 0.55 : 1.0;
  // worn lighter wheel paths and the dark oil line between them, patchy along the lane
  float wp = exp( -pow( ( abs( cl ) - 0.85 ) / 0.3, 2.0 ) ) * smoothstep( 1.0, 1.8, rk );
  float wn = 0.35 + 0.65 * gdNoise( vec2( rs * 0.13, rc * 0.2 + gdSeed * 9.0 ) );
  gdTone *= 1.0 - wp * wn * 0.17 * traffic;
  float mid = exp( -pow( cl / 0.24, 2.0 ) ) * smoothstep( 1.0, 1.8, rk );
  gdTone *= 1.0 - mid * 0.16 * smoothstep( 0.5, 0.85, gdNoise( vec2( rs * 0.6, gdSeed * 50.0 ) ) );
  // lighter, dry crown between the tracks and toward the road centre
  gdTone *= 1.0 + 0.08 * smoothstep( 0.35, 1.0, rk / rhw ) + 0.05 * exp( -pow( cl / 0.5, 2.0 ) ) * ( 1.0 - wn * 0.5 );
  // stop lines and junction approaches: brake dust, oil drips in the lane centres
  float sl = smoothstep( 13.0, 1.5, re );
  float oil = sl * smoothstep( 0.58, 0.82, gdNoise( vec2( rs * 1.1, cl * 3.2 ) + gdSeed * 20.0 ) ) * exp( -pow( cl / 1.1, 2.0 ) );
  gdTone *= ( 1.0 - sl * 0.1 ) * ( 1.0 - oil * 0.5 );
  // parked-car strip: less polished, a touch lighter
  gdTone *= 1.0 + 0.045 * smoothstep( 2.7, 1.5, rk ) * smoothstep( 0.6, 1.1, rk );
  // gutter grime along the kerb: brown-grey silt, ragged inner edge, grit
  float gwid = 0.35 + 0.5 * gdNoise( vec2( rs * 0.3, gdSeed * 30.0 ) );
  float gut = 1.0 - smoothstep( gwid * 0.35, gwid + 0.3, rk + ( gdNoise( vec2( rs * 2.0, rk * 3.0 ) ) - 0.5 ) * 0.3 );
  gdCol = mix( gdCol, gdCol * vec3( 0.64, 0.6, 0.54 ), gut * 0.8 );
  float grit = gdHash( floor( vec2( rs, rc ) * 9.0 ) );
  gdTone *= 1.0 + gut * ( grit > 0.93 ? 0.55 : -0.1 * grit );
  // tar-snake crack sealing along the road (rare, wavy, drawn in 16 m cells and faded at both ends)
  float tc = rs / 16.0 + gdSeed * 17.0; float ti = floor( tc ); float tf = fract( tc );
  if ( gdHash( vec2( ti, gdSeed * 91.0 ) ) > 0.6 ) {
    float lat = ( gdHash( vec2( ti + 3.0, gdSeed * 33.0 ) ) - 0.5 ) * 2.0 * max( rhw - 1.4, 0.2 );
    float wob = ( gdNoise( vec2( rs * 0.45, ti ) ) - 0.5 ) * 1.1 + ( gdNoise( vec2( rs * 2.3, ti ) ) - 0.5 ) * 0.12;
    float a0 = gdHash( vec2( ti + 9.0, 1.0 ) ) * 0.3; float a1 = 0.55 + gdHash( vec2( ti + 4.0, 2.0 ) ) * 0.45;
    float ext = smoothstep( a0, a0 + 0.07, tf ) * ( 1.0 - smoothstep( a1 - 0.07, a1, tf ) );
    float wdt = 0.024 + 0.026 * gdHash( vec2( ti, 5.0 ) );
    float line = ( 1.0 - smoothstep( wdt, wdt * 2.4, abs( rc - lat - wob ) ) ) * ext;
    gdTone *= 1.0 - line * 0.62;
  }
  // thermal cracks across the lanes, sealed, every few metres in places
  float sm = rs + gdSeed * 77.0; float xi = floor( sm / 7.0 ); float xh = gdHash( vec2( xi, gdSeed * 77.0 + 2.0 ) );
  if ( xh > 0.55 ) {
    float posm = ( xi + 0.2 + 0.6 * gdHash( vec2( xi, 3.0 ) ) ) * 7.0;
    float xd = abs( sm - posm + ( gdNoise( vec2( rc * 1.3, xi ) ) - 0.5 ) * 1.4 + ( gdNoise( vec2( rc * 7.0, xi ) ) - 0.5 ) * 0.1 );
    float la = mix( -rhw + 0.6, 0.0, gdHash( vec2( xi, 4.0 ) ) );
    float lb = la + 1.5 + gdHash( vec2( xi, 5.0 ) ) * rhw;
    float xline = ( 1.0 - smoothstep( 0.018, 0.05, xd ) ) * smoothstep( la, la + 0.3, rc ) * ( 1.0 - smoothstep( lb - 0.3, lb, rc ) );
    gdTone *= 1.0 - xline * 0.5;
  }
  // utility cuts: long narrow strips along a lane, sealed at the edges, darker (fresh) or lighter (old fill)
  float uc = ( rs + gdSeed * 131.0 ) / 37.0; float ui = floor( uc ); float uf = fract( uc ) * 37.0;
  float uh = gdHash( vec2( ui, gdSeed * 17.0 + 4.0 ) );
  if ( uh > 0.42 ) {
    float ua = 2.0 + gdHash( vec2( ui, 6.0 ) ) * 6.0;
    float ul = min( 8.0 + gdHash( vec2( ui, 7.0 ) ) * 18.0, 35.0 - ua );
    float ulat = ( laneC > 0.0 ? ( gdHash( vec2( ui, 8.0 ) ) > 0.5 ? laneC : -laneC ) : 0.0 ) + ( gdHash( vec2( ui, 9.0 ) ) - 0.5 ) * 1.4;
    float uhw = 0.26 + gdHash( vec2( ui, 10.0 ) ) * 0.22;
    float usd = gdBoxSd( vec2( uf - ua - ul * 0.5, rc - ulat ), vec2( ul * 0.5, uhw ) ) + ( gdNoise( vec2( rs * 3.0, rc * 3.0 ) ) - 0.5 ) * 0.04;
    float uin = 1.0 - smoothstep( -0.012, 0.012, usd );
    float useam = 1.0 - smoothstep( 0.0, 0.03, abs( usd + 0.025 ) );
    gdTone *= mix( 1.0, ( uh > 0.9 ? 1.18 : 0.68 ) * ( 0.92 + 0.16 * gdNoise( gw * 6.0 ) ), uin * 0.92 ) * ( 1.0 - useam * 0.42 );
  }
  // a trench cut across the whole roadway, very rare
  float zc = ( rs + gdSeed * 59.0 ) / 83.0; float zi = floor( zc ); float zf = fract( zc ) * 83.0;
  if ( gdHash( vec2( zi, gdSeed * 5.0 + 40.0 ) ) > 0.86 ) {
    float zp = 12.0 + gdHash( vec2( zi, 41.0 ) ) * 55.0;
    float zd = abs( zf - zp + ( gdNoise( vec2( rc * 0.8, zi ) ) - 0.5 ) * 0.2 );
    float zin = ( 1.0 - smoothstep( 0.3, 0.33, zd ) ) * step( abs( rc ), rhw - 0.4 );
    gdTone *= mix( 1.0, 0.8, zin ) * ( 1.0 - ( 1.0 - smoothstep( 0.0, 0.03, abs( zd - 0.31 ) ) ) * step( abs( rc ), rhw - 0.4 ) * 0.4 );
  }
  // repair patches: rare, irregular, large
  float pc = ( rs + gdSeed * 211.0 ) / 71.0; float pi = floor( pc ); float pf = fract( pc ) * 71.0;
  float ph = gdHash( vec2( pi, gdSeed * 3.0 + 20.0 ) );
  if ( ph > 0.42 ) {
    vec2 pctr = vec2( 12.0 + 45.0 * gdHash( vec2( pi, 21.0 ) ), ( gdHash( vec2( pi, 22.0 ) ) - 0.5 ) * max( rhw - 2.0, 0.5 ) * 2.0 );
    vec2 phs = vec2( 1.3 + 2.2 * gdHash( vec2( pi, 23.0 ) ), 0.9 + 1.3 * gdHash( vec2( pi, 24.0 ) ) );
    vec2 pq = vec2( pf, rc ) - pctr + ( vec2( gdNoise( gw * 0.9 ), gdNoise( gw * 0.9 + 5.0 ) ) - 0.5 ) * 0.7;
    float psd = gdBoxSd( pq, phs ) - 0.35;
    float pin = 1.0 - smoothstep( -0.03, 0.03, psd );
    gdTone *= mix( 1.0, ph > 0.93 ? 1.16 : 0.7, pin * 0.92 ) * ( 1.0 - ( 1.0 - smoothstep( 0.0, 0.045, abs( psd ) ) ) * 0.4 );
  }
  // WEAR: potholes. Some 60 m stretches are in a bad way (several, and a cold-patch blob), most have none: no two blocks alike
  float bad = gdHash( vec2( floor( ( rs + gdSeed * 19.0 ) / 60.0 ), gdSeed * 13.0 + 180.0 ) );
  if ( bad > 1.0 - 0.55 * GD_POT ) {
    float oc2 = ( rs + gdSeed * 173.0 ) / 9.0; float oi2 = floor( oc2 );
    float oh2 = gdHash( vec2( oi2, gdSeed * 23.0 + 181.0 ) );
    if ( oh2 > 1.0 - ( bad > 0.8 ? 0.55 : 0.25 ) * GD_POT ) {
      float side = gdHash( vec2( oi2, 182.0 ) ) > 0.5 ? 1.0 : -1.0;
      // in a wheel path, or breaking up along the gutter
      float plat = gdHash( vec2( oi2, 183.0 ) ) > 0.3 ? ( laneC > 0.0 ? side * laneC : 0.0 ) + ( gdHash( vec2( oi2, 184.0 ) ) > 0.5 ? 0.85 : -0.85 ) : side * ( rhw - 0.75 );
      vec2 pq2 = vec2( fract( oc2 ) * 9.0 - 2.0 - 5.0 * gdHash( vec2( oi2, 185.0 ) ), rc - plat );
      float prad = 0.22 + 0.34 * gdHash( vec2( oi2, 186.0 ) ) * gdHash( vec2( oi2, 187.0 ) ) + 0.08;
      if ( gdHash( vec2( oi2, 188.0 ) ) > 0.72 ) {
        // already filled: a lumpy blob of fresh cold patch
        float fd = length( pq2 ) + ( gdNoise( gw * 3.0 ) - 0.5 ) * 0.3;
        gdTone *= mix( 1.0, 0.55, 1.0 - smoothstep( prad * 1.3, prad * 1.3 + 0.04, fd ) );
      } else {
        gdPothole( pq2, prad, gw, gdOver, gdOverM );
        if ( oh2 > 0.9 ) gdPothole( pq2 - vec2( prad * 2.4, prad * 0.9 ), prad * 0.5, gw, gdOver, gdOverM );
      }
    }
  }
  // steel road plate, 2.4 x 1.2 m, aligned with the lane
  float qc = ( rs + gdSeed * 97.0 ) / 53.0; float qi = floor( qc ); float qf = fract( qc ) * 53.0;
  if ( gdHash( vec2( qi, gdSeed * 7.0 + 60.0 ) ) > 0.9 ) {
    vec2 qctr = vec2( 14.0 + 25.0 * gdHash( vec2( qi, 61.0 ) ), ( gdHash( vec2( qi, 62.0 ) ) - 0.5 ) * max( rhw - 1.6, 0.4 ) * 2.0 );
    float qsd = gdBoxSd( vec2( qf, rc ) - qctr, vec2( 1.22, 0.61 ) );
    float qin = 1.0 - smoothstep( -0.005, 0.01, qsd );
    float qrim = 1.0 - smoothstep( 0.0, 0.07, -qsd );
    vec3 qcol = vec3( 0.2, 0.205, 0.215 ) * ( 0.82 + 0.3 * gdNoise( gw * 4.0 ) ) * ( 1.0 + 0.7 * qrim * qin ) * ( 1.0 + 0.06 * step( 0.5, fract( ( qf + rc ) * 9.0 ) ) );
    gdCol = mix( gdCol, qcol / max( gdTone, 0.3 ), qin );
    gdTone *= 1.0 - ( 1.0 - smoothstep( 0.0, 0.14, qsd ) ) * ( 1.0 - qin ) * 0.3;
  }
  // oil drips in the parking lane, one every few car lengths
  float oc = ( rs + gdSeed * 61.0 ) / 5.8; float oi = floor( oc ); float oh = gdHash( vec2( oi, gdSeed * 9.0 + 70.0 ) );
  if ( oh > 0.42 ) {
    vec2 oq = vec2( ( fract( oc ) - 0.25 - 0.5 * gdHash( vec2( oi, 71.0 ) ) ) * 5.8 * 0.8, rk - ( 0.9 + 1.2 * gdHash( vec2( oi, 72.0 ) ) ) );
    float od = length( oq ) + ( gdNoise( oq * 5.0 + oi ) - 0.5 ) * 0.28;
    float oR = 0.2 + 0.32 * gdHash( vec2( oi, 73.0 ) );
    float ob = ( 1.0 - smoothstep( oR * 0.35, oR, od ) ) * smoothstep( 0.35, 1.0, rk );
    gdTone *= 1.0 - ob * ( oh > 0.7 ? 0.42 : 0.28 );
    gdCol *= mix( vec3( 1.0 ), vec3( 0.94, 0.98, 1.08 ), ob );
  }
  // gutter pan joint: a thin dark line where the kerb apron meets the roadway, and damp dark silt in the lowest strip
  gdTone *= 1.0 - ( 1.0 - smoothstep( 0.008, 0.026, abs( rk - 0.44 + ( gdNoise( vec2( rs * 1.5, gdSeed * 5.0 ) ) - 0.5 ) * 0.05 ) ) ) * 0.4;
  float damp = 1.0 - smoothstep( 0.05, 0.3, rk + ( gdNoise( vec2( rs * 1.2, rk * 4.0 ) ) - 0.5 ) * 0.2 );
  gdTone *= 1.0 - damp * 0.28;
  // debris in the gutter: leaves, wrappers, grit in drifts
  vec2 dc = vec2( rs, rk ) / 0.11; vec2 di = floor( dc );
  float drift = smoothstep( 0.45, 0.8, gdNoise( vec2( rs * 0.17, gdSeed * 40.0 ) ) );
  float dh = gdHash( di + 17.0 );
  if ( rk < 0.6 && dh > 0.92 - 0.06 * drift ) {
    float dd = 1.0 - smoothstep( 0.2, 0.42, length( fract( dc ) - 0.5 ) );
    vec3 dcol = gdHash( di + 3.0 ) > 0.55 ? vec3( 0.85, 0.62, 0.34 ) : ( gdHash( di + 4.0 ) > 0.5 ? vec3( 1.9 ) : vec3( 0.55 ) );
    gdCol = mix( gdCol, gdCol * dcol, dd * 0.75 );
  }
  // storm drain grate against the kerb (rare), bars across the flow
  float gc2 = ( rs + gdSeed * 29.0 ) / 41.0; float gi2 = floor( gc2 );
  if ( gdHash( vec2( gi2, gdSeed * 6.0 + 95.0 ) ) > 0.6 ) {
    vec2 gq = vec2( fract( gc2 ) * 41.0 - 6.0 - 28.0 * gdHash( vec2( gi2, 96.0 ) ), rk - 0.3 );
    float gsd = gdBoxSd( gq, vec2( 0.5, 0.24 ) );
    float gin = 1.0 - smoothstep( -0.01, 0.012, gsd );
    float bars = step( 0.38, fract( gq.x * 7.5 ) );
    vec3 gcol = vec3( 0.11, 0.11, 0.115 ) * ( 0.7 + 0.6 * gdNoise( gw * 5.0 ) ) * ( 0.35 + 0.9 * bars ) * ( 1.0 + 1.2 * ( 1.0 - smoothstep( 0.0, 0.05, -gsd ) ) * 0.25 );
    gdOver = mix( gdOver, gcol, gin ); gdOverM = max( gdOverM, gin );
    gdTone *= 1.0 - ( 1.0 - smoothstep( 0.0, 0.2, gsd ) ) * ( 1.0 - gin ) * 0.3;
  }
  // water valve box cover (small round lid, T-slot) on the lane
  float vc = ( rs + gdSeed * 17.0 ) / 29.0; float vi = floor( vc );
  if ( gdHash( vec2( vi, gdSeed * 8.0 + 120.0 ) ) > 0.7 ) {
    vec2 vq = vec2( fract( vc ) * 29.0 - 5.0 - 19.0 * gdHash( vec2( vi, 121.0 ) ), rc - ( gdHash( vec2( vi, 122.0 ) ) - 0.5 ) * max( rhw - 1.0, 0.3 ) * 1.6 );
    float vr = length( vq );
    float vin = 1.0 - smoothstep( 0.095, 0.108, vr );
    float vslot = step( abs( vq.x ), 0.015 ) * step( abs( vq.y ), 0.06 ) + step( abs( vq.y ), 0.015 ) * step( abs( vq.x ), 0.06 );
    vec3 vcol = vec3( 0.13, 0.12, 0.115 ) * ( 0.8 + 0.5 * gdNoise( gw * 9.0 ) ) * ( 1.0 + vslot * 1.3 + smoothstep( 0.08, 0.095, vr ) * 1.1 );
    gdOver = mix( gdOver, vcol, vin ); gdOverM = max( gdOverM, vin );
    gdTone *= 1.0 - ( 1.0 - smoothstep( 0.1, 0.2, vr ) ) * ( 1.0 - vin ) * 0.3;
  }
  // concrete bus pad against the kerb of avenues, 12 m long, jointed every 3 m, rubber-dark where the bus stops
  float bc = ( rs + gdSeed * 83.0 ) / 150.0; float bi = floor( bc ); float bf = fract( bc ) * 150.0;
  if ( gdCls > 0.5 && gdHash( vec2( bi, gdSeed * 2.0 + 140.0 ) ) > 0.55 ) {
    float b0 = 18.0 + 80.0 * gdHash( vec2( bi, 141.0 ) );
    vec2 bq = vec2( bf - b0 - 6.0, rk - 1.2 );
    float bsd = gdBoxSd( bq, vec2( 6.0, 1.2 ) ) + ( gdNoise( gw * 2.5 ) - 0.5 ) * 0.04;
    float bin = 1.0 - smoothstep( -0.01, 0.015, bsd );
    float bslab = floor( ( bf - b0 ) / 3.0 );
    float bj = ( 1.0 - smoothstep( 0.01, 0.028, abs( fract( ( bf - b0 ) / 3.0 ) * 3.0 - 0.0 ) ) ) + ( 1.0 - smoothstep( 0.01, 0.028, abs( fract( ( bf - b0 ) / 3.0 ) * 3.0 - 3.0 ) ) );
    vec3 bcol = vec3( 0.2, 0.198, 0.19 ) * ( 0.86 + 0.28 * gdHash( vec2( bslab, bi + 3.0 ) ) ) * ( 0.9 + 0.2 * gdFbm( gw * 1.3 ) );
    bcol *= 1.0 - 0.5 * clamp( bj, 0.0, 1.0 ) - 0.18 * smoothstep( 0.6, 0.0, abs( bq.x ) / 4.0 ) * smoothstep( 0.45, 0.8, gdNoise( gw * 0.7 ) );
    bcol *= 1.0 + gdGA * ( gdSt - 0.5 ) * 0.1;
    gdOver = mix( gdOver, bcol, bin ); gdOverM = max( gdOverM, bin );
    gdTone *= 1.0 - ( 1.0 - smoothstep( 0.0, 0.07, abs( bsd ) ) ) * 0.2;
  }
  // manhole cover (cast iron, 90 cm) on the lane, rare
  float hc = ( rs + gdSeed * 43.0 ) / 47.0; float hi = floor( hc ); float hf = fract( hc ) * 47.0;
  if ( gdHash( vec2( hi, gdSeed * 11.0 + 80.0 ) ) > 0.74 ) {
    vec2 hq = vec2( hf - 8.0 - 30.0 * gdHash( vec2( hi, 81.0 ) ), rc - ( laneC > 0.0 ? ( gdHash( vec2( hi, 82.0 ) ) > 0.5 ? laneC : -laneC ) * 0.35 : 0.0 ) - ( gdHash( vec2( hi, 83.0 ) ) - 0.5 ) * 0.8 );
    float hr = length( hq );
    float hin = 1.0 - smoothstep( 0.42, 0.46, hr );
    float hring = smoothstep( 0.34, 0.37, hr ) * hin;
    float hang = atan( hq.y, hq.x );
    float hgrid = step( 0.5, fract( hr * 9.0 ) ) * 0.25 + step( 0.82, abs( sin( hang * 6.0 ) ) ) * 0.2;
    vec3 hcol = vec3( 0.14, 0.13, 0.125 ) * ( 0.7 + 0.6 * gdNoise( gw * 4.0 ) ) * ( 1.0 + hgrid + hring * 0.6 );
    gdCol = mix( gdCol, hcol / max( gdTone, 0.3 ), hin );
    gdTone *= 1.0 - ( 1.0 - smoothstep( 0.46, 0.62, hr ) ) * ( 1.0 - hin ) * 0.25;
  }
} else {
  // junction polygons and unknown asphalt: sealed cracks along noise contours, big soft oil darkening, no cells
  float cn = gdNoise( gw * 0.55 + gdSeed * 4.0 ) * 0.75 + gdNoise( gw * 2.3 ) * 0.25;
  float line = ( 1.0 - smoothstep( 0.004, 0.011, abs( cn - 0.5 ) ) ) * smoothstep( 0.5, 0.72, gdNoise( gw * 0.09 + 3.1 ) );
  gdTone *= 1.0 - line * 0.5;
  gdTone *= 1.0 - 0.2 * smoothstep( 0.55, 0.9, gdNoise( gw * 0.33 + 8.0 ) );
  // WEAR: junctions get dug up too: a squared-off dig on some 11 m cells, a pothole on a few
  vec2 jc = gw / 11.0; vec2 ji = floor( jc ); float jh = gdHash( ji + 31.0 );
  vec2 jq = ( fract( jc ) - 0.5 ) * 11.0;
  if ( jh > 0.74 ) {
    float jsd = gdBoxSd( jq + ( vec2( gdNoise( gw * 1.1 ), gdNoise( gw * 1.1 + 4.0 ) ) - 0.5 ) * 0.25, vec2( 0.6 + 2.6 * gdHash( ji + 2.0 ), 0.5 + 1.2 * gdHash( ji + 5.0 ) ) );
    gdTone *= mix( 1.0, jh > 0.93 ? 1.17 : 0.72, 1.0 - smoothstep( -0.02, 0.02, jsd ) ) * ( 1.0 - ( 1.0 - smoothstep( 0.0, 0.04, abs( jsd ) ) ) * 0.4 );
  } else if ( jh < 0.1 * GD_POT ) {
    gdPothole( jq - ( vec2( gdHash( ji + 7.0 ), gdHash( ji + 8.0 ) ) - 0.5 ) * 6.0, 0.2 + 0.25 * gdHash( ji + 9.0 ), gw, gdOver, gdOverM );
  }
}
// old cobbles showing through the asphalt: rare, noise-edged, a few metres across
vec2 kc = gw / 43.0; vec2 ki = floor( kc ); float kh = gdHash( ki + 71.0 );
if ( kh > 0.95 ) {
  vec2 kctr = vec2( 0.25 + gdHash( ki + 1.1 ) * 0.5, 0.25 + gdHash( ki + 2.2 ) * 0.5 );
  vec2 kq = ( fract( kc ) - kctr ) * 43.0 + ( vec2( gdNoise( gw * 0.8 ), gdNoise( gw * 0.8 + 3.1 ) ) - 0.5 ) * 1.2;
  float ksd = gdBoxSd( kq, vec2( 1.2 + gdHash( ki + 3.3 ) * 2.0, 1.0 + gdHash( ki + 4.4 ) * 1.4 ) );
  float km = 1.0 - smoothstep( -0.05, 0.08, ksd );
  vec3 kcol = vec3( 0.2, 0.192, 0.18 ) * dtlGain( 2.0, gw / 2.4, 1.5 ) * ( 0.75 + 0.5 * gdNoise( gw * 0.7 ) );
  gdCol = mix( gdCol, kcol, km * 0.85 );
}
diffuseColor.rgb = mix( gdCol * gdTone, gdOver, gdOverM );
`;

/** concrete sidewalk (kind 2) and bluestone flags (kind 5; GD_FLAG defined): slabs from the UV grid, so the joints in the map and the tone agree */
export const SIDEWALK_GLSL = `
// STREETREAL: weathered Brooklyn concrete is a light grey (albedo about 0.35 linear), a little less warm than the paint under it
vec3 gdCol = mix( diffuseColor.rgb, vec3( dot( diffuseColor.rgb, vec3( 0.3333 ) ) ), 0.25 ) * 1.32;
float gdSeed = 0.0; bool gdSw = false; vec4 gdRd = vec4( 0.0 );
#ifdef USE_COLOR_ALPHA
  // PICFIX: the block seed snapped to its 0.001 step (see the asphalt branch): unsnapped, every slab whose hash sat near a threshold
  // flipped between two looks from pixel to pixel: dark dotted patches on the sidewalk that moved with the camera
  gdRd = vColor; gdSeed = floor( gdRd.y * 1000.0 + 0.5 ) * 0.001; gdSw = true;
#endif
#ifdef GD_FLAG
  vec2 sg = vec2( vGdUv.x * 3.0, vGdUv.y * 3.0 );
  float slabM = 0.9;
#else
  vec2 sg = vGdUv * 2.0;
  float slabM = 1.5;
#endif
vec2 sc = floor( sg ); vec2 sf = fract( sg );
float sd = gdHash( sc + gdSeed * 97.0 + 5.0 );
float sd2 = gdHash( sc * 1.7 + gdSeed * 53.0 + 9.0 );
float gdTone = 1.0 + ( sd - 0.5 ) * 0.2;
#ifdef GD_FLAG
gdTone = 1.0 + ( sd - 0.5 ) * 0.08;
#endif
#ifdef GD_FLAG
  // the painted flags are staggered and uneven, so only slow world noise goes on top (a per-cell tone would cut across them)
  gdTone = 1.0;
#else
  if ( sd > 0.9 ) { gdTone *= 1.08; gdCol = mix( gdCol, vec3( dot( gdCol, vec3( 0.3333 ) ) ), 0.4 ); } // a newly poured flag
  else if ( sd < 0.08 ) { gdTone *= 0.86; gdCol *= vec3( 1.04, 1.0, 0.92 ); }
  // a slab heaved by a root or frost: one edge lifted (light lip, shadow on the low side), the slab tilted
  if ( sd2 > 0.94 ) {
    float lx = mix( sf.x, sf.y, step( 0.5, fract( sd * 11.0 ) ) );
    gdTone *= 0.88 + 0.26 * lx;
    gdTone *= 1.0 + 0.16 * ( 1.0 - smoothstep( 0.0, 0.03, lx ) ) - 0.3 * ( 1.0 - smoothstep( 0.0, 0.05, 1.0 - lx ) ) * 0.4;
  }
  gdCol *= mix( vec3( 1.03, 1.01, 0.97 ), vec3( 0.97, 1.0, 1.04 ), sd2 );
#endif
#ifdef GD_FLAG
gdTone *= 1.0 + ( gdNoise( sg * 0.6 ) - 0.5 ) * 0.1;
#else
gdTone *= 1.0 + ( gdNoise( sg * 1.6 + sc * 3.1 ) - 0.5 ) * 0.2;
#endif
gdTone *= 1.0 + ( gdFbm( gw / 17.0 + gdSeed * 11.0 ) - 0.5 ) * 0.2;
// water pooling and drips: a grimy low corner on some slabs
#ifdef GD_FLAG
float stainAmt = 0.0;
#else
float stainAmt = smoothstep( 0.62, 0.9, gdHash( sc + gdSeed * 13.0 + 31.0 ) ) * ( 0.3 + 0.7 * gdNoise( sg * 3.0 + sc ) );
#endif
gdCol *= mix( vec3( 1.0 ), vec3( 0.8, 0.77, 0.72 ), stainAmt * smoothstep( 0.2, 1.0, sf.y ) * 0.8 );
// cracks: a few slabs, wandering from a corner, tar-sealed hairline
float gdPx = length( fwidth( gw ) );
{
  // sand and small stones in the concrete surface, faded by the pixel footprint
  float sGA = 1.0 - smoothstep( 0.01, 0.045, gdPx );
  gdTone *= 1.0 + sGA * ( gdHash( floor( gw * 55.0 ) ) - 0.5 ) * 0.2;
  // joint grime: dark water and dirt line along the slab edges, patchy
  float jd = min( min( sf.x, 1.0 - sf.x ), min( sf.y, 1.0 - sf.y ) ) * slabM;
  gdTone *= 1.0 - ( 1.0 - smoothstep( 0.0, 0.06, jd ) ) * 0.12 * ( 0.4 + 0.9 * gdNoise( gw * 1.3 ) );
#ifndef GD_FLAG
  // the scored joint itself: a crisp dark line 2.5 cm wide with a pale lip beside it
  gdTone *= 1.0 - ( 1.0 - smoothstep( 0.005, 0.013 + gdPx * 0.5, jd ) ) * 0.3 + ( smoothstep( 0.013, 0.022, jd ) * ( 1.0 - smoothstep( 0.022, 0.04, jd ) ) ) * 0.07;
  // an expansion joint every fourth flag: a wider strip of old tar filler, ragged
  float ej = abs( fract( sg.x * 0.25 ) - 0.5 ) * 4.0 * slabM;
  gdTone *= 1.0 - ( 1.0 - smoothstep( 0.008, 0.016 + gdPx * 0.5, abs( ej - 2.0 * slabM ) + ( gdNoise( gw * 40.0 ) - 0.5 ) * 0.008 ) ) * 0.45;
#endif
}
float ch = gdHash( sc + gdSeed * 31.0 + 2.0 );
#ifdef GD_FLAG
ch = 0.0;
#endif
if ( ch > 0.78 ) {
  vec2 cp = sf - vec2( step( 0.5, sd2 ), step( 0.5, fract( sd2 * 7.0 ) ) );
  float ca = 0.5 + ch * 2.4 + sd2 * 1.2;
  vec2 cdir = vec2( cos( ca ), sin( ca ) );
  float ct = dot( cp, cdir ); float cn2 = dot( cp, vec2( -cdir.y, cdir.x ) );
  float clen = 0.35 + 0.65 * fract( ch * 13.0 );
  cn2 += ( gdNoise( sg * 8.0 + 3.0 ) - 0.5 ) * 0.06 + ( gdNoise( sg * 31.0 ) - 0.5 ) * 0.015;
  float cline = ( 1.0 - smoothstep( 0.006, 0.017, abs( cn2 ) ) ) * smoothstep( 0.0, 0.05, ct ) * ( 1.0 - smoothstep( clen - 0.12, clen, ct ) );
  gdTone *= 1.0 - cline * ( ch > 0.92 ? 0.55 : 0.35 );
}
// chewing gum: sparse, in clusters, pale halo
vec2 gc = gw / 0.42; vec2 gi = floor( gc );
float gcl = smoothstep( 0.42, 0.8, gdNoise( gw * 0.07 + 4.0 ) );
if ( gdHash( gi + 41.0 ) > 0.975 - 0.07 * gcl ) {
  float gd2 = length( fract( gc ) - vec2( 0.3 + 0.4 * gdHash( gi + 43.0 ), 0.3 + 0.4 * gdHash( gi + 44.0 ) ) ) * 0.42;
  float gr = 0.014 + 0.012 * gdHash( gi + 42.0 );
  gdTone *= 1.0 - ( 1.0 - smoothstep( gr * 0.8, gr * 1.4, gd2 ) ) * ( 0.25 + 0.3 * gdHash( gi + 45.0 ) );
}
// kerb silt and the building line: from the per-vertex info where it exists
float kerbM = 9.0; float bldT = 0.0;
#ifdef USE_COLOR_ALPHA
  if ( gdRd.z > 0.0 ) {
    vec2 bm = vGdUv * vec2( GD_UVM_X, GD_UVM_Y );
    kerbM = min( min( bm.x, gdRd.z - bm.x ), min( bm.y, gdRd.w - bm.y ) );
  } else { kerbM = gdRd.x * 3.2; bldT = smoothstep( 0.86, 1.0, gdRd.x ); }
#endif
float kerbG = 1.0 - smoothstep( 0.0, 0.35 + 0.25 * gdNoise( gw * 1.7 ), kerbM );
gdCol *= mix( vec3( 1.0 ), vec3( 0.78, 0.75, 0.7 ), kerbG * 0.8 );
gdTone *= 1.0 - bldT * ( 0.2 + 0.2 * gdNoise( gw * 2.1 ) ) - 0.05 * smoothstep( 0.5, 0.0, kerbM );
// the arris beside the kerb stone: pale where heels and wheels have worn it, broken by dark spalls
float wornE = 1.0 - smoothstep( 0.03, 0.14, kerbM );
gdTone *= 1.0 + wornE * ( gdNoise( gw * 7.0 ) > 0.62 ? -0.3 : 0.14 );
#ifdef USE_COLOR_ALPHA
if ( gdRd.w > 0.5 && gdRd.z <= 0.0 ) {
  // tree pit: uv is metres / 3 from the pit centre. Dark soil and mulch inside, a heaved concrete ring, roots cracking the slab outwards
  vec2 pp = vGdUv * 3.0; float pr = length( pp ); float pa = atan( pp.y, pp.x );
  float soil = 1.0 - smoothstep( 0.4, 0.46, max( abs( pp.x ), abs( pp.y ) ) + ( gdNoise( pp * 9.0 ) - 0.5 ) * 0.05 );
  vec3 soilCol = vec3( 0.075, 0.055, 0.04 ) * ( 0.6 + 0.8 * gdNoise( pp * 14.0 ) );
  gdCol = mix( gdCol, soilCol / max( gdTone, 0.3 ), soil );
  float ring = smoothstep( 0.46, 0.5, max( abs( pp.x ), abs( pp.y ) ) ) * ( 1.0 - smoothstep( 0.5, 0.56, max( abs( pp.x ), abs( pp.y ) ) ) );
  gdTone *= 1.0 - ring * 0.35;
  float spokes = abs( sin( pa * 3.5 + gdNoise( pp * 5.0 ) * 2.5 ) );
  float rcrack = ( 1.0 - smoothstep( 0.02, 0.07, spokes ) ) * smoothstep( 0.5, 0.56, pr ) * ( 1.0 - smoothstep( 0.62, 0.9, pr ) ) * step( 0.45, gdHash( vec2( floor( pa * 3.5 / 3.14159 ), 7.0 ) ) );
  gdTone *= 1.0 - rcrack * 0.6;
}
#endif
diffuseColor.rgb = gdCol * gdTone;
`;

/** lane paint (kind 3): chipped and worn toward the asphalt in places, repainted bright in others */
export const PAINT_GLSL = `
vec2 fc = floor( gw / 17.0 ); float fh = gdHash( fc + 51.0 );
float fade = fh > 0.8 ? 1.2 : ( fh < 0.32 ? 0.62 + 0.2 * gdNoise( gw * 1.7 ) : 1.0 );
// worn thermoplastic: chips are blobs of 10 to 40 cm with ragged edges (smooth noise, no per-pixel speckle), thinner in the wheel paths
float wearN = gdNoise( gw * 2.6 ) * 0.5 + gdNoise( gw * 6.5 ) * 0.32 + gdNoise( gw * 15.0 ) * 0.18;
float wearLow = gdNoise( gw * 0.17 + 2.0 );
// WEAR: some 6 m patches (half a crossing, a stretch of lane line) are ground much further down than their neighbours
float wornPatch = step( 0.66, gdHash( floor( gw / 6.0 ) + 17.0 ) );
float chip = smoothstep( 0.69, 0.77, wearN * ( 0.55 + 0.8 * wearLow ) + ( fh < 0.32 ? 0.1 : 0.0 ) + wornPatch * 0.16 );
vec3 paintCol = diffuseColor.rgb * fade * ( 0.95 + 0.1 * gdNoise( gw * 1.1 ) );
// grey tyre-dust and a thin dirty rim where the paint meets the road
paintCol *= mix( 1.0, 0.78, smoothstep( 0.4, 0.62, wearN ) * 0.5 );
diffuseColor.rgb = mix( paintCol, vec3( 0.1, 0.102, 0.108 ) * ( 0.85 + 0.3 * gdNoise( gw * 9.0 ) ), chip * 0.8 );
`;
