# Theory tables — design for review

A theory table teaches **one opening decision**: show the position, give each option a memorable plan, and pair that plan with a short line and an explanation. It complements the existing `opening` layouts, which are better suited to looking up and comparing deep lines. Use a separate theory table for a later decision.

## Proposed source

````markdown
```theory
{[%stats 61 44 68]}
1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6

{[%plan Pin and pressure f6][%tag typical] After Black plays ...e6, the bishop pins the knight to the queen. White can build on the pressure with f4.}
6.Bg5 e6 7.f4

{[%plan Prepare to castle long][%tag typical] The bishop leaves c1 and White keeps the option of a kingside pawn storm.}
6.Be3 e5 7.Nb3

{[%plan Develop and castle short][%tag optional] Be2 clears f1 without committing the bishop to an early attack.}
6.Be2 e5 7.Nb3
```
````

The optional `[%stats …]` comment gives White wins, draws, and Black wins as three nonnegative integer counts. Show `+61 =44 −68 (48%)`: the percentage is White's score, `(White wins + draws / 2) / total`, rounded to a whole percent. Omit the percentage when the total is zero. These are author-supplied counts, not engine evaluations.

A standalone comment containing `[%plan …]` starts a branch. Give it a one-line plan, exactly one `[%tag …]` (`forced`, `typical`, or `optional`), and a short plain-text **why** note in the rest of the comment. Use `forced` for a line the repertoire requires, `typical` for a main response, and `optional` for a secondary choice; the tags are author guidance, not engine verdicts. No table or branch IDs are needed.

Play the shared moves once, then validate each continuation independently from that position using the existing PGN/SAN rules. NAGs, suffix glyphs, and existing directives such as `[%eval]`, `[%cal]`, and `[%csl]` retain their meanings. Use one continuation per branch, ending once the plan is illustrated. The new directives are special only in `theory` fences; missing required fields and illegal moves produce errors that identify the affected branch.

## Reference and print

- **Reference:** Show moves so far and stats, then a diagram at the branch point and one card per branch. Each card has a letter, plan, text tag, figurine move line, and a native collapsible **Why?** note. Assign letters in source order. Put each letter on the destination square of that branch's first move; if branches share a destination, show their letters together rather than overlapping. Cards and diagram use the same labels without relying on colour.
- **Print/PDF:** Show the same position, stats, and letters above a compact indented outline. Print all why-notes and tags as text, even when the notes were collapsed on screen. Keep each branch together where space permits. The outline and diagram must work in greyscale.

No drill mode, scheduling, or saved progress. The HTML theory table needs no JavaScript; the only interaction is expanding a why-note.
