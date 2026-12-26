# HANDS3 (seat: Noor)
Follow-up to HANDS2 on the lead's five faults. Realistic hands only; no finger bones, no rebake, no new draw calls. Older bodies unchanged.

## What changed
- `rocketPinch.ts`: the pistol, the shotgun's stock wrist and the brick are blocks; `fitItem` places each item's origin round each body's own hand.
  The gun hand's thumb is swung along the far side; the brick's cup is opened as far as that hand needs; a new `phone` shape (long side toward the
  thumb, fingers over the far edge, thumb along the near one).
- Shotgun: no trigger aim, the stock wrist goes in the hand; the straight index ends up by the guard, under the receiver.
- Filming (realistic only, `Pedestrian.specialPose`): the arm is set so the phone stands upright before the face.
- Flyer: McBibbims' flyer shows `paintFlyer` (one 256x384 picture on the props' one material; one added line in `mcbibbims.ts`).
- Cost per loaded body: two more vertex sets (gun copy, phone), and a fit search at load (not timed on its own).

## Pictures
`docs/swarm/teams/sheets/hands3-after.jpg` (three bodies), `hands3-ingame.jpg`.

## Weak
Skin still sits up to 13 mm inside the pistol grip on some bodies; the filming phone tilts about 35 degrees and covers the mouth; at the ear the
thumb is hidden and fingers lie over the screen side; the front hand under the shotgun's fore-end was not seen close; filming, firing and walking not seen in the game.
