# RESOURCES: more computer power and skills (checked 26 Dec 2026)

Seat Nora. Pages read today; nothing was signed up for, installed or tried. Times for you are rough guesses.

## Do these three first

1. **Send the speed report from your Mac (about 5 minutes).** Open the live game with `?debug=perf` on the end of the
   address, drive for 2 minutes, press Copy, paste it in the chat. Game gets: the first true speed numbers from a real
   graphics card, so speed fixes aim at the right thing.
2. **Connect your Mac to Claude (about 20 minutes).** Steps below. Game gets: real pictures and frame rate tests, and a
   place for Blender.
3. **Add Blender and its official Claude connector (about 30 minutes, after step 2).** Game gets: better car, building
   and people models, shaped and looked at on your screen.

## Your Mac (the biggest win)

It has a real graphics chip, which our cloud box does not. A session in the cloud cannot reach it unless you allow it [1].

1. Install the Claude desktop app and sign in. Remote Control needs a Pro, Max, Ultra, Team or Enterprise plan [2].
2. Put a copy of the project in its own folder on the Mac (not your home folder).
3. In the app, open Settings, Claude Code, Remote Control. Set the dropdown to "Continue and start new sessions" or
   "Only start new sessions". Add the project folder to the Folders list [2].
4. Leave the app open and the Mac awake. Quitting it takes the session offline [2].
5. No dropdown? In Terminal, go to the folder and run `claude remote-control`. Keep the window open [2].
6. Tell the cloud session "connect to my Mac folder" and approve the question it shows.

Claude can then run commands on your Mac in that folder. Read permission questions before you approve them.

## Free computers

"Cloud session" means: can our Claude session run it without you? "No" means only you can.

| Service | Free today | Graphics card | Rules and limits | Cloud session |
|---|---|---|---|---|
| GitHub Actions [3][4][5] | Unlimited on public projects. Linux, Windows 4 cores 16 GB; Mac M1 3 cores 7 GB | None listed | 6 hours a job, 20 jobs at once, 5 on Mac. Only to build and test your own app. No crypto mining or abuse | Yes, we already use it |
| GitHub Codespaces [6] | 120 core-hours and 15 GB a month | None listed | Stops when used up (with no payment card) | Not set up; you would open it |
| Hugging Face ZeroGPU [7] | 5 minutes of GPU a day (PRO: 40) | Half an RTX Pro 6000, 48 GB | Gradio apps only. Hosting 2 free needs an account over 30 days old | Yes, for short jobs, through the Hugging Face connector (not tried) |
| Google Colab [8] | Notebooks up to 12 hours, not promised | Varies, "heavily restricted" | Free tier bars SSH, remote desktop and working mainly through a separate web page. Idle runs stop. No extra accounts | No. By hand only |
| Kaggle [9] | About 30 GPU hours a week | Two T4, 16 GB (from third-party pages) | Session length reported as 9 or 12 hours; check your account page | No. By hand |
| Modal [10] | $30 of compute credit a month | Rented by the second | Use past the credit is billed: set a spending limit first | Yes, if you give a key (not tried) |
| Lightning AI [11] | 40 credits a month (page was unclear) | One GPU at a time | Restart every 4 hours | No. By hand |
| Oracle Always Free [12] | 2 Arm cores, 12 GB | None | Idle machines can be taken back. Do not run busywork to stop that | Possible with your setup; small gain |

We follow each site's terms: one account each, no keep-alive tricks, no dodging limits. Most useful: Actions for more
test runs side by side (free for us), ZeroGPU for short model or voice jobs.

## Skills, plugins and connectors

**Already there, no need to add:** GitHub, Hugging Face, Context7 (library documents), a three.js viewer, design and
code review skills, and the studio's own release check.

**Worth adding**

- **Blender connector (official, by Blender Lab)** [13]. Listed in Claude's directory since April 2026. Needs a Blender
  add-on. Third-party pages say Blender 5.1 or newer (Blender's own page blocked our reading).
  **Risk:** it works by Python code inside Blender, on your computer. Code there can read or delete files. Save first,
  use a project folder, do not open files from strangers.
- **"Three.js Games and 3D Sites" plugin by Mint** (maker: FKR Inc, community, not Anthropic). Starter kit and search of
  "700 free CC0 models" (their words). Optional. We check each model's licence before use.
- **Not the community "MCP for Blender" first** [14]: third party, GPL v3, runs code too, has telemetry (data sent
  back, can be turned off) and paid extras. The official one is enough.
- Skip: CAD and 3D-printing plugins; they are for physical parts.

**How to add the Blender connector (Mac app)**

1. Install Blender from blender.org.
2. Add the add-on: https://lab.blender.org/mcp-server/#addon and follow that page.
3. In the Claude app open https://claude.ai/directory (or **Customize**), find "Blender", add it.
4. Open Blender, start the add-on, then start a new session on the project folder and ask "list the objects in my scene".

**How to add a plugin**

- Web: go to https://claude.ai/customize/plugins, pick the plugin, add it. [15]
- Mac app: sidebar **Plugins**, or **Customize** then **Plugins**. [15]
- Phone: added skills and connectors work in phone chat [15]. Adding from the phone app was not documented on the pages
  read; use the web address in the phone's browser (not tried).
- Terminal: type `/plugin`, search, press Enter. Read what it can run before you install [16].

## 3D and voice models

- **TRELLIS.2** (picture to 3D, Microsoft): MIT licence, needs Linux and an NVIDIA card with 24 GB [17]. Not on your Mac;
  possible on ZeroGPU. Never feed it pictures we may not use.
- **Hunyuan3D 2.1:** do not use. Its licence does not apply in the EU, UK or South Korea, and the game is worldwide [18].
- **Chatterbox** (voices, we use it): MIT, adds a hidden watermark [19].

## Sources

1. Claude Code cloud documentation, topic "remote control setup": "This session runs in a cloud container and cannot
   reach their computer"; carry on in "the Claude Desktop app, or `claude remote-control` in a terminal".
2. https://code.claude.com/docs/en/remote-control
3. https://docs.github.com/en/actions/reference/runners/github-hosted-runners
4. https://docs.github.com/en/actions/reference/limits
5. https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features
6. https://docs.github.com/en/billing/concepts/product-billing/github-codespaces
7. https://huggingface.co/docs/hub/spaces-zerogpu
8. https://research.google.com/colaboratory/faq.html
9. https://www.kaggle.com/docs/efficient-gpu-usage
10. https://modal.com/pricing
11. https://lightning.ai/pricing/
12. https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm
13. https://claude.com/connectors/blender
14. https://github.com/ahujasid/mcp-for-blender
15. https://claude.com/docs/plugins/overview
16. https://code.claude.com/docs/en/discover-plugins
17. https://huggingface.co/microsoft/TRELLIS.2-4B
18. https://huggingface.co/tencent/Hunyuan3D-2.1/blob/main/LICENSE
19. https://huggingface.co/ResembleAI/chatterbox
