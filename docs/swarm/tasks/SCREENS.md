# SCREENS: story posters and the loading screen (24 Dec 2026, seat: Tobias Lind)

Status: in work.
- Picture service route is CLOSED: the connector answers "invoke is disabled because gradio=none is set". Nothing was generated or sent anywhere useful. Not worked around.
  To open it: the owner removes `gradio=none` from the connector's settings (or names one space there). Licence already read at source: the candidate
  open image model is Apache-2.0.
- So the posters are made from our own people and streets: `scripts/dev/posters/` renders passes (colour, normal, depth, light), a Python filter inks them.
- Loading screen: figure and background are separate webp layers in `public/art/posters/`.
