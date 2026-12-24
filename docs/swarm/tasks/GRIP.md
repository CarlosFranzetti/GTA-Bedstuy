# GRIP (24 Dec): hands that close. Seat: Oskar Lind. Status: in work (started 24 Dec evening).
Finding: no finger bones reach the game; the whole hand is rigid on the forearm ("elbow") bone. Plan: run-time curl of the finger vertices of
the close level into extra geometries that share every buffer except position and normal (`src/entities/models/pedHands.ts`), swapped on the mesh
only for people whose hands are closed. No bones, textures, draws or file bytes added.
