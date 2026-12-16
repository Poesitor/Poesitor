# Poesitor design principles

The direction is already set in [poesitor-blog.md](poesitor-blog.md), decision 7: clean, editorial and typography-led, with an accent colour per topic, light and dark mode, and subtle motion. The visuals serve the writing.

This page turns that direction into rules you can check. Each rule comes with a test you can run on the live site, so "does it look right?" becomes a question with an answer.

## How to use this

- **One design move per task.** Each task that touches the UI picks up one rule from this page. You don't apply all thirteen at once.
- **Ship first, then look.** Get it working on the live site, then open it on your phone and your laptop and run the rule's check. Fix what fails and push again.
- **The coach names at most one design issue per task**, by rule number, after it ships. It is a follow-up, never a gate.
- **Taste is yours.** Typefaces, colours, layout and mood are your decisions. These rules only say what any choice has to satisfy.
- **When two rules pull against each other, rule 1 wins.**

## The rules

### Reading

**1. The writing comes first.** Every element on a page either helps someone read or stays out of the way.
*Check:* cover an element with your thumb. If the page is no worse without it, remove it.

**2. One clear hierarchy.** Each page has one most important thing, then a second, then everything else. Show the order with size, weight and space, and use one `h1` per page.
*Check:* blur a screenshot, or squint. You should still be able to point to what comes first, second and third.

**3. A comfortable measure.** Body text runs about 45 to 75 characters per line, at 16px or larger, with a line height of about 1.5. Long posts usually read better a little larger.
*Check:* count the characters in one full line of body text, on the laptop and on the phone.

**4. A type scale, not random sizes.** Choose a short list of sizes (five to seven) and weights (two or three), and use only those. One typeface is enough to start, and two is the limit.
*Check:* list every font size on the page. Any size that isn't on your list is a bug.

### Layout

**5. A spacing scale, not random gaps.** Every margin, padding and gap comes from one scale, usually multiples of 4px or 8px. Things that belong together sit close, and things that don't sit apart. Start with more empty space than feels necessary.
*Check:* measure the gaps in DevTools. Any gap that isn't on the scale is a bug. Then ask whether you can tell what belongs with what, without lines or boxes.

**6. Align to something.** Every element shares an edge with another element. The fewer distinct edges a page has, the calmer it looks.
*Check:* draw vertical lines down a screenshot at every left edge and count them.

**7. Same thing, same look.** A link looks like every other link, and a heading of one level looks like every other heading of that level. The same goes for buttons, cards and dates.
*Check:* find two things with the same job that look different. Justify the difference or remove it.

### Colour

**8. Colour with a job.** Most of the page is neutral. The accent colour is used sparingly and always means something: a topic, a link, an action. Meaning never depends on colour alone. Text has a contrast ratio of at least 4.5:1 against its background, and large text, icons and control outlines have at least 3:1.
*Check:* run the contrast checker in DevTools in light mode and again in dark mode. Then view the page in greyscale and see whether anything stops making sense.

### Interaction

**9. Interactive things say so, and answer back.** Anything you can click looks clickable and has hover, focus, pressed and disabled states. Every action gets a response: loading, done, or an error that says what happened and what to do next. Motion is short (about 150 to 300ms), explains a change, and is switched off for people who ask for reduced motion.
*Check:* put the mouse away and use the site with the Tab and Enter keys. You should always see where you are and be able to reach everything.

**10. Phone first.** Design the narrow screen first and widen from there. Touch targets are about 44 by 44px, and never smaller than 24 by 24. Nothing scrolls sideways, and text is readable without zooming.
*Check:* set DevTools to 360px wide, then open the live site on a real phone.

**11. Fast is part of the design.** Many readers are on mobile data. Aim for a largest contentful paint within 2.5 seconds, a response to input within 200ms, and a layout shift score of 0.1 or less. Images are sized and compressed, and nothing jumps while the page loads.
*Check:* run Lighthouse or PageSpeed Insights on the live URL with mobile throttling.

**12. Follow conventions.** People spend most of their time on other sites, so do what those sites do unless you have a reason. The logo links home, navigation sits where people look for it, link text says where the link goes, and the back button never loses anything.
*Check:* give someone the URL, ask them to find a post in a topic, and watch without helping.

**13. Built for everyone.** Use semantic HTML (`header`, `nav`, `main`, `footer`, headings in order). Images that carry meaning get alt text that says what they show, and decorative images get an empty alt. Every input has a label.
*Check:* run the Lighthouse accessibility audit, then listen to one page with a screen reader.

## Where each rule comes in (chapter 1)

| Task | Design move |
|---|---|
| 1.2.2 Header (shipped) | 12 Follow conventions (the logo links home), 6 Align |
| 1.2.3 Footer | 5 Spacing scale |
| 1.2.4 Post list | 2 Hierarchy |
| 1.2.5 PostCard | 7 Same thing, same look |
| 1.2.6 Client component | 9 States and feedback |
| 1.5 Post pages | 3 Measure, 4 Type scale |
| 1.6 Topic sections | 8 Colour with a job |
| 1.7 Ship the first post | 10 Phone first, 11 Fast, both checked on the live URL |

Chapter 2 makes this systematic: 2.3 turns the scales into design tokens and adds dark mode, and 2.6 automates the accessibility checks with axe.

## Words you'll meet

- **Hierarchy:** the order in which the eye takes in a page.
- **Measure:** the length of a line of text, counted in characters.
- **Scale:** a short fixed list of values (sizes, gaps) that you pick from, so you never choose a number from scratch.
- **Token:** a named value from a scale, defined once and reused everywhere.
- **Contrast ratio:** how different two colours are in brightness, from 1:1 (identical) to 21:1 (black on white).
- **Affordance:** how an element's look tells you what you can do with it.
- **State:** how an element looks at a given moment: resting, hovered, focused, pressed, disabled, loading.

## Sources

- [WCAG 2.2](https://www.w3.org/TR/WCAG22/): the contrast ratios, target sizes and text spacing.
- [Nielsen's 10 usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/): feedback, consistency, conventions, error messages.
- [Core Web Vitals](https://web.dev/articles/vitals): the three speed thresholds in rule 11.
- Robert Bringhurst, *The Elements of Typographic Style*: the 45 to 75 character measure.
- Adam Wathan and Steve Schoger, *Refactoring UI*: scales for type and spacing, hierarchy through weight and colour, starting with too much white space.
