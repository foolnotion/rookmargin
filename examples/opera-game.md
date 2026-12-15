# The Opera Game

**Paul Morphy vs. the Duke of Brunswick and Count Isouard · Paris, 1858**

Morphy’s opponents spend time defending pawns while he brings his pieces into play. Watch the d-file: castling puts his first rook on it, and the second delivers mate.

Click any move, including one in parentheses, to see its position. The two diagrams mark the rook attack and the final combination.

```pgn
[Event "Opera Game"]
[Site "Paris, France"]
[Date "1858.??.??"]
[White "Paul Morphy"]
[Black "Duke of Brunswick & Count Isouard"]
[Result "1-0"]

1. e4 e5 2. Nf3 d6 3. d4 Bg4?!
4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3!
{The queen attacks b7 and backs up the bishop’s attack on f7.}
7... Qe7 8. Nc3!
{Morphy brings out another piece instead of taking on f7, an alternative Löwenthal points out.}
(8. Bxf7+ Qxf7 9. Qxb7 {White has traded a bishop for two pawns and now threatens the rook on a8.})
8... c6 9. Bg5
{The bishop pins the f6-knight to the queen. Black tries to drive the other bishop away.}
9... b5?! 10. Nxb5! cxb5 11. Bxb5+ Nbd7 12. O-O-O!
{Castling brings the a1-rook straight to the open d-file. The knight on d7 is pinned to the king by the bishop on b5. [%diagram][%cal Gd1d7][%csl Yd7][%tip d7 The bishop on b5 pins this knight, and the rook on d1 attacks it.]}
12... Rd8 13. Rxd7! Rxd7 14. Rd1
{The first rook removes the knight and draws Black’s rook to d7. The second rook takes over the file.}
14... Qe6 15. Bxd7+ Nxd7 16. Qb8+!
{The queen gives check from b8. The knight must leave d7 to take it, clearing the rook’s path. [%diagram][%cal Rd7b8,Gd1d8][%tip b8 The queen draws the knight away from the d-file.][%tip d8 The bishop on g5 guards the rook’s mating square.]}
16... Nxb8 17. Rd8# 1-0
```

**Source:** The game score and historical notes are adapted into modern notation from Johann Löwenthal’s [*Morphy’s Games of Chess*, pp. 233–234](https://archive.org/details/morphysgamesofch00morpiala/page/234/mode/2up) (1898 edition). The diagrams and explanatory notes are Rookmargin’s.

[View Markdown source](https://github.com/foolnotion/rookmargin/blob/main/examples/opera-game.md) · [Explore the full feature demo](features.html) · [Rookmargin on GitHub](https://github.com/foolnotion/rookmargin)
