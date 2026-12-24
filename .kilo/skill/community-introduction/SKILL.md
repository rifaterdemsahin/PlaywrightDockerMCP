---
name: community-introduction
description: Write and send a Delivery Pilot community introduction / welcome message to a new member using the approved emoji-friendly template — greeting, value proposition, Start Here lesson links, certification paths, intro video follow-up, calendar reminder, and community-tab call to action. Use when asked to welcome or introduce a new member to the Delivery Pilot community.
---

# 👋 Introduction to the Community

Welcome a new member to **Delivery Pilot** using the proven introduction format below. It pairs a structured welcome message with a follow-up intro video and points every new member to the right classroom paths.

## ✅ When to use

- A new member joins Delivery Pilot and needs a welcome message.
- Someone asks "introduction to the community" / "welcome message" / "intro for a new member".
- You need to onboard a cohort participant into Skool.

## 🧱 Message structure (keep this order)

1. **👋 Greeting** — "👋 Welcome to Delivery Pilot, <Name>! 🚀"
2. **🚀 Value proposition** — one short paragraph: AI is raising the bar; this is where we ship real AI work and turn it into a job or a business.
3. **🎥 Video heads-up** — say you're sending a short intro video right after this message.
4. **📚 Start here links** — use the Delivery Pilot classroom links below (emoji per line).
5. **📅 Calendar** — remind them to check the Calendar for live sessions and onsite meetups (Cambridge, Oxford, London, Reading).
6. **💬 Community call to action** — "Say hi in the Community tab and tell us what you're building!"
7. **🙌 Sign-off** — "Any questions, just reply here. 🙌" + "Erdem".
8. **🎥 Follow-up message** — send the intro video link right after:
   `🎥 Here's the intro video I mentioned, a quick tour of how everything works: https://youtu.be/9JT_RoksImw`

## 📋 Ready-to-send template

Replace `{{NAME}}` with the member's first name (e.g. `Behzad`).

```text
👋 Welcome to Delivery Pilot, {{NAME}}! 🚀
AI is raising the bar faster than people can keep up, and this is where we ship real AI work and turn it into a job or a business. 🎥 I'm sending you a short intro video right after this message so you can see how everything works.
📚 Start here:
👥 Cohorts & Meetups: https://www.skool.com/delivery-pilot-8938/classroom/781f28c5
🛠️ Daily Hands-On DO Sessions: https://www.skool.com/delivery-pilot-8938/classroom/3f828d2b
🤖 Building AI Agents for Your Business: https://www.skool.com/delivery-pilot-8938/classroom/37b310a6
🎓 Claude certification paths:
🌱 Certified Associate – Foundations: https://www.skool.com/delivery-pilot-8938/classroom/3a42dab0
💻 Certified Developer – Foundations: https://www.skool.com/delivery-pilot-8938/classroom/2193c55b
🏛️ Certified Architect – Foundations: https://www.skool.com/delivery-pilot-8938/classroom/dcf1225f
🧠 Certified Architect Professional: https://www.skool.com/delivery-pilot-8938/classroom/4d0285cc
🎯 Exam Prep: https://www.skool.com/delivery-pilot-8938/classroom/b0a02d54
✈️ Become a Delivery Pilot: https://www.skool.com/delivery-pilot-8938/classroom/ff3b4943
📅 Check the Calendar for live sessions and our onsite meetups in Cambridge, Oxford, London and Reading.
💬 Say hi in the Community tab and tell us what you're building!
Any questions, just reply here. 🙌
Erdem
```

Follow-up message (send immediately after):

```text
🎥 Here's the intro video I mentioned, a quick tour of how everything works: https://youtu.be/9JT_RoksImw
```

## 🔗 Link reference (Delivery Pilot classroom)

| Emoji | Path | URL |
|---|---|---|
| 👥 | Cohorts & Meetups | https://www.skool.com/delivery-pilot-8938/classroom/781f28c5 |
| 🛠️ | Daily Hands-On DO Sessions | https://www.skool.com/delivery-pilot-8938/classroom/3f828d2b |
| 🤖 | Building AI Agents for Your Business | https://www.skool.com/delivery-pilot-8938/classroom/37b310a6 |
| 🌱 | Certified Associate – Foundations | https://www.skool.com/delivery-pilot-8938/classroom/3a42dab0 |
| 💻 | Certified Developer – Foundations | https://www.skool.com/delivery-pilot-8938/classroom/2193c55b |
| 🏛️ | Certified Architect – Foundations | https://www.skool.com/delivery-pilot-8938/classroom/dcf1225f |
| 🧠 | Certified Architect Professional | https://www.skool.com/delivery-pilot-8938/classroom/4d0285cc |
| 🎯 | Exam Prep | https://www.skool.com/delivery-pilot-8938/classroom/b0a02d54 |
| ✈️ | Become a Delivery Pilot | https://www.skool.com/delivery-pilot-8938/classroom/ff3b4943 |

## ✨ Style rules

- Keep the emoji-per-line structure — it makes the long link list scannable.
- Keep the tone direct, practical and welcoming; "ship real AI work", "job or a business".
- Never drop the follow-up intro video message — it is part of the welcome.
- Always point people to the **Community tab** to introduce themselves.
- Replace only `{{NAME}}` (and sign-off if the sender is not Erdem).

## ✅ Verify before sending

- [ ] Member's first name is filled in.
- [ ] All 9 Start Here links are present and unchanged.
- [ ] Intro video follow-up message is queued/sent right after the welcome.
- [ ] Calendar + Community tab lines are included.
- [ ] Emojis render correctly in the destination (Skool DM/community post).

## 📦 Commit & push

```bash
git add .kilo/skill/community-introduction/SKILL.md skills.html index.html
git commit -m "Add community introduction skill"
git push origin main
```
