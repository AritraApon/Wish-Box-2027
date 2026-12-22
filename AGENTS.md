# Project: Wish Box 2027
A mobile-first New Year 2027 web app in Bangla. All visible UI text is Bangla; code and comments are English.

## Flow
Creator:
1. / : creator enters their name (the only required typing), picks exactly 10 unique questions from 4 categories with ready-made emoji options and marks their own correct answers, then picks one of 3 card designs with a live "শুভ নববর্ষ ২০২৭" preview.
2. Creator sees a challenge intro, plays Catch 2027 once, and the final score is saved server-side as the creator challenge score.
3. Creator gets the share/challenge result screen with WhatsApp/copy/native share. No second game prompt.

Friend:
1. /w/[id] : friend answers the 10 questions (resolved from src/lib/questions.ts by id), one at a time. 7 of 10 passes by default (configurable, centralized). On fail, show the score and allow retry.
2. Runaway gift box: dodges taps 5 times with playful Bangla lines, then opens.
3. Fireworks + automatic score-based New Year wish (11 wishes for scores 0-10 from src/lib/wishes.ts), shown on the reveal card using the saved card design id.
4. Friend sees the creator's challenge acceptance screen with the creator's saved score, then plays Catch 2027 once.
5. Score comparison screen shows both scores, share result, and "তুমিও বানাও" button to /.

## Stack
Next.js App Router, TypeScript, Tailwind CSS, Upstash Redis, canvas-confetti, nanoid. No other libraries without asking. No login.

## Rules
- Correct answers stay on the server; never send answer indexes or answers to the client. The creator picks answer indexes for their own questions, and POST /api/wish returns only `{ id }` (or a Bangla error string).
- Questions and options come from src/lib/questions.ts by stable id; score-based wishes from src/lib/wishes.ts (0-10, deterministic, server-selected); card designs from src/lib/cards.ts. The reveal card renders from the saved card design id.
- Only the creator's name requires typing. The friend receives an automatic score-based wish after server-side scoring; the client never selects or unlocks a wish by score.
- Validate on the server: name 30 chars; exactly 10 unique known question ids for new wishes; each answer index is an integer within that question's option count; card design id is a known design; creator challenge score must be a valid integer within bounds and cannot overwrite an existing finalized score. Legacy 3-question records remain readable for existing share links.
- Stored wishes hold creatorName, questionIds, answerIndexes, cardDesignId, createdAt, and creatorChallengeScore when the creator has completed the challenge (legacy records may also include a stored message).
- Stored wishes expire after 60 days.
- Never print or commit .env.local.

## Design
Mood: a festive Bangladeshi night, rickshaw-art colours, sky lanterns.
Colours: night #1B1147 (background), card #2A1C66, marigold #FFB627 (main button), rani pink #FF3D81 (gift box, highlights), teal #2EE6C5 (success), milk #FFF8FF (text).
Buttons with marigold background use night-colour text.
Fonts via next/font/google: Baloo Da 2 for headings, Hind Siliguri for body, both with the bengali subset.
Body text 16px or larger. Chunky buttons with a solid offset shadow that press down on tap.
Memorable element: the gift box. Keep everything else calm.

## Mobile
Design for 360px width first, content max-width 440px centred. Use 100dvh and safe-area padding. Tap targets at least 48px. No horizontal scroll. Respect prefers-reduced-motion. Visible keyboard focus.

## Sound
- Centralized sound manager: src/lib/sounds.ts (Web Audio API synthesis, no audio asset files, no extra libraries).
- Sounds unlock after the first legitimate user interaction; no forced autoplay.
- User preference: sound on/off toggle (src/components/sound-toggle.tsx), persisted in localStorage key `wishbox-sound-enabled` (default on). When off, no sounds play anywhere.
- Sound playback is guarded (no console errors if audio is unavailable/blocked) and rate-limited for rapid events.
- Game sounds trigger only on game events (collect/combo/bomb/game over/victory), never on every animation frame.

## Working style
Do only the step asked. Explain the plan briefly, then code. Run npm run build at the end and fix errors.
