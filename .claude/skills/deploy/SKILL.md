---
name: deploy
description: Put a checked commit of GTA Bed-Stuy live on Vercel and confirm it. Only when the owner has said to deploy.
disable-model-invocation: true
---

# Deploy

Only with the owner's yes for this deploy (MEMORY.md: he is consulted before changes go live).

1. `scripts/dev/release-check.sh` must have printed "RESULT: CLEAN" for the commit, or for its ancestor with only
   document changes since. The push guard hook refuses otherwise.
2. Record the deploy in MEMORY.md (what it carries, what was verified, what was not), then make the deploying commit with
   a plain message. Check: `git log -1 --pretty=%B | grep -ciE 'work in progress|\[skip deploy\]|^wip'` must print 0.
   End the message with the two attribution lines this session gives.
3. Push master (`timeout 100 git push -u origin master`, retry with a pull --rebase if refused).
4. Wait for Vercel (project `prj_Mj4T1D0LD8NxayR5YH4Bxq5Sukv0`, team `team_2sVeVCDGjXW2eMc1O6Qr78l5`): poll with a
   background `until` loop that fetches https://gta-bedstuy.vercel.app/ and greps the main script for a string the new
   commit added. Never use a foreground sleep.
5. To deploy something that is NOT the tip of master (for example one piece of work while master holds unfinished work):
   push it to its own branch, then start a production build of that exact commit with the Vercel tool
   `create_deployment` (`target: "production"`, `gitSource` with the branch and sha). Promoting a preview was refused
   (HTTP 422) on 27 Nov.
6. Tell the owner: live or not, the URL, what changed for him, what was not verified.
