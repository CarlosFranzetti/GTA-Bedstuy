# VFIX: V on foot (31 Dec, seat Vera)

Cause: the default "Classic camera" had a single on-foot rig, so `pressView` returned (`n < 2`). Not main.ts, not the input.

Now on foot (classic): Over the shoulder, Chase (default), Far, First person. Modern style already had four.
Choice saved apart from the car's (same storage as before). Pad Select and touch VIEW already send KeyV on foot.
B swaps shoulder on the close view. In rooms the room camera stays; the view only scales its distance and first
person is skipped. No main.ts lines.

Tests: `tests/unit/core/camera-classic.test.ts`, `tests/unit/render/camera-views.test.ts`. One test that pinned
"V does nothing on foot" was replaced by the new behaviour.

Not verified: nothing seen in the running game (rig numbers, rooms, aiming in the close view).
