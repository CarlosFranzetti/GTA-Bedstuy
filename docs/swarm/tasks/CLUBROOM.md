# CLUBROOM: the Aftersloth basement and Los Fiesta's booth (seat "Imani Vale", 27 Dec)

Status: in progress. Nothing committed or deployed by this seat.

Plan
- New `src/world/interiors/clubDress.ts`: scenery, booth, lights, moving parts. `rooms.ts buildClub` keeps people, spots, makeWay.
- Static room in the shop kit's merged meshes with a light bake (as WAXSHOP); moving parts few small meshes.
- Room lights for the people (they are lit materials; the room is otherwise unlit) live in the room group, so off when outside.
- A room camera (the club had none, so the street camera was used indoors).
- Keep: deck top 1.357, booth collider, DJ and Los places, spots, colliders.
