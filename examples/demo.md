# Chess Markdown demo

[Play the annotated Opera Game](https://foolnotion.github.io/rookmargin/) · [View Markdown source](https://github.com/foolnotion/rookmargin/blob/main/examples/demo.md)

Ordinary **Markdown** works as usual, plus chess. Inline moves: {{1.e4 e5 2.Nf3 Nc6 3.Bb5}} is the Ruy Lopez, and
{{1.e4 c5}} is the Sicilian. Annotations: {{12.Nxf7!!}} brilliant, {{9.Bxh7+!}} good, {{14.Qh5!?}} interesting,
{{6...h6?!}} dubious, {{21.Rd1?}} mistake, {{30.Kg2??}} blunder. Evaluations: {{+/=}} {{=}} {{-/+}} {{+-}}.
Promotion {{54.e8=Q+}} and castling {{O-O-O}}. A mini position: {{fen: r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3}}.

Coloured text: [White is better]{green}, [careful here]{crimson}, [highlighted]{black/gold}, [inverted]{white/#335}.

## A full game with variations

```pgn
[Event "Opera Game"]
[Site "Paris FRA"]
[Date "1858.??.??"]
[White "Paul Morphy"]
[Black "Duke of Brunswick & Count Isouard"]
[Result "1-0"]

1. e4 e5 2. Nf3 d6 3. d4 Bg4 {A well known mistake: Black gives up the centre.}
(3... exd4 4. Nxd4 Nf6 5. Nc3 Be7 =) 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3!
Qe7 8. Nc3 c6 9. Bg5 {[%diagram][%cal Gg5f6,Rc4f7][%csl Yd7][%tip f7 The weak point: only the king defends it.][%tip g5 Pins the knight to the queen.]} b5?! {Black cannot hold everything.}
10. Nxb5! cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7! Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7
16. Qb8+!! Nxb8 17. Rd8# 1-0
```

## A lone diagram

```fen
fen: r1bqkb1r/pppp1ppp/2n2n2/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4
arrows: Ge1g1 Rb5c6
highlight: Yd5
caption: Berlin Defence (White to move)
tip: e4 | Hover (or tap) squares for notes. This pawn controls d5 and f5.
tip: Nf6 | Black's knight attacks the e4 pawn.
tip: b5 | The bishop attacks the c6 knight, which is defended by the b7 and d7 pawns.
```

## Styled board: custom colours and theme

```fen
fen: r1bqkb1r/pppp1ppp/2n2n2/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4
theme: green
arrows: orange:e1g1 #9b30ff:f3e5 Rb5c6
highlight: #00bcd4:e4 Yd5
orientation: black
caption: Marks accept CSS colour names and hex colours; boards can be flipped and themed.
tip: e5 | Black's central pawn, currently attacked by the knight.
```

## Opening table

```opening
title: Main lines in the Open Sicilian
boards: yes
ECO | Opening | Moves | Eval
B90 | Najdorf | 1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 | +/=
B70 | Dragon | 1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 | =
B80 | Scheveningen | 1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 e6 | +/=
```

## Compact opening table

Print the shared moves once and compare each continuation with its evaluation.

```opening
layout: compact
title: Open Sicilian, Black's fifth move
B90 | Najdorf | 1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.Bg5 e6 7.f4 | +/=
B70 | Dragon | 1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 | =
B80 | Scheveningen | 1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 e6 6.Be3 Be7 7.f3 | +/=
```

## Grouped opening table

The Najdorf and Dragon split on Black's fifth move. Within the Najdorf, two Poisoned Pawn lines share moves all the way to `9...Qa3`. Branch numbers show which lines are nested; the evaluations are illustrative.

```opening
layout: grouped
title: Deeper lines in the Open Sicilian
B97 | Poisoned Pawn (10.e5) | 1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.Bg5 e6 7.f4 Qb6 8.Qd2 Qxb2 9.Rb1 Qa3 10.e5 dxe5 11.fxe5 Nfd7 | ~
B77 | Dragon (9.Bc4) | 1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.Bc4 Bd7 10.O-O-O Rc8 11.Bb3 Ne5 12.h4 | +/=
B97 | Poisoned Pawn (10.f5) | 1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.Bg5 e6 7.f4 Qb6 8.Qd2 Qxb2 9.Rb1 Qa3 10.f5 Nc6 11.fxe6 fxe6 | ~
B99 | Najdorf (7...Be7) | 1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.Bg5 e6 7.f4 Be7 8.Qf3 Qc7 9.O-O-O Nbd7 10.g4 b5 11.Bxf6 Nxf6 | +/=
B76 | Dragon (9.O-O-O) | 1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.O-O-O d5 10.exd5 Nxd5 11.Nxc6 bxc6 | =
```

## Theory table

One decision after `5...a6` in the Najdorf: where should White develop the bishop? The game counts are illustrative.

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
