# BODY7 (24 Dec): the back view. Seat: Marta. Status: started.
Order: 1 back neckline, 2 forehead line, 3 skirt hems and coat waist, 4 sleeve colour blocks, 5 hands on wide hips.

## Done so far (24 Dec, 18:00 UTC)
- Neckline (hi level seen on 18 people from behind): the collar ring is swept with smoothed normals and laid on the body (`pedCuts.collarRows`), the line climbs beside the neck (`pedPaintBody.necklineY`), cloth paint runs on under the ring (`clothPad`), the face-to-neck blend no longer paints skin over the cloth on the shoulders (`bareNeck` in `pedPaintShade.ts`: this was the tan patch), no painted band under the ring, no second flat collar piece on bomber, track, sweater; gutter of the atlas 3 to 9 passes.
- Hood, scarf and collar trims lie on the shoulders (`pedPiecesKit.lieOn`) instead of running out along level rays.
- Forehead: hair colour fades into skin over about 16 mm (`pedPaintFace.ts`); the old solid band with a short edge was the dark line.
- Skirts and coats: 20 segments at the close level (was 16), top rows follow the body angle by angle (`pedMesh.seatRows`), each side takes 15 percent of the other leg (`pedCuts.swingSkirt`): the hem steps less in a stride.
- Vest and sleeveless armholes are set by place, not bone weight (`pedPaintShade.ts`). Long hair clears the back by 16 mm. Beanies pass over the ears (`noEars`).
- Hands: skirts count as hip width, lift up to 0.09 rad for skirt wearers only; 0.05 for everyone else (a higher limit for all broke body-pose-mesh for four people).
- Triangles, close level: 6,055 to 6,964 per person on 18 people (limit 7,300). No new draw calls or textures.
- Pictures: `docs/swarm/teams/sheets/body7-1.jpg`, `body7-ingame.jpg` (tier medium). Tools: `scripts/dev/body7-shoot.sh`, `scripts/dev/body7-ingame.mjs`.

## Not done
- Ragged dark patches on the trouser seat below a short top, a pale band under the track jacket hem, pointed heels, thin dark marks at shoulder seams: seen from behind on most people. Next seat should start here.
- Far level: a wedge of skin at the back of the neck on some people (paint only there, no ring).
- Skirt hems still step in a wide stride; a skirt over wide hips still starts with a corner at the waist; on the pleated skirt a grey patch (cardigan) comes through the seat.
- Scarf lies as a straight bar at the back; bag straps are straight chords.
- Hands of heavy women without a skirt are where BODY6 left them.
