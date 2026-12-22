// TMUA auf Testniveau: feste, neu gebaute Aufgaben (keine Altaufgaben) im Stil der zweiten Hälfte eines Papers oder schwerer.
// Jede Antwort und jede falsche Option ist nachgerechnet (Skript außerhalb des Repos, Brute Force oder exakt).
// Stufe 1 und 2 ziehen aus den schweren, Stufe 3 aus allen, Stufe 4 nur aus den schwersten Aufgaben.
(function () {
  const P1 = {
    3: [
      {
        "type": "choice",
        "label": "Paper 1 · Graphen",
        "lang": "en",
        "shuffle": false,
        "md": "For how many integer values of $k$ does the equation\n\n$$\\left|x^2 - 6x + 5\\right| = k$$\n\nhave exactly four distinct real solutions?",
        "options": [
          {
            "md": "$0$",
            "why": "Für $0 < k < 4$ schneidet die Gerade $y = k$ den Graphen viermal; dort liegen ganze Zahlen."
          },
          {
            "md": "$1$",
            "why": "Nicht nur $k = 1$: Jede Höhe zwischen $0$ und dem Gipfel $4$ des umgeklappten Bogens gibt vier Schnittpunkte."
          },
          {
            "md": "$2$",
            "why": "Der umgeklappte Bogen hat seinen Gipfel bei $4$, nicht bei $3$: $k = 1, 2, 3$ zählen."
          },
          {
            "md": "$3$",
            "correct": true
          },
          {
            "md": "$4$",
            "why": "Bei $k = 4$ berührt die Gerade den Gipfel: drei Lösungen, nicht vier."
          },
          {
            "md": "$5$",
            "why": "Für $k \\ge 4$ gibt es höchstens drei Lösungen; der Wert $5$ an der Stelle $x = 0$ spielt keine Rolle."
          },
          {
            "md": "$6$",
            "why": "Zwischen $0$ und $4$ liegen nur drei ganze Zahlen; ab $k = 4$ gibt es höchstens drei Lösungen."
          },
          {
            "md": "infinitely many",
            "why": "Oberhalb des Gipfels $4$ schneidet $y = k$ nur noch die beiden äußeren Äste."
          }
        ],
        "hint": "Skizziere $y = (x-1)(x-5)$, klappe den negativen Teil nach oben und lies die Höhe des Gipfels ab.",
        "explain": "**D.** $x^2 - 6x + 5 = (x-1)(x-5)$ ist zwischen $1$ und $5$ negativ, mit Minimum $-4$ bei $x = 3$. Der Betrag klappt diesen Bogen nach oben, Gipfel $(3, 4)$. Die Gerade $y = k$ trifft den Graphen viermal genau für $0 < k < 4$: zweimal den Bogen, zweimal die äußeren Äste. Ganze Zahlen: $1, 2, 3$."
      },
      {
        "type": "choice",
        "label": "Paper 1 · Logarithmen",
        "lang": "en",
        "shuffle": false,
        "md": "The positive numbers $a$, $b$ and $c$, all greater than $1$, satisfy $\\log_a b = 3$ and $\\log_b c = 2$.\n\nWhat is the value of $\\log_c\\left(a^2 b\\right)$?",
        "options": [
          {
            "md": "$\\dfrac{1}{3}$",
            "why": "Das ist nur $2\\log_c a$; der Beitrag $\\log_c b = \\frac12$ fehlt."
          },
          {
            "md": "$\\dfrac{1}{2}$",
            "why": "Das ist nur $\\log_c b$; der Beitrag $2\\log_c a = \\frac13$ fehlt."
          },
          {
            "md": "$\\dfrac{2}{3}$",
            "why": "Das ist $\\log_c a + \\log_c b = \\frac16 + \\frac12$; der Exponent $2$ von $a$ fehlt."
          },
          {
            "md": "$\\dfrac{5}{6}$",
            "correct": true
          },
          {
            "md": "$1$",
            "why": "Hier wurde $c = a^{3+2} = a^5$ angesetzt. Aus $b = a^3$ und $c = b^2$ folgt $c = a^{3 \\cdot 2} = a^6$."
          },
          {
            "md": "$\\dfrac{7}{6}$",
            "why": "Der Faktor $2$ wurde auf $\\log_c b$ statt auf $\\log_c a$ angewandt: $\\frac16 + 2 \\cdot \\frac12$."
          },
          {
            "md": "$\\dfrac{6}{5}$",
            "why": "Kehrwert: Das ist $\\log_{a^2 b} c$."
          },
          {
            "md": "$5$",
            "why": "Das ist $\\log_a(a^2 b) = 2 + 3$, in der Basis $a$ statt $c$."
          }
        ],
        "hint": "Drücke $b$ und $c$ als Potenzen von $a$ aus.",
        "explain": "**D.** Alles auf eine Basis: Mit $\\ln a = 1$ (Einheit) ist $\\ln b = 3$ und $\\ln c = 2\\ln b = 6$. Dann $\\log_c(a^2b) = \\frac{2\\ln a + \\ln b}{\\ln c} = \\frac{2 + 3}{6} = \\frac56$. Anders: $b = a^3$, $c = b^2 = a^6$, also $a^2 b = a^5 = c^{5/6}$."
      },
      {
        "type": "choice",
        "label": "Paper 1 · Binomialentwicklung",
        "lang": "en",
        "shuffle": false,
        "md": "What is the term independent of $x$ in the expansion of\n\n$$\\left(2x^2 - \\frac{1}{x}\\right)^6 ?$$",
        "options": [
          {
            "md": "$-160$",
            "why": "Das ist der Koeffizient von $x^3$ ($k = 3$), nicht das konstante Glied."
          },
          {
            "md": "$-60$",
            "why": "Das Vorzeichen: $(-1)^4 = +1$."
          },
          {
            "md": "$-12$",
            "why": "Das ist der Koeffizient von $x^{-3}$ ($k = 5$), nicht das konstante Glied."
          },
          {
            "md": "$15$",
            "why": "Der Faktor $2^2$ aus $(2x^2)^2$ fehlt."
          },
          {
            "md": "$20$",
            "why": "Das ist $\\binom63$, der mittlere Binomialkoeffizient; das konstante Glied gehört zu $k = 4$."
          },
          {
            "md": "$60$",
            "correct": true
          },
          {
            "md": "$160$",
            "why": "Das ist der Betrag des Koeffizienten von $x^3$; $k = 3$ gibt nicht das konstante Glied."
          },
          {
            "md": "$240$",
            "why": "Es wurde $2^4$ statt $2^2$ genommen: Der Faktor $2$ gehört zu $x^2$, und $x^2$ kommt nur zweimal vor."
          }
        ],
        "hint": "Schreibe das allgemeine Glied auf und bestimme den Exponenten von $x$ in Abhängigkeit von $k$.",
        "explain": "**F.** Allgemeines Glied: $\\binom6k (2x^2)^{6-k}\\left(-\\frac1x\\right)^k = \\binom6k 2^{6-k}(-1)^k x^{12 - 3k}$. Konstant für $k = 4$: $\\binom64 \\cdot 2^2 \\cdot 1 = 15 \\cdot 4 = 60$."
      },
      {
        "type": "choice",
        "label": "Paper 1 · Trigonometrie",
        "lang": "en",
        "shuffle": false,
        "md": "How many solutions does the equation\n\n$$\\sin^2 x + 3\\cos x = 3$$\n\nhave in the interval $0 \\le x \\le 4\\pi$?",
        "options": [
          {
            "md": "$0$",
            "why": "$\\cos x = 1$ ist lösbar; nur $\\cos x = 2$ fällt weg."
          },
          {
            "md": "$1$",
            "why": "$\\cos x = 1$ gilt nicht nur bei $x = 0$, sondern bei jedem Vielfachen von $2\\pi$."
          },
          {
            "md": "$2$",
            "why": "Beide Randpunkte gehören dazu: $x = 0$ und $x = 4\\pi$, dazu $x = 2\\pi$."
          },
          {
            "md": "$3$",
            "correct": true
          },
          {
            "md": "$4$",
            "why": "Für $\\cos x = 1$ gibt es pro Periode nur eine Lösung, nicht zwei wie bei $\\cos x = c$ mit $|c| < 1$."
          },
          {
            "md": "$5$",
            "why": "Alle Vielfachen von $\\pi$ gezählt; bei $\\pi$ und $3\\pi$ ist $\\cos x = -1$."
          },
          {
            "md": "$6$",
            "why": "Doppelt gezählt: $\\cos x = 1$ hat pro Periode genau eine Lösung, und $\\cos x = 2$ keine."
          },
          {
            "md": "$8$",
            "why": "Zwei Faktoren mit je zwei Lösungen in zwei Perioden: $\\cos x = 2$ ist unmöglich, und $\\cos x = 1$ hat nur eine Lösung pro Periode."
          }
        ],
        "hint": "Ersetze $\\sin^2 x$ und löse die quadratische Gleichung in $\\cos x$.",
        "explain": "**D.** $\\sin^2 x = 1 - \\cos^2 x$ gibt $\\cos^2 x - 3\\cos x + 2 = 0$, also $(\\cos x - 1)(\\cos x - 2) = 0$. $\\cos x = 2$ ist unmöglich, $\\cos x = 1$ gilt für $x = 0, 2\\pi, 4\\pi$: drei Lösungen. **Falle:** bei $\\cos x = 1$ zwei Lösungen pro Periode zählen, oder die Randpunkte vergessen."
      },
      {
        "type": "choice",
        "label": "Paper 1 · Kreise",
        "lang": "en",
        "shuffle": false,
        "md": "The circle $C$ has equation $x^2 + y^2 - 6x + 4y = 12$. A tangent to $C$ is drawn from the point $(10, 2)$ and touches $C$ at $T$.\n\nWhat is the length of the line segment from $(10, 2)$ to $T$?",
        "options": [
          {
            "md": "$\\sqrt{65} - 5$",
            "why": "Das ist der kürzeste Abstand des Punktes vom Kreis, nicht die Tangentenlänge."
          },
          {
            "md": "$5$",
            "why": "Das ist der Radius, nicht die Tangentenlänge."
          },
          {
            "md": "$2\\sqrt{10}$",
            "correct": true
          },
          {
            "md": "$\\sqrt{53}$",
            "why": "Als Radius wurde $\\sqrt{12}$ genommen; der Radius ist $\\sqrt{9 + 4 + 12} = 5$."
          },
          {
            "md": "$\\sqrt{65}$",
            "why": "Das ist der Abstand zum Mittelpunkt, nicht die Tangentenlänge."
          },
          {
            "md": "$\\sqrt{90}$",
            "why": "Pythagoras falsch herum: Die Tangentenlänge ist eine Kathete, $d^2 - r^2$, nicht $d^2 + r^2$."
          },
          {
            "md": "$12$",
            "why": "Mittelpunkt mit falschen Vorzeichen $(-3, 2)$: Der Mittelpunkt ist $(3, -2)$."
          },
          {
            "md": "$\\sqrt{65} + 5$",
            "why": "Das ist der Abstand zum fernsten Punkt des Kreises."
          }
        ],
        "hint": "Radius zum Berührpunkt und Tangente stehen senkrecht aufeinander.",
        "explain": "**C.** Quadratisch ergänzen: $(x - 3)^2 + (y + 2)^2 = 25$, Mittelpunkt $(3, -2)$, Radius $5$. Abstand zum Punkt: $d^2 = 7^2 + 4^2 = 65$. Der Radius zum Berührpunkt steht senkrecht auf der Tangente, also $|PT|^2 = d^2 - r^2 = 40$ und $|PT| = 2\\sqrt{10}$."
      },
      {
        "type": "choice",
        "label": "Paper 1 · Statistik",
        "lang": "en",
        "shuffle": false,
        "md": "A set of $10$ numbers has mean $8$ and standard deviation $2$. Two more numbers, each equal to $8$, are added to the set.\n\nWhat is the standard deviation of the new set of $12$ numbers?",
        "options": [
          {
            "md": "$\\sqrt{\\dfrac{8}{3}}$",
            "why": "Es wurden $8$ statt $10$ Quadrate gezählt."
          },
          {
            "md": "$\\dfrac{5}{3}$",
            "why": "Das ist $2 \\cdot \\frac{10}{12}$: Skaliert wird die Varianz, nicht die Standardabweichung."
          },
          {
            "md": "$\\sqrt{\\dfrac{10}{3}}$",
            "correct": true
          },
          {
            "md": "$\\sqrt{\\dfrac{40}{11}}$",
            "why": "Durch $n - 1 = 11$ geteilt. Die Standardabweichung $2$ ist mit Nenner $n$ gegeben, also bleibt es beim Nenner $12$."
          },
          {
            "md": "$2$",
            "why": "Die Abweichungen bleiben gleich, aber sie verteilen sich auf mehr Werte: Die Standardabweichung sinkt."
          },
          {
            "md": "$\\dfrac{12}{5}$",
            "why": "Das ist $2 \\cdot \\frac{12}{10}$: Zusätzliche Werte genau am Mittelwert machen die Streuung kleiner, nicht größer."
          },
          {
            "md": "$\\dfrac{10}{3}$",
            "why": "Das ist die Varianz; die Standardabweichung ist ihre Wurzel."
          },
          {
            "md": "$4$",
            "why": "Das ist die alte Varianz."
          }
        ],
        "hint": "Was passiert mit dem Mittelwert, und was mit der Summe der quadrierten Abweichungen?",
        "explain": "**C.** Der Mittelwert bleibt $8$. Die Summe der quadrierten Abweichungen ist $10 \\cdot 2^2 = 40$, die beiden neuen Werte tragen $0$ bei. Neue Varianz $\\frac{40}{12} = \\frac{10}{3}$, Standardabweichung $\\sqrt{\\frac{10}{3}}$."
      }
    ],
    4: [
      {
        "type": "choice",
        "label": "Paper 1 · Wahrscheinlichkeit",
        "lang": "en",
        "shuffle": false,
        "md": "Two fair six-sided dice are thrown. Given that the sum of the two scores is even, what is the probability that the product of the two scores is a multiple of $6$?",
        "options": [
          {
            "md": "$\\dfrac{5}{36}$",
            "why": "Das ist die Wahrscheinlichkeit von »Summe gerade und Produkt Vielfaches von 6«; es fehlt die Division durch $P(\\text{Summe gerade}) = \\frac12$."
          },
          {
            "md": "$\\dfrac{1}{6}$",
            "why": "$3$ von $18$: $(6, 2)$ und $(2, 6)$ sind verschiedene Ergebnisse, ebenso $(6, 4)$ und $(4, 6)$."
          },
          {
            "md": "$\\dfrac{2}{9}$",
            "why": "$4$ von $18$: Eines der Paare $(6, 2)$, $(6, 4)$, $(6, 6)$, $(2, 6)$, $(4, 6)$ fehlt."
          },
          {
            "md": "$\\dfrac{5}{18}$",
            "correct": true
          },
          {
            "md": "$\\dfrac{1}{3}$",
            "why": "$6$ von $18$: Das Paar $(6, 6)$ wurde doppelt gezählt. Es gibt nur $5$ passende Paare."
          },
          {
            "md": "$\\dfrac{5}{12}$",
            "why": "Das ist die Wahrscheinlichkeit ohne die Bedingung: $15$ von $36$."
          },
          {
            "md": "$\\dfrac{1}{2}$",
            "why": "Alle $9$ Paare aus geraden Zahlen gezählt. Es fehlt der Faktor $3$: $(2, 4)$ gibt $8$."
          },
          {
            "md": "$\\dfrac{5}{9}$",
            "why": "$5$ von $9$: Zur Bedingung »Summe gerade« gehören auch die neun Paare aus ungeraden Zahlen."
          }
        ],
        "hint": "Eine gerade Summe heißt: beide Würfel gerade oder beide ungerade. Untersuche die beiden Fälle getrennt.",
        "explain": "**D.** Gerade Summe: beide gerade ($9$ Paare) oder beide ungerade ($9$ Paare), zusammen $18$. Bei beiden ungerade ist das Produkt ungerade. Bei beiden gerade aus $\\{2, 4, 6\\}$ braucht man eine $6$ für den Faktor $3$: $(6,2), (6,4), (6,6), (2,6), (4,6)$, also $5$ Paare. Ergebnis $\\frac{5}{18}$."
      },
      {
        "type": "choice",
        "label": "Paper 1 · Graphen",
        "lang": "en",
        "shuffle": false,
        "md": "How many real solutions does the equation\n\n$$\\sin(\\pi x) = \\frac{x}{10}$$\n\nhave?",
        "options": [
          {
            "md": "$9$",
            "why": "Das sind nur die positiven Lösungen. Die Gleichung ist symmetrisch, dazu kommen $9$ negative und $x = 0$."
          },
          {
            "md": "$10$",
            "why": "Nur $x \\ge 0$ gezählt; mit $x$ ist auch $-x$ Lösung."
          },
          {
            "md": "$11$",
            "why": "Nur ein Schnitt pro Bogen. Die flache Gerade schneidet jeden Bogen auf $[2,3], [4,5], [6,7], [8,9]$ zweimal."
          },
          {
            "md": "$15$",
            "why": "Der Bogen auf $[8, 9]$ fehlt: Dort ist die Gerade höchstens $0{,}9$, also unter dem Gipfel $1$."
          },
          {
            "md": "$18$",
            "why": "Die Lösung $x = 0$ fehlt."
          },
          {
            "md": "$19$",
            "correct": true
          },
          {
            "md": "$21$",
            "why": "Auf $[0, 1]$ gibt es nur einen Schnitt im Inneren; der zweite ist $x = 0$ selbst und darf nicht doppelt zählen."
          },
          {
            "md": "$23$",
            "why": "Der Bogen auf $[10, 11]$ zählt nicht: Dort ist $\\frac{x}{10} \\ge 1$, und der Gipfel $1$ liegt bei $x = 10{,}5$ unter der Geraden."
          }
        ],
        "hint": "Die Gleichung ist symmetrisch: Mit $x$ ist auch $-x$ Lösung. Zähle für $x > 0$ die Schnitte mit jedem Bogen über der Achse.",
        "explain": "**F.** Lösungen gibt es nur für $|x| < 10$, weil der Sinus zwischen $-1$ und $1$ bleibt. Für $x > 0$ ist die Gerade positiv; Schnitte gibt es nur dort, wo $\\sin(\\pi x) > 0$ ist, also auf den Bögen $[0,1], [2,3], [4,5], [6,7], [8,9]$. Auf $[0, 1]$ startet der Sinus steiler als die Gerade ($\\pi > \\frac{1}{10}$) und endet darunter: ein Schnitt im Inneren. Auf jedem der vier anderen Bögen liegt die Gerade an den Rändern über dem Sinus und unter dem Gipfel $1$: je zwei Schnitte. Für $x > 0$ also $1 + 4 \\cdot 2 = 9$. Beide Seiten sind ungerade Funktionen, also gibt es auch $9$ negative Lösungen, dazu $x = 0$: zusammen $19$."
      },
      {
        "type": "choice",
        "label": "Paper 1 · Algebra",
        "lang": "en",
        "shuffle": false,
        "md": "What is the minimum value of\n\n$$x^2 + \\frac{1}{x^2} - 2\\left(x + \\frac{1}{x}\\right)$$\n\nfor $x > 0$?",
        "options": [
          {
            "md": "$-5$",
            "why": "Vom Scheitelwert $-3$ wurde die $2$ noch einmal abgezogen; außerdem ist der Scheitel gar nicht erreichbar."
          },
          {
            "md": "$-4$",
            "why": "Das ist nur der Teil $-2\\left(x + \\frac1x\\right)$ bei $x = 1$; dazu kommt $x^2 + \\frac{1}{x^2} = 2$."
          },
          {
            "md": "$-3$",
            "why": "Das ist das Minimum von $(t - 1)^2 - 3$ über alle $t$. Aber $t = x + \\frac1x \\ge 2$, der Wert $t = 1$ ist nicht erreichbar."
          },
          {
            "md": "$-2$",
            "correct": true
          },
          {
            "md": "$-1$",
            "why": "Das ist $t^2 - 2t$ bei $t = 1$, mit zwei Fehlern zugleich: $t \\ge 2$ und die $-2$ fehlt."
          },
          {
            "md": "$0$",
            "why": "Das ist $t^2 - 2t$ bei $t = 2$; die $-2$ aus $x^2 + \\frac{1}{x^2} = t^2 - 2$ fehlt."
          },
          {
            "md": "$1$",
            "why": "Das ist der Wert bei $x + \\frac1x = 3$; bei $x + \\frac1x = 2$ wird es kleiner."
          },
          {
            "md": "$2$",
            "why": "Das ist nur das Minimum von $x^2 + \\frac{1}{x^2}$."
          }
        ],
        "hint": "Setze $t = x + \\frac1x$. Welche Werte kann $t$ für $x > 0$ annehmen?",
        "explain": "**D.** Mit $t = x + \\frac1x$ ist $x^2 + \\frac{1}{x^2} = t^2 - 2$, der Ausdruck also $t^2 - 2t - 2 = (t - 1)^2 - 3$. Für $x > 0$ ist $t \\ge 2$ (AM-GM), und auf $t \\ge 2$ wächst $(t-1)^2 - 3$. Minimum bei $t = 2$, also $x = 1$: $1 - 3 = -2$. **Falle:** den Scheitel $t = 1$ nehmen, der gar nicht erreichbar ist."
      },
      {
        "type": "choice",
        "label": "Paper 1 · Zahlen",
        "lang": "en",
        "shuffle": false,
        "md": "What is the sum of all integers $n$ with $1 \\le n \\le 100$ for which $n^2 + n + 1$ is divisible by $7$?",
        "options": [
          {
            "md": "$693$",
            "why": "Das ist nur die Summe der $n \\equiv 4 \\pmod 7$."
          },
          {
            "md": "$735$",
            "why": "Das ist die Summe der Vielfachen von $7$ bis $98$; bei ihnen lässt $n^2 + n + 1$ den Rest $1$."
          },
          {
            "md": "$765$",
            "why": "Das ist nur die Summe der $n \\equiv 2 \\pmod 7$."
          },
          {
            "md": "$1358$",
            "why": "Das letzte Glied $100$ der Reihe $2, 9, \\dots$ fehlt."
          },
          {
            "md": "$1363$",
            "why": "Das letzte Glied $95$ der Reihe $4, 11, \\dots$ fehlt."
          },
          {
            "md": "$1458$",
            "correct": true
          },
          {
            "md": "$1560$",
            "why": "Die Reihe $4, 11, \\dots$ wurde bis $102$ geführt, also über $100$ hinaus."
          },
          {
            "md": "$3592$",
            "why": "Das ist die Summe aller übrigen Zahlen von $1$ bis $100$."
          }
        ],
        "hint": "Prüfe nur die sieben Reste $0$ bis $6$, dann summiere zwei arithmetische Folgen.",
        "explain": "**F.** Nur der Rest von $n$ bei Division durch $7$ zählt. Probieren der Reste $0$ bis $6$: $n^2 + n + 1 \\equiv 0$ genau für $n \\equiv 2$ ($4 + 2 + 1 = 7$) und $n \\equiv 4$ ($16 + 4 + 1 = 21$). $n \\equiv 2$: $2, 9, \\dots, 100$, $15$ Glieder, Summe $\\frac{15 \\cdot 102}{2} = 765$. $n \\equiv 4$: $4, 11, \\dots, 95$, $14$ Glieder, Summe $7 \\cdot 99 = 693$. Zusammen $1458$."
      },
      {
        "type": "choice",
        "label": "Paper 1 · Integrale",
        "lang": "en",
        "shuffle": false,
        "md": "Evaluate\n\n$$\\int_0^{\\pi} \\left|\\sin x - \\cos x\\right| \\mathrm{d}x .$$",
        "options": [
          {
            "md": "$\\sqrt2 - 1$",
            "why": "Nur der Teil von $0$ bis $\\frac\\pi4$; dazu kommt $1 + \\sqrt2$ von $\\frac\\pi4$ bis $\\pi$."
          },
          {
            "md": "$\\sqrt2$",
            "why": "Das ist die Amplitude von $\\sin x - \\cos x$, nicht die Fläche."
          },
          {
            "md": "$2$",
            "why": "Der Betrag wurde vergessen: $\\int_0^\\pi (\\sin x - \\cos x)\\,\\mathrm dx = 2$."
          },
          {
            "md": "$1 + \\sqrt2$",
            "why": "Nur der Teil von $\\frac\\pi4$ bis $\\pi$; dazu kommt $\\sqrt2 - 1$ von $0$ bis $\\frac\\pi4$."
          },
          {
            "md": "$2\\sqrt2$",
            "correct": true
          },
          {
            "md": "$4$",
            "why": "Das ist $\\int_0^\\pi (|\\sin x| + |\\cos x|)\\,\\mathrm dx$. Der Betrag einer Differenz ist nicht die Summe der Beträge."
          },
          {
            "md": "$\\pi\\sqrt2$",
            "why": "Amplitude mal Intervalllänge. Ein Sinusbogen der Höhe $\\sqrt2$ hat die Fläche $2\\sqrt2$, nicht $\\pi\\sqrt2$."
          },
          {
            "md": "$4\\sqrt2$",
            "why": "Das ist das Integral über eine ganze Periode, von $0$ bis $2\\pi$."
          }
        ],
        "hint": "Wo wechselt $\\sin x - \\cos x$ das Vorzeichen? Oder schreibe es als ein einziger Sinus.",
        "explain": "**E.** $\\sin x - \\cos x$ wechselt in $[0, \\pi]$ nur bei $x = \\frac\\pi4$ das Vorzeichen. $\\int_0^{\\pi/4}(\\cos x - \\sin x)\\,\\mathrm dx = [\\sin x + \\cos x]_0^{\\pi/4} = \\sqrt2 - 1$ und $\\int_{\\pi/4}^{\\pi}(\\sin x - \\cos x)\\,\\mathrm dx = [-\\cos x - \\sin x]_{\\pi/4}^{\\pi} = 1 + \\sqrt2$. Zusammen $2\\sqrt2$. **Schnell:** $\\sin x - \\cos x = \\sqrt2\\sin\\left(x - \\frac\\pi4\\right)$; das Integral des Betrags über ein Stück der Länge $\\pi$ ist immer $\\sqrt2 \\cdot 2$."
      },
      {
        "type": "choice",
        "label": "Paper 1 · Kreise",
        "lang": "en",
        "shuffle": false,
        "md": "Find the complete set of values of $m$ for which the line $y = mx$ meets the circle $(x - 4)^2 + y^2 = 4$ at two distinct points.",
        "options": [
          {
            "md": "$|m| < \\dfrac12$",
            "why": "Das ist der Sinus des Winkels zwischen Gerade und $x$-Achse ($\\frac{2}{4}$); die Steigung ist der Tangens, $\\tan 30^\\circ = \\frac{1}{\\sqrt3}$."
          },
          {
            "md": "$|m| < \\dfrac{1}{\\sqrt3}$",
            "correct": true
          },
          {
            "md": "$|m| \\le \\dfrac{1}{\\sqrt3}$",
            "why": "Bei $|m| = \\frac{1}{\\sqrt3}$ ist die Gerade Tangente: ein Punkt, nicht zwei."
          },
          {
            "md": "$|m| > \\dfrac{1}{\\sqrt3}$",
            "why": "Ungleichung falsch herum: Steile Geraden durch den Ursprung verfehlen den Kreis."
          },
          {
            "md": "$|m| < \\sqrt3$",
            "why": "Das ist $\\tan 60^\\circ$: Der Winkel wurde am falschen Eckpunkt des rechtwinkligen Dreiecks abgelesen."
          },
          {
            "md": "$|m| < \\dfrac13$",
            "why": "Das ist $m^2 < \\frac19$; aus $64 - 48(1 + m^2) > 0$ folgt $m^2 < \\frac13$."
          },
          {
            "md": "$|m| < 1$",
            "why": "Bei $m = 0{,}9$ ist $64 - 48(1 + m^2) < 0$: Die Gerade verfehlt den Kreis."
          },
          {
            "md": "$0 < m < \\dfrac{1}{\\sqrt3}$",
            "why": "Auch Geraden mit negativer Steigung und die $x$-Achse selbst treffen den Kreis; er liegt symmetrisch zur $x$-Achse."
          }
        ],
        "hint": "Setze $y = mx$ ein und verlange eine positive Diskriminante.",
        "explain": "**B.** Einsetzen: $(x - 4)^2 + m^2x^2 = 4$, also $(1 + m^2)x^2 - 8x + 12 = 0$. Zwei verschiedene Schnittpunkte genau dann, wenn $64 - 48(1 + m^2) > 0$, also $m^2 < \\frac13$. **Geometrisch:** Die Grenzlage ist die Tangente; Abstand Mittelpunkt–Ursprung $4$, Radius $2$, also $\\sin\\theta = \\frac12$, $\\theta = 30^\\circ$, $m = \\tan 30^\\circ = \\frac{1}{\\sqrt3}$."
      }
    ],
  };
  const P2 = {
    3: [
      {
        "type": "choice",
        "label": "Paper 2 · Gegenbeispiel",
        "lang": "en",
        "shuffle": false,
        "md": "Consider the statement:\n\n*if $n^2$ is a multiple of $12$, then $n$ is a multiple of $12$.*\n\nWhich of the following values of $n$ is a counterexample to the statement?",
        "options": [
          {
            "md": "$n = 2$",
            "why": "$2^2 = 4$ ist kein Vielfaches von $12$; die Voraussetzung gilt nicht."
          },
          {
            "md": "$n = 3$",
            "why": "$3^2 = 9$ ist kein Vielfaches von $12$; die Voraussetzung gilt nicht."
          },
          {
            "md": "$n = 4$",
            "why": "$4^2 = 16$ ist kein Vielfaches von $12$; die Voraussetzung gilt nicht."
          },
          {
            "md": "$n = 6$",
            "correct": true
          },
          {
            "md": "$n = 12$",
            "why": "$12$ ist selbst ein Vielfaches von $12$; die Folgerung gilt."
          },
          {
            "md": "$n = 24$",
            "why": "$24$ ist selbst ein Vielfaches von $12$; die Folgerung gilt."
          },
          {
            "md": "$n = 36$",
            "why": "$36$ ist selbst ein Vielfaches von $12$; die Folgerung gilt."
          },
          {
            "md": "$n = 144$",
            "why": "$144$ ist selbst ein Vielfaches von $12$; die Folgerung gilt."
          }
        ],
        "hint": "Ein Gegenbeispiel erfüllt die Voraussetzung und verletzt die Folgerung.",
        "explain": "**D.** Ein Gegenbeispiel braucht wahre Voraussetzung und falsche Folgerung. $n = 6$: $36 = 3 \\cdot 12$, aber $6$ ist kein Vielfaches von $12$. Allgemein: $12 \\mid n^2$ heißt $2 \\mid n$ und $3 \\mid n$, also nur $6 \\mid n$. **Falle:** Werte wählen, bei denen schon die Voraussetzung falsch ist."
      },
      {
        "type": "choice",
        "label": "Paper 2 · Fehler im Beweis",
        "lang": "en",
        "shuffle": false,
        "md": "Here is an attempted proof of the claim: *for all non-zero real numbers $a$ and $b$, if $a < b$ then $\\frac1a > \\frac1b$.*\n\n**I**  Suppose $a < b$.\n\n**II**  Then $b - a > 0$.\n\n**III**  Dividing both sides by $ab$ gives $\\dfrac{b - a}{ab} > 0$.\n\n**IV**  So $\\dfrac1a - \\dfrac1b > 0$.\n\n**V**  Hence $\\dfrac1a > \\dfrac1b$.\n\nWhich of the following best describes the claim and the proof?",
        "options": [
          {
            "md": "The claim is true and the proof is correct.",
            "why": "$a = -1$, $b = 1$: $a < b$, aber $\\frac1a = -1 < 1 = \\frac1b$."
          },
          {
            "md": "The claim is true, but the proof has an error in line III.",
            "why": "Die Behauptung ist falsch, siehe $a = -1$, $b = 1$."
          },
          {
            "md": "The claim is false, and the first error in the proof is in line I.",
            "why": "Zeile I ist die Voraussetzung der Behauptung; sie anzunehmen ist kein Fehler."
          },
          {
            "md": "The claim is false, and the first error in the proof is in line II.",
            "why": "$a < b$ heißt genau $b - a > 0$."
          },
          {
            "md": "The claim is false, and the first error in the proof is in line III.",
            "correct": true
          },
          {
            "md": "The claim is false, and the first error in the proof is in line IV.",
            "why": "$\\frac{b - a}{ab} = \\frac{b}{ab} - \\frac{a}{ab} = \\frac1a - \\frac1b$ ist richtig umgeformt."
          },
          {
            "md": "The claim is false, and the first error in the proof is in line V.",
            "why": "Aus $\\frac1a - \\frac1b > 0$ folgt $\\frac1a > \\frac1b$ ohne Bedingung."
          },
          {
            "md": "The claim is false, but every line of the proof is correct.",
            "why": "Aus richtigen Schritten folgt nur Richtiges. Weil die Behauptung falsch ist, muss eine Zeile falsch sein."
          }
        ],
        "hint": "Teste die Behauptung mit einer negativen und einer positiven Zahl. Wo im Beweis spielt das Vorzeichen eine Rolle?",
        "explain": "**E.** Die Behauptung gilt nur, wenn $a$ und $b$ dasselbe Vorzeichen haben: $a = -1$, $b = 1$ widerlegt sie. Im Beweis wird in III durch $ab$ geteilt, ohne zu wissen, dass $ab > 0$ ist; bei $ab < 0$ dreht sich das Zeichen. Alle anderen Zeilen sind richtig."
      },
      {
        "type": "choice",
        "label": "Paper 2 · Gegenbeispiel",
        "lang": "en",
        "shuffle": false,
        "md": "Consider the statement: *if $n$ is prime, then $2^n - 1$ is prime.*\n\nWhich of the following values of $n$ is a counterexample?",
        "options": [
          {
            "md": "$n = 2$",
            "why": "$2^{2} - 1 = 3$ ist prim."
          },
          {
            "md": "$n = 3$",
            "why": "$2^{3} - 1 = 7$ ist prim."
          },
          {
            "md": "$n = 5$",
            "why": "$2^{5} - 1 = 31$ ist prim."
          },
          {
            "md": "$n = 7$",
            "why": "$2^{7} - 1 = 127$ ist prim."
          },
          {
            "md": "$n = 11$",
            "correct": true
          },
          {
            "md": "$n = 13$",
            "why": "$2^{13} - 1 = 8191$ ist prim."
          },
          {
            "md": "$n = 17$",
            "why": "$2^{17} - 1 = 131071$ ist prim."
          },
          {
            "md": "$n = 19$",
            "why": "$2^{19} - 1 = 524287$ ist prim."
          }
        ],
        "hint": "Teiler von $2^p - 1$ haben die Form $2kp + 1$. Probiere beim größten in Frage kommenden kleinen Exponenten.",
        "explain": "**E.** $2^{11} - 1 = 2047 = 23 \\cdot 89$. Für $2, 3, 5, 7, 13, 17, 19$ sind $3, 7, 31, 127, 8191, 131071, 524287$ prim (Mersenne-Primzahlen). **Prüfen ohne Rechner:** Ein Teiler $q$ von $2^p - 1$ hat die Form $q = 2kp + 1$; für $p = 11$ ist $q = 23$ der erste Kandidat, und $2^{11} = 2048 = 89 \\cdot 23 + 1$."
      },
      {
        "type": "choice",
        "label": "Paper 2 · Implikationen",
        "lang": "en",
        "shuffle": false,
        "md": "Which of the following statements is/are true for all real numbers $x$ and $y$?\n\n**I**  If $x$ is irrational, then $x^2$ is irrational.\n\n**II**  If $x^2$ is irrational, then $x$ is irrational.\n\n**III**  If $x$ and $y$ are both irrational, then $x + y$ is irrational.",
        "options": [
          {
            "md": "none of them",
            "why": "II gilt: Kontraposition: Ist $x$ rational, dann auch $x^2$."
          },
          {
            "md": "I only",
            "why": "I ist falsch: $x = \\sqrt2$: $x^2 = 2$. II gilt: Kontraposition: Ist $x$ rational, dann auch $x^2$."
          },
          {
            "md": "II only",
            "correct": true
          },
          {
            "md": "III only",
            "why": "II gilt: Kontraposition: Ist $x$ rational, dann auch $x^2$. III ist falsch: $x = \\sqrt2$, $y = -\\sqrt2$: $x + y = 0$."
          },
          {
            "md": "I and II only",
            "why": "I ist falsch: $x = \\sqrt2$: $x^2 = 2$."
          },
          {
            "md": "I and III only",
            "why": "I ist falsch: $x = \\sqrt2$: $x^2 = 2$. II gilt: Kontraposition: Ist $x$ rational, dann auch $x^2$. III ist falsch: $x = \\sqrt2$, $y = -\\sqrt2$: $x + y = 0$."
          },
          {
            "md": "II and III only",
            "why": "III ist falsch: $x = \\sqrt2$, $y = -\\sqrt2$: $x + y = 0$."
          },
          {
            "md": "I, II and III",
            "why": "I ist falsch: $x = \\sqrt2$: $x^2 = 2$. III ist falsch: $x = \\sqrt2$, $y = -\\sqrt2$: $x + y = 0$."
          }
        ],
        "hint": "Bei II hilft die Kontraposition; bei I und III ein bekanntes irrationales Beispiel.",
        "explain": "**C.** Nur II, am leichtesten über die Kontraposition: »$x$ rational ⇒ $x^2$ rational« ist offensichtlich. I und III kippen mit $\\sqrt2$."
      },
      {
        "type": "choice",
        "label": "Paper 2 · Verneinung",
        "lang": "en",
        "shuffle": false,
        "md": "A sequence $a_1, a_2, a_3, \\dots$ of real numbers has the property $P$:\n\n*for every $\\varepsilon > 0$, there is a positive integer $N$ such that $|a_n| < \\varepsilon$ for all $n > N$.*\n\nWhich of the following is the negation of $P$?",
        "options": [
          {
            "md": "For every $\\varepsilon > 0$, there is a positive integer $N$ such that $|a_n| \\ge \\varepsilon$ for all $n > N$.",
            "why": "Die Quantoren »für jedes« und »es gibt« wurden nicht vertauscht; nur die innere Ungleichung ist verneint."
          },
          {
            "md": "There is an $\\varepsilon > 0$ such that, for every positive integer $N$, $|a_n| \\ge \\varepsilon$ for all $n > N$.",
            "why": "Zu stark: Das innerste »für alle $n$« wird bei der Verneinung zu »es gibt ein $n$«."
          },
          {
            "md": "There is an $\\varepsilon > 0$ such that, for every positive integer $N$, there is some $n > N$ with $|a_n| \\ge \\varepsilon$.",
            "correct": true
          },
          {
            "md": "There is an $\\varepsilon \\le 0$ such that, for every positive integer $N$, there is some $n > N$ with $|a_n| \\ge \\varepsilon$.",
            "why": "Die Bereichsangabe $\\varepsilon > 0$ wird nicht verneint; sie gehört zum Quantor."
          },
          {
            "md": "For every $\\varepsilon > 0$ and every positive integer $N$, there is some $n > N$ with $|a_n| \\ge \\varepsilon$.",
            "why": "Das äußere »für jedes $\\varepsilon$« muss zu »es gibt ein $\\varepsilon$« werden."
          },
          {
            "md": "There is an $\\varepsilon > 0$ and a positive integer $N$ such that $|a_n| \\ge \\varepsilon$ for some $n > N$.",
            "why": "Das mittlere »es gibt ein $N$« muss zu »für jedes $N$« werden."
          },
          {
            "md": "There is an $\\varepsilon > 0$ such that, for every positive integer $N$, there is some $n \\le N$ with $|a_n| \\ge \\varepsilon$.",
            "why": "Die Bereichsangabe $n > N$ wird nicht verneint; sie gehört zum Quantor für $n$."
          },
          {
            "md": "For every positive integer $N$, there is an $\\varepsilon > 0$ such that $|a_n| \\ge \\varepsilon$ for some $n > N$.",
            "why": "Die Reihenfolge der Quantoren ist vertauscht, $\\varepsilon$ darf hier von $N$ abhängen. Das gilt auch für $a_n = \\frac1n$, obwohl diese Folge $P$ erfüllt."
          }
        ],
        "hint": "Gehe von außen nach innen: Jeder Quantor wird getauscht, die Bedingung $\\varepsilon > 0$ bleibt, nur das Innerste wird verneint.",
        "explain": "**C.** Verneinen heißt: jeden Quantor tauschen (für jedes ↔ es gibt), Bereichsangaben wie $\\varepsilon > 0$ behalten, die innerste Aussage verneinen ($|a_n| < \\varepsilon$ wird $|a_n| \\ge \\varepsilon$). Also: Es gibt $\\varepsilon > 0$, sodass für jedes $N$ ein $n > N$ mit $|a_n| \\ge \\varepsilon$ existiert. Das ist die Aussage »$a_n$ konvergiert nicht gegen $0$«."
      },
      {
        "type": "choice",
        "label": "Paper 2 · Bedingungen",
        "lang": "en",
        "shuffle": false,
        "md": "Which of the following conditions is/are **sufficient** for the positive integer $n$ to be a perfect square?\n\n**I**  The last digit of $n$ is $9$.\n\n**II**  $n$ leaves remainder $1$ when divided by $8$.\n\n**III**  The sum of the digits of $n$ is $9$.",
        "options": [
          {
            "md": "none of them",
            "correct": true
          },
          {
            "md": "I only",
            "why": "I ist falsch: $n = 19$ ist keine Quadratzahl."
          },
          {
            "md": "II only",
            "why": "II ist falsch: $n = 17$ ist keine Quadratzahl."
          },
          {
            "md": "III only",
            "why": "III ist falsch: $n = 18$ ist keine Quadratzahl."
          },
          {
            "md": "I and II only",
            "why": "I ist falsch: $n = 19$ ist keine Quadratzahl. II ist falsch: $n = 17$ ist keine Quadratzahl."
          },
          {
            "md": "I and III only",
            "why": "I ist falsch: $n = 19$ ist keine Quadratzahl. III ist falsch: $n = 18$ ist keine Quadratzahl."
          },
          {
            "md": "II and III only",
            "why": "II ist falsch: $n = 17$ ist keine Quadratzahl. III ist falsch: $n = 18$ ist keine Quadratzahl."
          },
          {
            "md": "I, II and III",
            "why": "I ist falsch: $n = 19$ ist keine Quadratzahl. II ist falsch: $n = 17$ ist keine Quadratzahl. III ist falsch: $n = 18$ ist keine Quadratzahl."
          }
        ],
        "hint": "Hinreichend heißt: Jede Zahl mit der Eigenschaft ist eine Quadratzahl. Suche je eine kleine Zahl mit der Eigenschaft.",
        "explain": "**A.** Keine. Alle drei Eigenschaften haben viele Quadratzahlen ($9$, $49$, $81$ …), aber das macht sie höchstens zu Hinweisen, nicht zu hinreichenden Bedingungen. Je ein kleines Gegenbeispiel genügt: $19$, $17$, $18$. **Falle:** »Alle ungeraden Quadrate lassen Rest $1$ bei Division durch $8$« mit der Umkehrung verwechseln."
      },
      {
        "type": "choice",
        "label": "Paper 2 · Notwendig und hinreichend",
        "lang": "en",
        "shuffle": false,
        "md": "For real numbers $x$ and $y$, let $P$ be the statement *$x + y > 2$* and let $Q$ be the statement *$x > 1$ or $y > 1$*.\n\nWhich of the following is/are true?\n\n**I**  $P$ is necessary for $Q$.\n\n**II**  $P$ is sufficient for $Q$.\n\n**III**  If $x \\le 1$ and $y \\le 1$, then $x + y \\le 2$.",
        "options": [
          {
            "md": "none of them",
            "why": "II gilt: $P \\Rightarrow Q$: Wären beide höchstens $1$, wäre die Summe höchstens $2$. III gilt: Das ist die Kontraposition von $P \\Rightarrow Q$ und damit genauso wahr."
          },
          {
            "md": "I only",
            "why": "I ist falsch: $x = 2$, $y = -5$: $Q$ gilt, $P$ nicht. »$P$ notwendig für $Q$« hieße $Q \\Rightarrow P$. II gilt: $P \\Rightarrow Q$: Wären beide höchstens $1$, wäre die Summe höchstens $2$. III gilt: Das ist die Kontraposition von $P \\Rightarrow Q$ und damit genauso wahr."
          },
          {
            "md": "II only",
            "why": "III gilt: Das ist die Kontraposition von $P \\Rightarrow Q$ und damit genauso wahr."
          },
          {
            "md": "III only",
            "why": "II gilt: $P \\Rightarrow Q$: Wären beide höchstens $1$, wäre die Summe höchstens $2$."
          },
          {
            "md": "I and II only",
            "why": "I ist falsch: $x = 2$, $y = -5$: $Q$ gilt, $P$ nicht. »$P$ notwendig für $Q$« hieße $Q \\Rightarrow P$. III gilt: Das ist die Kontraposition von $P \\Rightarrow Q$ und damit genauso wahr."
          },
          {
            "md": "I and III only",
            "why": "I ist falsch: $x = 2$, $y = -5$: $Q$ gilt, $P$ nicht. »$P$ notwendig für $Q$« hieße $Q \\Rightarrow P$. II gilt: $P \\Rightarrow Q$: Wären beide höchstens $1$, wäre die Summe höchstens $2$."
          },
          {
            "md": "II and III only",
            "correct": true
          },
          {
            "md": "I, II and III",
            "why": "I ist falsch: $x = 2$, $y = -5$: $Q$ gilt, $P$ nicht. »$P$ notwendig für $Q$« hieße $Q \\Rightarrow P$."
          }
        ],
        "hint": "Übersetze »notwendig« und »hinreichend« in Pfeile. Die Kontraposition von »$x + y > 2 \\Rightarrow$ …« ist leichter zu prüfen.",
        "explain": "**G.** II und III. $P \\Rightarrow Q$ zeigt man am schnellsten über die Kontraposition III. Die Umkehrung $Q \\Rightarrow P$ scheitert an $x = 2$, $y = -5$. **Merke:** »$P$ hinreichend für $Q$« heißt $P \\Rightarrow Q$, »$P$ notwendig für $Q$« heißt $Q \\Rightarrow P$."
      },
      {
        "type": "choice",
        "label": "Paper 2 · Gegenbeispiel",
        "lang": "en",
        "shuffle": false,
        "md": "It is claimed that $n^2 + n + 41$ is prime for every positive integer $n$.\n\nWhat is the smallest positive integer $n$ for which the claim fails?",
        "options": [
          {
            "md": "$1$",
            "why": "$1 + 1 + 41 = 43$ ist prim."
          },
          {
            "md": "$10$",
            "why": "$10^2 + 10 + 41 = 151$ ist prim."
          },
          {
            "md": "$20$",
            "why": "$20^2 + 20 + 41 = 461$ ist prim."
          },
          {
            "md": "$39$",
            "why": "$39^2 + 39 + 41 = 1601$ ist prim."
          },
          {
            "md": "$40$",
            "correct": true
          },
          {
            "md": "$41$",
            "why": "Hier scheitert die Behauptung auch ($1763$ ist nicht prim), aber $40$ ist kleiner."
          },
          {
            "md": "$42$",
            "why": "$42^2 + 42 + 41 = 1847$ ist prim."
          },
          {
            "md": "$80$",
            "why": "$80^2 + 80 + 41 = 6521$ ist prim."
          }
        ],
        "hint": "Für welches $n$ lässt sich aus $n^2 + n + 41 = n(n+1) + 41$ der Faktor $41$ ausklammern?",
        "explain": "**E.** Bei $n = 40$: $40^2 + 40 + 41 = 40 \\cdot 41 + 41 = 41^2$. Für $n = 1$ bis $39$ ist der Wert prim (Eulers Polynom). **Schnell:** Man sucht ein $n$, bei dem sich $41$ ausklammern lässt; $n = 41$ klappt sofort ($41 \\cdot 43$), aber $n = 40$ schon vorher, weil $n(n+1) = 40 \\cdot 41$."
      }
    ],
    4: [
      {
        "type": "choice",
        "label": "Paper 2 · Notwendig und hinreichend",
        "lang": "en",
        "shuffle": false,
        "md": "The equation $x^3 + px + q = 0$, where $p$ and $q$ are real constants, may or may not have three distinct real roots.\n\nWhich of the following is true?",
        "options": [
          {
            "md": "$p < 0$ is necessary and sufficient for three distinct real roots.",
            "why": "Nicht hinreichend: $x^3 - x + 5 = 0$ hat nur eine reelle Lösung."
          },
          {
            "md": "$p < 0$ is necessary but not sufficient for three distinct real roots.",
            "correct": true
          },
          {
            "md": "$p < 0$ is sufficient but not necessary for three distinct real roots.",
            "why": "Weder hinreichend ($x^3 - x + 5$) noch fehlt die Notwendigkeit: Für $p \\ge 0$ ist die Funktion streng monoton."
          },
          {
            "md": "$p < 0$ is neither necessary nor sufficient for three distinct real roots.",
            "why": "Notwendig ist es: Für $p \\ge 0$ ist $3x^2 + p \\ge 0$, die Funktion monoton, also höchstens eine Nullstelle."
          },
          {
            "md": "$p \\le 0$ is necessary and sufficient for three distinct real roots.",
            "why": "Bei $p = 0$ hat $x^3 + q$ nur eine reelle Nullstelle, und $p \\le 0$ ist erst recht nicht hinreichend."
          },
          {
            "md": "$4p^3 + 27q^2 > 0$ is necessary and sufficient for three distinct real roots.",
            "why": "Das Zeichen ist falsch: Drei verschiedene reelle Nullstellen gibt es genau bei $4p^3 + 27q^2 < 0$."
          },
          {
            "md": "$p < 0$ and $q = 0$ is necessary and sufficient for three distinct real roots.",
            "why": "Hinreichend, aber nicht notwendig: $x^3 - 3x + 1 = 0$ hat drei reelle Lösungen, obwohl $q \\ne 0$ ist."
          },
          {
            "md": "$p < q$ is necessary for three distinct real roots.",
            "why": "Nicht notwendig: $x^3 - 19x - 30 = 0$ hat die Lösungen $-3$, $-2$ und $5$, obwohl $p > q$ ist."
          }
        ],
        "hint": "Wie viele Extrempunkte braucht ein Graph, der die $x$-Achse dreimal schneidet? Und reicht das?",
        "explain": "**B.** Notwendig: Drei Nullstellen brauchen zwei Extrempunkte, also muss $f'(x) = 3x^2 + p$ zwei Nullstellen haben, das heißt $p < 0$. Nicht hinreichend: Ist $q$ groß, liegen beide Extrema über der Achse, etwa bei $x^3 - x + 5$. Genau: Die Werte an den Extremstellen $\\pm\\sqrt{-p/3}$ müssen verschiedene Vorzeichen haben, was auf $4p^3 + 27q^2 < 0$ führt."
      },
      {
        "type": "choice",
        "label": "Paper 2 · Logik",
        "lang": "en",
        "shuffle": false,
        "md": "Consider the following five statements.\n\n**1**  Statements 1 and 2 are both false.\n\n**2**  Exactly two of these five statements are true.\n\n**3**  An odd number of these five statements are true.\n\n**4**  Statement 1 is false.\n\n**5**  Exactly one of these five statements is true.\n\nGiven that each statement is either true or false, how many of the five statements are true?",
        "options": [
          {
            "md": "$0$",
            "why": "Aussage 1 ist sicher falsch, also ist Aussage 4 wahr: Mindestens eine Aussage ist wahr."
          },
          {
            "md": "$1$",
            "why": "Dann wäre Aussage 5 wahr, und Aussage 4 ist ohnehin wahr: schon zwei."
          },
          {
            "md": "$2$",
            "correct": true
          },
          {
            "md": "$3$",
            "why": "Aussage 1 ist falsch, also ist 1 oder 2 wahr, und das kann nur 2 sein. Dann sind genau zwei Aussagen wahr, nicht drei."
          },
          {
            "md": "$4$",
            "why": "Weil Aussage 2 wahr sein muss, sind genau zwei Aussagen wahr."
          },
          {
            "md": "$5$",
            "why": "Aussage 1 kann nicht wahr sein: Sie behauptet ihre eigene Falschheit."
          },
          {
            "md": "There is no consistent assignment.",
            "why": "Es gibt eine: 2 und 4 wahr, 1, 3 und 5 falsch. Dann stimmt jede Aussage mit ihrem Wahrheitswert überein."
          },
          {
            "md": "There is more than one consistent assignment.",
            "why": "Aussage 1 muss falsch sein, und daraus folgen alle anderen Wahrheitswerte zwingend."
          }
        ],
        "hint": "Kann Aussage 1 wahr sein? Was sagt sie über sich selbst?",
        "explain": "**C.** Aussage 1 kann nicht wahr sein, denn dann wäre sie nach ihrem eigenen Inhalt falsch. Also ist 1 falsch, und 4 ist wahr. Weil 1 falsch ist, sind 1 und 2 nicht beide falsch: 2 ist wahr. Damit sind genau zwei Aussagen wahr, nämlich 2 und 4; 3 (ungerade Anzahl) und 5 (genau eine) sind falsch. Probe: Wahr sind 2 und 4, das sind zwei, und jede Aussage passt. **Vorgehen:** bei sich selbst betreffenden Aussagen mit der beginnen, die sich am stärksten festlegt."
      },
      {
        "type": "choice",
        "label": "Paper 2 · Logik",
        "lang": "en",
        "shuffle": false,
        "md": "Each of Ana, Ben and Cal either always tells the truth or always lies.\n\nAna says: *At least two of the three of us are liars.*\n\nBen says: *Ana and Cal are the same type (both truth-tellers or both liars).*\n\nCal says: *Exactly two of the three of us tell the truth.*\n\nWhich of them tell the truth?",
        "options": [
          {
            "md": "none of them",
            "why": "Widerspruch: Ana wäre eine Lügnerin, aber ihre Aussage (mindestens zwei Lügner) wäre wahr; Ben wäre ein Lügner, aber Ana und Cal wären tatsächlich gleich."
          },
          {
            "md": "Ana only",
            "correct": true
          },
          {
            "md": "Ben only",
            "why": "Widerspruch: Ana wäre eine Lügnerin, aber ihre Aussage (mindestens zwei Lügner) wäre wahr."
          },
          {
            "md": "Cal only",
            "why": "Widerspruch: Ana wäre eine Lügnerin, aber ihre Aussage (mindestens zwei Lügner) wäre wahr; Cal wäre ehrlich, aber es wären nicht genau zwei ehrlich."
          },
          {
            "md": "Ana and Ben only",
            "why": "Widerspruch: Ana wäre ehrlich, aber dann gäbe es nicht mindestens zwei Lügner; Ben wäre ehrlich, aber Ana und Cal wären verschieden; Cal wäre ein Lügner, aber es wären tatsächlich genau zwei ehrlich."
          },
          {
            "md": "Ana and Cal only",
            "why": "Widerspruch: Ana wäre ehrlich, aber dann gäbe es nicht mindestens zwei Lügner; Ben wäre ein Lügner, aber Ana und Cal wären tatsächlich gleich."
          },
          {
            "md": "Ben and Cal only",
            "why": "Widerspruch: Ben wäre ehrlich, aber Ana und Cal wären verschieden."
          },
          {
            "md": "all three",
            "why": "Widerspruch: Ana wäre ehrlich, aber dann gäbe es nicht mindestens zwei Lügner; Cal wäre ehrlich, aber es wären nicht genau zwei ehrlich."
          }
        ],
        "hint": "Nimm an, Ana lügt. Was folgt dann für Ben und Cal?",
        "explain": "**B.** Fall Ana lügt: Dann gibt es höchstens einen Lügner, nämlich Ana; Ben und Cal sind ehrlich. Ben sagt dann die Wahrheit, also sind Ana und Cal gleich: Widerspruch, Cal ist ehrlich und Ana nicht. Also ist Ana ehrlich, und es gibt mindestens zwei Lügner: Ben und Cal lügen. Probe: Ben behauptet, Ana und Cal seien gleich; sie sind verschieden, also lügt er wirklich. Cal behauptet, genau zwei seien ehrlich; es ist nur einer, also lügt auch Cal. **Vorgehen:** mit der Person beginnen, deren Lüge am meisten festlegt."
      },
      {
        "type": "choice",
        "label": "Paper 2 · Bedingungen",
        "lang": "en",
        "shuffle": false,
        "md": "Which of the following conditions on the positive integer $n$ is/are **sufficient** for $n^3 - n$ to be divisible by $24$?\n\n**I**  $n$ is odd\n\n**II**  $n$ is a multiple of $4$\n\n**III**  $n$ is a multiple of $8$",
        "options": [
          {
            "md": "none of them",
            "why": "I gilt: $n^3 - n = (n-1)n(n+1)$; bei ungeradem $n$ sind $n - 1$ und $n + 1$ aufeinanderfolgende gerade Zahlen, eine davon durch $4$ teilbar: Faktor $8$. Dazu $3$ aus drei aufeinanderfolgenden Zahlen. III gilt: Dann liefert $n$ selbst den Faktor $8$, und unter drei aufeinanderfolgenden Zahlen ist eine durch $3$ teilbar."
          },
          {
            "md": "I only",
            "why": "III gilt: Dann liefert $n$ selbst den Faktor $8$, und unter drei aufeinanderfolgenden Zahlen ist eine durch $3$ teilbar."
          },
          {
            "md": "II only",
            "why": "I gilt: $n^3 - n = (n-1)n(n+1)$; bei ungeradem $n$ sind $n - 1$ und $n + 1$ aufeinanderfolgende gerade Zahlen, eine davon durch $4$ teilbar: Faktor $8$. Dazu $3$ aus drei aufeinanderfolgenden Zahlen. II ist falsch: $n = 4$: $3 \\cdot 4 \\cdot 5 = 60$ ist nicht durch $24$ teilbar. III gilt: Dann liefert $n$ selbst den Faktor $8$, und unter drei aufeinanderfolgenden Zahlen ist eine durch $3$ teilbar."
          },
          {
            "md": "III only",
            "why": "I gilt: $n^3 - n = (n-1)n(n+1)$; bei ungeradem $n$ sind $n - 1$ und $n + 1$ aufeinanderfolgende gerade Zahlen, eine davon durch $4$ teilbar: Faktor $8$. Dazu $3$ aus drei aufeinanderfolgenden Zahlen."
          },
          {
            "md": "I and II only",
            "why": "II ist falsch: $n = 4$: $3 \\cdot 4 \\cdot 5 = 60$ ist nicht durch $24$ teilbar. III gilt: Dann liefert $n$ selbst den Faktor $8$, und unter drei aufeinanderfolgenden Zahlen ist eine durch $3$ teilbar."
          },
          {
            "md": "I and III only",
            "correct": true
          },
          {
            "md": "II and III only",
            "why": "I gilt: $n^3 - n = (n-1)n(n+1)$; bei ungeradem $n$ sind $n - 1$ und $n + 1$ aufeinanderfolgende gerade Zahlen, eine davon durch $4$ teilbar: Faktor $8$. Dazu $3$ aus drei aufeinanderfolgenden Zahlen. II ist falsch: $n = 4$: $3 \\cdot 4 \\cdot 5 = 60$ ist nicht durch $24$ teilbar."
          },
          {
            "md": "I, II and III",
            "why": "II ist falsch: $n = 4$: $3 \\cdot 4 \\cdot 5 = 60$ ist nicht durch $24$ teilbar."
          }
        ],
        "hint": "Faktorisiere $n^3 - n$ und zähle, wie oft der Faktor $2$ vorkommt.",
        "explain": "**F.** I und III. $(n-1)n(n+1)$ ist immer durch $3$ (und $2$) teilbar; es fehlt der Faktor $8$. Bei ungeradem $n$ kommt er aus $(n-1)(n+1)$ (zwei aufeinanderfolgende gerade Zahlen), bei $8 \\mid n$ aus $n$. Bei $4 \\mid n$ sind $n \\pm 1$ ungerade, und $n$ liefert nur $4$: $n = 4$ gibt $60$."
      },
      {
        "type": "choice",
        "label": "Paper 2 · Implikationen",
        "lang": "en",
        "shuffle": false,
        "md": "Which of the following statements is/are true for every integer $n$?\n\n**I**  If $n^2$ is odd, then $n$ is odd.\n\n**II**  If $n^2$ is a multiple of $4$, then $n$ is even.\n\n**III**  If $n^2$ is a multiple of $8$, then $n$ is a multiple of $4$.",
        "options": [
          {
            "md": "none of them",
            "why": "I gilt: Kontraposition: $n$ gerade ⇒ $n^2$ gerade. II gilt: Kontraposition: $n$ ungerade ⇒ $n^2$ ungerade, also kein Vielfaches von $4$. III gilt: Im Quadrat kommt jeder Primfaktor doppelt vor: $2^3 \\mid n^2$ heißt $2^4 \\mid n^2$, also $2^2 \\mid n$."
          },
          {
            "md": "I only",
            "why": "II gilt: Kontraposition: $n$ ungerade ⇒ $n^2$ ungerade, also kein Vielfaches von $4$. III gilt: Im Quadrat kommt jeder Primfaktor doppelt vor: $2^3 \\mid n^2$ heißt $2^4 \\mid n^2$, also $2^2 \\mid n$."
          },
          {
            "md": "II only",
            "why": "I gilt: Kontraposition: $n$ gerade ⇒ $n^2$ gerade. III gilt: Im Quadrat kommt jeder Primfaktor doppelt vor: $2^3 \\mid n^2$ heißt $2^4 \\mid n^2$, also $2^2 \\mid n$."
          },
          {
            "md": "III only",
            "why": "I gilt: Kontraposition: $n$ gerade ⇒ $n^2$ gerade. II gilt: Kontraposition: $n$ ungerade ⇒ $n^2$ ungerade, also kein Vielfaches von $4$."
          },
          {
            "md": "I and II only",
            "why": "III gilt: Im Quadrat kommt jeder Primfaktor doppelt vor: $2^3 \\mid n^2$ heißt $2^4 \\mid n^2$, also $2^2 \\mid n$."
          },
          {
            "md": "I and III only",
            "why": "II gilt: Kontraposition: $n$ ungerade ⇒ $n^2$ ungerade, also kein Vielfaches von $4$."
          },
          {
            "md": "II and III only",
            "why": "I gilt: Kontraposition: $n$ gerade ⇒ $n^2$ gerade."
          },
          {
            "md": "I, II and III",
            "correct": true
          }
        ],
        "hint": "Denke in Zweierpotenzen: Wie oft steckt $2$ in $n^2$, wenn es $k$-mal in $n$ steckt?",
        "explain": "**H.** Alle drei. Bei III hilft der Exponent: Ist $2^k$ die höchste Zweierpotenz in $n$, dann ist es $2^{2k}$ in $n^2$. Aus $2k \\ge 3$ folgt $k \\ge 2$. **Falle:** III für falsch halten, weil $8$ kein Quadrat ist; gerade deshalb muss $n^2$ sogar durch $16$ teilbar sein."
      }
    ],
  };
  const draw = (pool, level, G) => {
    const items = level <= 2 ? pool[3] : level === 3 ? pool[3].concat(pool[4]) : pool[4];
    return JSON.parse(JSON.stringify(G.pick(items)));
  };
  LW.generator("tmua-test-p1", { title: "Paper 1 at test level", make: (level, G) => draw(P1, level, G) });
  LW.generator("tmua-test-p2", { title: "Paper 2 at test level", make: (level, G) => draw(P2, level, G) });
})();
